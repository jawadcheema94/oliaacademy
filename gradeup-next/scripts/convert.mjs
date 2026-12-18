// One-off importer: turns the wget mirror of the live site into Next.js routes.
// Usage: node scripts/convert.mjs <mirror-dir>   (npm run convert)
// Re-running overwrites app/**/page.tsx, components/Footer.tsx, lib/*.json and public/.
import fs from "node:fs";
import path from "node:path";
import { parse } from "node-html-parser";

const SRC = path.resolve(process.argv[2] ?? "../original/www.gradeupinternational.com");
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ORIGIN = "https://www.gradeupinternational.com";

// ---------- files ----------
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const read = (f) => fs.readFileSync(f, "utf8");

// public assets: copy, dropping wget's "?v=..." suffix from file names (query strings are cache busters)
const PUBLIC = path.join(OUT, "public");
for (const dir of ["images", "brand", "md"]) {
  for (const f of walk(path.join(SRC, dir))) {
    const rel = path.relative(SRC, f).replace(/\?.*$/, "");
    fs.mkdirSync(path.dirname(path.join(PUBLIC, rel)), { recursive: true });
    fs.copyFileSync(f, path.join(PUBLIC, rel));
  }
}
for (const f of fs.readdirSync(SRC)) {
  const clean = f.replace(/\?.*$/, "");
  if (/^(favicon\.ico|icon\.svg|apple-icon\.png|manifest\.webmanifest|feed\.xml)$/.test(clean))
    fs.copyFileSync(path.join(SRC, f), path.join(PUBLIC, clean));
}
for (const f of fs.readdirSync(path.join(SRC, "_next/static/media")))
  write(path.join(PUBLIC, "fonts", f), fs.readFileSync(path.join(SRC, "_next/static/media", f)));

// ---------- page discovery ----------
const pages = walk(SRC)
  .filter((f) => f.endsWith(".html") && !path.basename(f).includes("?"))
  .map((f) => {
    const rel = path.relative(SRC, f).replace(/\.html$/, "");
    return { file: f, route: rel === "index" ? "/" : "/" + rel };
  });

const home = parse(read(path.join(SRC, "index.html")), { comment: false });

