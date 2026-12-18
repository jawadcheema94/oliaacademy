"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import nav from "@/lib/nav.json";
import { whatsappHref } from "@/lib/whatsapp";

const ICONS = "/icons.svg?v=0258d4ef42";
const Icon = ({ id, className }: { id: string; className: string }) => (
  <svg aria-hidden="true" className={`i ${className}`} style={{ strokeWidth: 1.75 }}><use href={`${ICONS}#${id}`} /></svg>
);
const MENUS = [
  { id: "curricula", label: "Curricula", all: ["/curricula", "All curricula"] },
  { id: "subjects", label: "Subjects", all: ["/curricula", "Browse by curriculum"] },
  { id: "countries", label: "Countries", all: ["/online-tuition", "All countries"] },
] as const;
const LINKS = [["/tutors", "Our experts"], ["/faq", "FAQ"], ["/how-it-works", "How it works"], ["/blog", "Blog"]];
type MenuId = (typeof MENUS)[number]["id"];
const WA = whatsappHref("Header");

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState<MenuId | null>(null);
  const [stuck, setStuck] = useState(false);
  const [mobile, setMobile] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // close everything on navigation
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setOpen(null); setMobile(false); }

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(sentinel.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(null); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  useEffect(() => {
    document.documentElement.style.overflow = mobile ? "hidden" : "";
  }, [mobile]);

  const later = (id: MenuId | null, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(id), ms); };

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="pointer-events-none absolute top-0 h-6 w-px" />
      <a href="#main" className="sr-only z-[60] rounded-md bg-navy-900 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3">Skip to content</a>
      <header className={`header-bar sticky top-0 z-40 border-b ${stuck || open ? "glass border-[var(--border)] shadow-sm" : "border-transparent bg-transparent"}`}>
        <div
          ref={bar}
          onPointerLeave={(e) => e.pointerType === "mouse" && later(null, 300)}
          onPointerEnter={(e) => e.pointerType === "mouse" && open && clearTimeout(timer.current)}
          className={`container-wide relative flex items-center gap-3 transition-[height] duration-[var(--dur-2)] ${stuck ? "h-14 lg:h-[60px]" : "h-14 lg:h-[72px]"}`}
        >
          <button type="button" className="-ml-2 inline-flex size-11 items-center justify-center rounded-md text-strong lg:hidden" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={mobile} onClick={() => setMobile(true)}>
            <Icon id="menu" className="size-6" />
          </button>
          <Link href="/" className="flex shrink-0 items-center" aria-label="GradeUp International, home">
            <img src="/brand/gradeup-horizontal-color.svg" width={913} height={256} alt="GradeUp International" decoding="async" fetchPriority="high" className="h-9 w-auto lg:h-11" />
          </Link>
          <nav aria-label="Main" className="ml-2 hidden items-center lg:flex xl:ml-4">
            <ul className="flex items-center gap-1">
              {MENUS.map((m) => (
                <li key={m.id}>
                  <button
                    type="button" aria-expanded={open === m.id} aria-controls={`menu-${m.id}`}
                    onClick={() => setOpen((o) => (o === m.id ? null : m.id))}
                    onPointerEnter={(e) => e.pointerType === "mouse" && later(m.id, 200)}
                    className={`inline-flex h-11 items-center gap-1 whitespace-nowrap rounded-md px-3 font-semibold text-strong hover:bg-navy-50 ${open === m.id ? "bg-navy-50" : ""}`}
                  >
                    {m.label}
                    <Icon id="chevron-down" className={`size-4 transition-transform ${open === m.id ? "rotate-180" : ""}`} />
                  </button>
                </li>
              ))}
              {LINKS.map(([href, label]) => (
                <li key={href} className={href === "/blog" || href === "/how-it-works" ? "hidden xl:block" : undefined}>
                  <Link href={href} aria-current={path === href ? "page" : undefined} className="inline-flex h-11 items-center whitespace-nowrap rounded-md px-3 font-semibold text-strong hover:bg-navy-50">{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:gap-3">
            {path !== "/become-a-tutor" && (
              <a href={WA} target="_blank" rel="noopener" data-track="whatsapp_click" data-track-location="header" className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-md px-2 font-semibold text-strong hover:underline min-[85rem]:inline-flex">
                <svg aria-hidden="true" className="size-5 text-whatsapp-600"><use href={`${ICONS}#whatsapp`} /></svg>WhatsApp
              </a>
            )}
            <Link href="/free-trial" data-track="cta_click" data-track-location="header" className="btn btn-primary btn-sm btn-shine btn-press whitespace-nowrap px-4">Free trial class</Link>
          </div>
          <div className="absolute inset-x-0 top-full hidden lg:block">
            {MENUS.map((m) => (
              <div key={m.id} id={`menu-${m.id}`} hidden={open !== m.id} className="mega-panel container-wide">
                <div className="relative overflow-hidden rounded-b-2xl border border-t-0 border-[var(--border)] bg-surface p-8 shadow-xl">
                  <span className="ae ae-navy pointer-events-none absolute right-6 top-4 h-12 w-36" aria-hidden="true" />
                  <p className="font-sans text-lg font-bold text-strong">{m.label}</p>
                  <ul className="mt-3 grid grid-cols-3 gap-x-8 gap-y-1">
                    {nav[m.id].map(([href, label]) => (
                      <li key={href}><Link href={href} className="body-link inline-flex min-h-11 items-center font-semibold">{label}</Link></li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-6">
                    <Link href={m.all[0]} className="inline-flex min-h-11 items-center gap-1 font-semibold text-link">{m.all[1]}<Icon id="chevron-right" className="size-4" /></Link>
                    <Link href="/free-trial" className="btn btn-primary btn-sm btn-shine btn-press ml-auto px-4">Free trial class</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {mobile && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 overflow-y-auto bg-surface lg:hidden">
          <div className="container-wide flex h-14 items-center justify-between border-b border-[var(--border)]">
            <img src="/brand/gradeup-horizontal-color.svg" width={913} height={256} alt="GradeUp International" className="h-9 w-auto" />
            <button type="button" className="inline-flex size-11 items-center justify-center rounded-md text-strong" aria-label="Close menu" onClick={() => setMobile(false)}>
              <Icon id="x" className="size-6" />
            </button>
          </div>
          <div className="container-wide pb-24 pt-2">
            {MENUS.map((m) => (
              <details key={m.id} className="group border-b border-[var(--border)]">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold text-strong">
                  {m.label}
                  <Icon id="chevron-down" className="size-5 transition-transform group-open:rotate-180" />
                </summary>
                <ul className="pb-4">
                  {nav[m.id].map(([href, label]) => (
                    <li key={href}><Link href={href} className="body-link inline-flex min-h-11 items-center">{label}</Link></li>
                  ))}
                </ul>
              </details>
            ))}
            <ul>
              {LINKS.map(([href, label]) => (
                <li key={href} className="border-b border-[var(--border)]">
                  <Link href={href} className="flex min-h-12 items-center font-semibold text-strong">{label}</Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/free-trial" className="btn btn-primary btn-md btn-shine btn-press">Book a free trial class</Link>
              <a href={WA} target="_blank" rel="noopener" className="btn btn-whatsapp btn-md btn-shine btn-press">
                <svg aria-hidden="true" className="size-5"><use href={`${ICONS}#whatsapp`} /></svg> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
