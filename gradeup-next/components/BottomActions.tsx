"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AskButton from "./AskButton";
import { whatsappHref } from "@/lib/whatsapp";

const ICONS = "/icons.svg?v=0258d4ef42";

// Mobile sticky CTA bar + desktop floating buttons (StickyCtaBar / FloatingActions on the live site).
export default function BottomActions() {
  const path = usePathname();
  const wa = whatsappHref(`Page: ${path}`);
  const [heroVisible, setHeroVisible] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const hero = document.querySelector("[data-hero-ctas]");
    if (!hero) { setHeroVisible(false); return; }
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting));
    io.observe(hero);
    return () => io.disconnect();
  }, [path]);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const h = window.innerHeight;
      setFormVisible([...document.querySelectorAll("#main form")].some((f) => {
        const r = f.getBoundingClientRect();
        return r.height > 0 && r.top < h && r.bottom > 0;
      }));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [path]);

  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    const inn = (e: FocusEvent) => isField(e.target) && setTyping(true);
    const out = (e: FocusEvent) => isField(e.target) && setTyping(false);
    document.addEventListener("focusin", inn);
    document.addEventListener("focusout", out);
    return () => { document.removeEventListener("focusin", inn); document.removeEventListener("focusout", out); };
  }, []);

  const blocked = path === "/free-trial" || path === "/become-a-tutor";
  const hidden = blocked || heroVisible || typing || formVisible;

  return (
    <>
      {!blocked && (
        <div className={`glass fixed inset-x-0 bottom-0 z-40 grid grid-cols-[48px_1fr_1.4fr] gap-2 border-t border-[var(--border)] px-3 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-12px_rgb(15_51_64/0.25)] transition-transform duration-[var(--dur-3)] md:hidden ${hidden ? "pointer-events-none translate-y-full" : "translate-y-0"}`}
          aria-hidden={hidden || undefined} inert={hidden || undefined}>
          <AskButton className="flex h-12 flex-col items-center justify-center rounded-md text-strong" aria-label="Ask a question">
            <svg aria-hidden="true" className="i size-5" style={{ strokeWidth: 1.75 }}><use href={`${ICONS}#sparkles`} /></svg>
            <span className="text-[12px] font-semibold leading-none">Ask</span>
          </AskButton>
          <a href={wa} target="_blank" rel="noopener" data-track="whatsapp_click" data-track-location="bottom-bar" className="btn btn-whatsapp btn-md btn-shine btn-press px-3">
            <svg aria-hidden="true" className="size-5"><use href={`${ICONS}#whatsapp`} /></svg> WhatsApp
          </a>
          <Link href="/free-trial" data-track="cta_click" data-track-location="bottom-bar" className="btn btn-primary btn-md btn-shine btn-press px-3">
            <svg aria-hidden="true" className="i size-5 max-[400px]:hidden" style={{ strokeWidth: 1.75 }}><use href={`${ICONS}#calendar-check`} /></svg>
            <span className="whitespace-nowrap">Book free trial</span>
          </Link>
        </div>
      )}
      <div className="fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-3 md:flex">
        <a href={wa} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp" title="Chat with us on WhatsApp" data-track="whatsapp_click" data-track-location="fab" className="btn-press group relative inline-flex size-14 items-center justify-center rounded-full bg-whatsapp-600 text-white shadow-lg hover:bg-[#0F6E32]">
          <span className="pointer-events-none absolute inset-0 animate-pulse-ring rounded-full bg-whatsapp-500/60" aria-hidden="true" />
          <svg aria-hidden="true" className="relative size-7"><use href={`${ICONS}#whatsapp`} /></svg>
        </a>
        <AskButton className="btn-press inline-flex h-14 items-center gap-2 rounded-full bg-navy-900 pl-4 pr-5 font-semibold text-navy-50 shadow-lg ring-1 ring-white/10 hover:bg-navy-800">
          <img src="/brand/icon-mark.svg" alt="" width={24} height={24} className="size-6" />Ask a question
        </AskButton>
      </div>
      <div className="page-progress" aria-hidden="true" />
    </>
  );
}