// CSS: the compiled stylesheet of the live site, fonts re-pointed at /fonts
// union over all pages (portal pages add one); order taken from the page with the most stylesheets
const sheetLists = pages.map((p) => [...read(p.file).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1].replace(/^(\.\.\/)+/, "")));
const cssLinks = [...new Set(sheetLists.sort((a, b) => b.length - a.length).flat())];
const css = cssLinks.map((h) => read(path.join(SRC, h.replace(/\?.*$/, ""))))
  .join("\n").replace(/url\(\.\.\/media\//g, "url(/fonts/");
write(path.join(OUT, "app/site.css"), css);

// html class (font variables) + the inline head script (reveal-on-scroll)
const htmlClass = home.querySelector("html").getAttribute("class");
const headScript = home.querySelectorAll("head script").map((s) => s.textContent).find((t) => t.includes("data-reveal"));
const siteJson = path.join(OUT, "lib/site.json");

// ---------- URL normalisation (undo wget --convert-links) ----------
function fixUrl(u, route) {
  if (!u) return u;
  if (u.startsWith(ORIGIN)) u = u.slice(ORIGIN.length) || "/";
  if (/^(https?:|mailto:|tel:|data:|#|\/\/)/.test(u)) return u;
  if (!u.startsWith("/")) {
    const base = new URL(ORIGIN + (route === "/" ? "/index" : route));
    const r = new URL(u, base);
    u = decodeURIComponent(r.pathname) + r.search + r.hash;
  } else {
    u = u.replace(/%3F/gi, "?");
  }
  const [p, hash] = u.split("#");
  let out = p.replace(/\.html$/, "").replace(/(^|\/)index$/, "$1") || "/";
  if (out.includes("?") && !/\.(avif|webp|png|jpe?g|svg|ico|xml|md)\?/.test(out)) {
    const [a, q] = out.split("?");
    out = a + "?" + new URLSearchParams(q).toString();
  }
  return hash !== undefined ? `${out}#${hash}` : out;
}
const fixSrcset = (s, route) => s.split(",").map((part) => {
  const [u, ...d] = part.trim().split(/\s+/);
  return [fixUrl(u, route), ...d].join(" ");
}).join(", ");

// ---------- flight (RSC) payload: props of client components that render nothing server-side ----------
function flight(html) {
  let s = "";
  for (const m of html.matchAll(/self\.__next_f\.push\((\[.*?\])\)<\/script>/gs)) {
    try { const a = JSON.parse(m[1]); if (typeof a[1] === "string") s += a[1]; } catch {}
  }
  return s;
}
function readObject(s, i) { // balanced {...} starting at s[i]
  let depth = 0, inStr = false;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (inStr) { if (c === "\\") j++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return s.slice(i, j + 1);
  }
}
function componentProps(fl, moduleId, name) {
  const ids = [...fl.matchAll(new RegExp(`(?:^|\\n)(\\w+):I\\[${moduleId},[^\\]]*\\],"${name}"`, "g"))].map((m) => m[1]);
  const out = [];
  for (const id of ids) {
    for (const m of fl.matchAll(new RegExp(`"\\$L${id}",(?:null|"[^"]*"),\\{`, "g"))) {
      try { out.push({ at: m.index, props: JSON.parse(readObject(fl, m.index + m[0].length - 1)) }); } catch {}
    }
  }
  return out.sort((a, b) => a.at - b.at).map((x) => x.props);
}
// keep plain values only; "$..." strings are references to other flight rows (JSX, undefined)
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) =>
  typeof v === "string" ? !v.startsWith("$")
    : typeof v === "object" ? v !== null && !Array.isArray(v) && !JSON.stringify(v).includes('"$')
      : true));

// ---------- HTML -> JSX ----------
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const BOOL = new Set("hidden disabled required novalidate open checked inert readonly multiple autofocus async defer playsinline muted loop controls reversed allowfullscreen itemscope".split(" "));
const ATTR = Object.fromEntries(Object.entries({
  class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength",
  minlength: "minLength", colspan: "colSpan", rowspan: "rowSpan", srcset: "srcSet", fetchpriority: "fetchPriority",
  crossorigin: "crossOrigin", autocomplete: "autoComplete", enterkeyhint: "enterKeyHint", inputmode: "inputMode",
  novalidate: "noValidate", charset: "charSet", datetime: "dateTime", spellcheck: "spellCheck", allowfullscreen: "allowFullScreen",
  playsinline: "playsInline", autoplay: "autoPlay", referrerpolicy: "referrerPolicy", itemprop: "itemProp",
  itemscope: "itemScope", itemtype: "itemType", enctype: "encType", hreflang: "hrefLang", autofocus: "autoFocus",
  viewbox: "viewBox", preserveaspectratio: "preserveAspectRatio", focusable: "focusable", imagesrcset: "imageSrcSet",
  imagesizes: "imageSizes", "stroke-width": "strokeWidth", "stroke-linecap": "strokeLinecap", "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray", "stroke-dashoffset": "strokeDashoffset", "stroke-miterlimit": "strokeMiterlimit",
  "stroke-opacity": "strokeOpacity", "fill-rule": "fillRule", "clip-rule": "clipRule", "fill-opacity": "fillOpacity",
  "clip-path": "clipPath", "stop-color": "stopColor", "stop-opacity": "stopOpacity", "font-size": "fontSize",
  "font-family": "fontFamily", "font-weight": "fontWeight", "text-anchor": "textAnchor", "dominant-baseline": "dominantBaseline",
  "vector-effect": "vectorEffect", "xlink:href": "xlinkHref", "xml:space": "xmlSpace", gradientunits: "gradientUnits",
  gradienttransform: "gradientTransform", "accept-charset": "acceptCharset", "http-equiv": "httpEquiv",
}).map(([k, v]) => [k, v]));

const NUMERIC = new Set(["tabIndex", "colSpan", "rowSpan", "maxLength", "minLength", "rows", "cols", "span", "start", "size"]);
const str = (v) => (/[&"\\{}\n]/.test(v) ? `{${JSON.stringify(v)}}` : `"${v}"`);
const camel = (k) => k.startsWith("--") ? k : k.replace(/^-(webkit|moz|ms)-/, (_, p) => p[0].toUpperCase() + p.slice(1) + "-")
  .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function styleObj(s) {
  const o = {};
  for (const decl of s.split(";")) {
    const i = decl.indexOf(":");
    if (i > 0) o[camel(decl.slice(0, i).trim())] = decl.slice(i + 1).trim();
  }
  return `{${JSON.stringify(o)} as React.CSSProperties}`;
}
const isPageHref = (h) => h.startsWith("/") && !h.startsWith("//") && !/\.[a-z0-9]+([?#]|$)/i.test(h.split("/").pop());

function makeConverter(route, ctx) {
  function attrs(el) {
    const tag = el.rawTagName.toLowerCase();
    const out = [];
    for (const [rawK, v0] of Object.entries(el.attributes)) {
      const k = rawK.toLowerCase();
      let v = v0;
      if (["href", "src", "action", "poster"].includes(k)) v = fixUrl(v, route);
      if (["srcset", "imagesrcset"].includes(k)) v = fixSrcset(v, route);
      let name = ATTR[k] ?? (/[A-Z]/.test(rawK) || k.includes("-") || k.includes(":") ? rawK : k);
      if (k === "style") { out.push(`style=${styleObj(v)}`); continue; }
      if (k === "value" && (tag === "input" || tag === "textarea")) name = "defaultValue";
      if (k === "checked") { out.push("defaultChecked"); continue; }
      if (k === "selected") continue;
      if (BOOL.has(k) && (v === "" || v === k)) { out.push(name); continue; }
      if (NUMERIC.has(name) && /^-?\d+$/.test(v)) { out.push(`${name}={${v}}`); continue; }
      out.push(`${name}=${str(v)}`);
    }
    if (tag === "select") {
      const sel = el.querySelectorAll("option").find((o) => o.hasAttribute("selected"));
      if (sel) out.push(`defaultValue=${str(sel.getAttribute("value") ?? sel.text)}`);
    }
    return out.length ? " " + out.join(" ") : "";
  }

  function text(t, pad) {
    if (!t) return "";
    if (/^\s+$/.test(t)) return t.includes(" ") || t.includes("\u00a0") ? `${pad}{" "}\n` : "";
    if (/^\S/.test(t) && /\S$/.test(t) && !/[{}<>&\n]/.test(t)) return `${pad}${t}\n`;
    return `${pad}{${JSON.stringify(t)}}\n`;
  }

  function node(n, depth) {
    const pad = "  ".repeat(depth);
    if (n.nodeType === 3) return text(n.text, pad);
    if (n.nodeType !== 1) return "";
    const tag = n.rawTagName;
    const lower = tag.toLowerCase();
    const hook = ctx.replace?.(n, pad);
    if (hook !== undefined) return hook;
    if (lower === "script") {
      if (n.getAttribute("type") !== "application/ld+json") return "";
      return `${pad}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(n.textContent)} }} />\n`;
    }
    let jsxTag = tag;
    if (lower === "a" && n.getAttribute("href") && isPageHref(fixUrl(n.getAttribute("href"), route))) { jsxTag = "Link"; ctx.used.add("Link"); }
    if (lower === "textarea") {
      return `${pad}<textarea${attrs(n)} defaultValue=${str(n.text)} />\n`;
    }
    const a = attrs(n);
    if (VOID.has(lower) || n.childNodes.length === 0) return `${pad}<${jsxTag}${a} />\n`;
    if (lower === "style") return `${pad}<style${a} dangerouslySetInnerHTML={{ __html: ${JSON.stringify(n.textContent)} }} />\n`;
    return `${pad}<${jsxTag}${a}>\n${kids(n.childNodes, depth + 1)}${pad}</${jsxTag}>\n`;
  }
  // React SSR splits text with <!-- --> markers; adjacent text lines in JSX would gain a space, so merge them first
  function kids(nodes, depth) {
    let out = "", buf = null;
    for (const c of nodes) {
      if (c.nodeType === 3) { buf = (buf ?? "") + c.text; continue; }
      if (c.nodeType !== 1) continue;
      if (buf !== null) { out += text(buf, "  ".repeat(depth)); buf = null; }
      out += node(c, depth);
    }
    if (buf !== null) out += text(buf, "  ".repeat(depth));
    return out;
  }
  node.kids = kids;
  return node;
}

// ---------- footer (shared) ----------
{
  const ctx = { used: new Set() };
  const footer = home.querySelector("footer");
  const jsx = makeConverter("/", ctx)(footer, 2);
  write(path.join(OUT, "components/Footer.tsx"),
    `// Generated by scripts/convert.mjs from the live footer.\n${ctx.used.has("Link") ? 'import Link from "next/link";\n' : ""}\nexport default function Footer() {\n  return (\n${jsx}  );\n}\n`);

  // nav data for the header mega menus = the footer's link groups
  const groups = footer.querySelectorAll("details");
  const nav = {};
  for (const g of groups) {
    const title = (g.querySelector("summary, h2, h3")?.text ?? "").trim();
    const key = /curric/i.test(title) ? "curricula" : /subject/i.test(title) ? "subjects" : /countr/i.test(title) ? "countries" : null;
    if (key && !nav[key]) nav[key] = g.querySelectorAll("ul a").map((a) => [fixUrl(a.getAttribute("href"), "/"), a.text.trim()]);
  }
  write(path.join(OUT, "lib/nav.json"), JSON.stringify(nav, null, 2) + "\n");
}

// ---------- form options: subjects per curriculum, from the subject pages ----------
{
  const map = { "O Level": "o-level", "A Level": "a-level", IGCSE: "igcse", GCSE: "gcse", IB: "ib" };
  const opts = {};
  for (const [label, dir] of Object.entries(map)) {
    opts[label] = pages.filter((p) => p.route.startsWith(`/${dir}/`) && !p.route.includes("/in/")).map((p) => {
      const h1 = parse(read(p.file)).querySelector("h1")?.text ?? "";
      return h1.replace(label, "").replace(/tutor online.*$/i, "").trim();
    }).filter(Boolean).sort();
  }
  opts["Matric/FSc"] = ["Physics", "Chemistry", "Biology", "Mathematics", "Computer Science", "English"];
  opts["SAT/AP"] = ["SAT preparation", "AP Calculus", "AP Physics", "AP Chemistry", "AP Biology"];
  write(path.join(OUT, "lib/form-options.json"), JSON.stringify(opts, null, 2) + "\n");
}

// ---------- pages ----------
const metaOf = (doc, p) => {
  const m = (sel, attr = "content") => doc.querySelector(sel)?.getAttribute(attr);
  const md = {
    title: { absolute: doc.querySelector("title")?.text ?? "" },
    description: m('meta[name="description"]'),
    // wget rewrote canonicals to relative .html files; rebuild from the route
    alternates: { canonical: m('link[rel="canonical"]', "href") ? "https://www.gradeupinternational.com" + (p.route === "/" ? "/" : p.route) : undefined },
    openGraph: {
      title: m('meta[property="og:title"]'), description: m('meta[property="og:description"]'),
      url: m('meta[property="og:url"]'), type: m('meta[property="og:type"]'),
      images: m('meta[property="og:image"]') ? [{ url: m('meta[property="og:image"]').replace("http://localhost:8080", "https://www.gradeupinternational.com"), width: 1200, height: 630, alt: m('meta[property="og:image:alt"]') }] : undefined,
    },
    twitter: { title: m('meta[name="twitter:title"]'), description: m('meta[name="twitter:description"]'), images: m('meta[name="twitter:image"]') ? [m('meta[name="twitter:image"]').replace("http://localhost:8080", "https://www.gradeupinternational.com")] : undefined },
  };
  const robots = m('meta[name="robots"]');
  if (robots && robots !== "index, follow") md.robots = robots;
  return JSON.parse(JSON.stringify(md)); // drops undefined
};

let count = 0, portalBody = null;
const indexable = []; // for app/sitemap.ts
for (const g of ["(site)", "(portal)"]) // generated pages only; layouts are kept
  for (const f of fs.existsSync(path.join(OUT, "app", g)) ? walk(path.join(OUT, "app", g)) : []) if (f.endsWith("page.tsx") && read(f).startsWith("// Generated by scripts/convert.mjs")) fs.rmSync(f);
for (const p of pages) {
  // <p><ul>…</ul>text</p> (tutors hero pill) is invalid HTML: parsers split it, React keeps it whole. Make it a div.
  const html = read(p.file).replace(/<p( [^>]*)>(<ul[\s\S]*?<\/ul>[^<]*(?:<!-- -->[^<]*)*)<\/p>/g, "<div$1>$2</div>");
  const doc = parse(html, { comment: false });
  const portal = !doc.querySelector("header.header-bar");
  const main = portal ? doc.querySelector("body") : doc.querySelector("main");
  if (!main) { console.warn("no <main>:", p.route); continue; }
  if (portal) { portalBody ??= main.getAttribute("class"); main.querySelector("div[hidden]")?.remove(); }
  const fl = flight(html);
  const leadProps = componentProps(fl, 192971, "LeadForm");
  const askProps = componentProps(fl, 211208, "AskButton");
  const ctx = { used: new Set() };
  const leadRoots = new Set(main.querySelectorAll('form[data-form="trial"]').map((f) => f.parentNode));
  let ai = 0;
  const variantOf = (cls) => { const t = cls.split(/\s+/); return t.includes("border") ? "page" : t.includes("ring-1") ? "card" : "inline"; };

  ctx.replace = (n, pad) => {
    const tag = n.rawTagName.toLowerCase();
    const cls = n.getAttribute("class") ?? "";
    // trial lead form (server-rendered step 1, or the client-only placeholder)
    if (leadRoots.has(n) || (tag === "div" && cls.includes("min-h-[29rem]") && n.getAttribute("aria-hidden") === "true")) {
      ctx.used.add("LeadForm");
      // flight order != DOM order, so pair each form with the next unused props of the same variant
      const v = variantOf(cls);
      const i = leadProps.findIndex((x) => (x.variant ?? "card") === v);
      const props = clean(i >= 0 ? leadProps.splice(i, 1)[0] : {});
      delete props.deferSsr;
      props.variant = v;
      return `${pad}<LeadForm {...${JSON.stringify(props)}} />\n`;
    }
    if (tag === "form" && n.getAttribute("data-form") === "contact") { ctx.used.add("ContactForm"); return `${pad}<ContactForm />\n`; }
    if (tag === "button" && /Ask (a question|the assistant)/.test(n.text)) {
      ctx.used.add("AskButton");
      const prompt = askProps[ai++]?.prompt;
      const inner = convert.kids(n.childNodes, 0).trim().replace(/\n\s*/g, " ");
      return `${pad}<AskButton className=${str(cls)}${typeof prompt === "string" && !prompt.startsWith("$") ? ` prompt=${str(prompt)}` : ""}>${inner}</AskButton>\n`;
    }
  };
  const convert = makeConverter(p.route, ctx);
  const body = convert.kids(main.childNodes, 3);
  // JSON-LD outside <main> (inside main it is converted in place)
  const ld = doc.querySelectorAll('script[type="application/ld+json"]').filter((s) => { for (let x = s; x; x = x.parentNode) if (x === main) return false; return true; })
    .map((s) => `      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(s.textContent)} }} />\n`).join("");

  const imports = [
    ctx.used.has("Link") && 'import Link from "next/link";',
    ctx.used.has("LeadForm") && 'import LeadForm from "@/components/LeadForm";',
    ctx.used.has("ContactForm") && 'import ContactForm from "@/components/ContactForm";',
    ctx.used.has("AskButton") && 'import AskButton from "@/components/AskButton";',
  ].filter(Boolean).join("\n");

  const out = `// Generated by scripts/convert.mjs from ${p.route}\nimport type { Metadata } from "next";\n${imports}\n\nexport const metadata: Metadata = ${JSON.stringify(metaOf(doc, p), null, 2)};\n\nexport default function Page() {\n  return (\n    <>\n${ld}${body}    </>\n  );\n}\n`;
  const dir = path.join("app", portal ? "(portal)" : "(site)", p.route === "/" ? "" : p.route);
  write(path.join(OUT, dir, "page.tsx"), out);
  if (!/noindex/.test(doc.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "")) indexable.push(p.route);
  count++;
}

write(siteJson, JSON.stringify({ htmlClass, headScript, portalBodyClass: portalBody }, null, 2) + "\n");
write(path.join(OUT, "lib/routes.json"), JSON.stringify(indexable.sort()) + "\n");

// ---------- icon sprite (Lucide, the set the live site uses) ----------
{
  const used = new Set();
  for (const f of walk(path.join(OUT, "app")).concat(walk(path.join(OUT, "components")))) {
    for (const m of read(f).matchAll(/icons\.svg\?v=\w+#([a-z0-9-]+)/g)) used.add(m[1]);
  }
  for (const n of ["menu", "chevron-down", "chevron-right", "x", "whatsapp", "sparkles", "calendar-check", "check", "loader-circle", "circle-alert"]) used.add(n);
  const lucide = path.join(OUT, "node_modules/lucide-static/icons");
  const symbols = [...used].sort().map((id) => {
    if (id === "whatsapp") return `<symbol id="whatsapp" viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41z"/></symbol>`;
    const f = path.join(lucide, `${id}.svg`);
    if (!fs.existsSync(f)) { console.warn("missing icon:", id); return ""; }
    const inner = read(f).replace(/<!--.*?-->/gs, "").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    return `<symbol id="${id}" viewBox="0 0 24 24">${inner.replace(/\s*\n\s*/g, "")}</symbol>`;
  });
  write(path.join(PUBLIC, "icons.svg"), `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`);
}

console.log(`converted ${count} pages`);
