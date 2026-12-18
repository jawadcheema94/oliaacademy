"use client";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import options from "@/lib/form-options.json";
import PhoneField, { FieldError, toE164, phoneError, type Phone } from "./PhoneField";
import { whatsappHref } from "@/lib/whatsapp";

const CURRICULA = ["O Level", "A Level", "IGCSE", "GCSE", "IB", "Matric/FSc", "SAT/AP", "Other"];
const LEVELS = ["Grade 6–8 / Year 7–9", "Grade 9 / Year 10", "Grade 10 / Year 11", "Grade 11 / Year 12 (AS)", "Grade 12 / Year 13 (A2)", "Gap year / private candidate", "University", "Adult learner"];
const TIMES = ["Weekday afternoon", "Weekday evening", "Weekend", "Flexible"];
const HEADING = "mb-4 font-serif text-[1.375rem] font-semibold leading-tight text-strong outline-none";
const SUBMIT = "btn btn-primary btn-md btn-shine btn-press w-full";

type Props = {
  variant?: "card" | "inline" | "page";
  prefill?: { curriculum?: string; subject?: string };
  source?: string;
  title?: string;
  readQuery?: boolean;
};

// Free-trial form. Step 1 is identical to the live site; steps 2–3 follow the same style
// (the live site loaded them from a bundle that was not in the download).
export default function LeadForm({ variant = "card", prefill, source, title, readQuery }: Props) {
  const id = useId();
  const path = usePathname();
  const [step, setStep] = useState(1);
  const [curriculum, setCurriculum] = useState(prefill?.curriculum ?? "");
  const [subject, setSubject] = useState(prefill?.subject ?? "");
  const [level, setLevel] = useState("");
  const [who, setWho] = useState("Parent");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState<Phone>({ iso: "PK", national: "" });
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (!readQuery) return;
    const q = new URLSearchParams(window.location.search);
    const c = q.get("curriculum"), s = q.get("subject");
    if (c && CURRICULA.includes(c)) setCurriculum(c);
    if (s) setSubject(s.slice(0, 120));
  }, [readQuery]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [step]);

  const start = () => { startedAt.current ||= Date.now(); };
  const subjects = [...new Set([...(curriculum ? (options as Record<string, string[]>)[curriculum] ?? [] : Object.values(options).flat()), "Other"])];
  const H = variant === "inline" ? "h3" : "h2";
  const box = {
    card: "text-fg rounded-xl bg-surface p-6 shadow-lg ring-1 ring-[var(--border)] md:p-7",
    inline: "text-fg rounded-xl bg-surface p-6 text-fg shadow-lg",
    page: "text-fg rounded-xl border border-[var(--border)] bg-surface p-6 md:p-8",
  }[variant];

  function step1(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errors = {};
    if (!curriculum) err.curriculum = "Choose a curriculum, or pick Other.";
    if (!subject.trim()) err.subject = "Choose a subject, or pick Other and tell us in step 3.";
    setErrors(err);
    if (!Object.keys(err).length) { start(); setStep(2); }
  }
  function step2(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errors = {};
    if (name.trim().length < 2) err.name = "Enter a name.";
    if (!toE164(phone)) err.phone = phoneError(phone.iso);
    setErrors(err);
    if (!Object.keys(err).length) setStep(3);
  }
  async function step3(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "complete", type: who.toLowerCase(), curriculum, subject, level, name: name.trim(), phone: toE164(phone), time, message: note.trim(), source, sourcePage: path, website: honeypot, startedAt: startedAt.current }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error();
      setStep(4);
    } catch {
      setErrors({ network: "Your request didn't send. Check your connection and try again, or message us on WhatsApp." });
    } finally { setBusy(false); }
  }

  return (
    <div className={box} onFocusCapture={start} onPointerEnter={start}>
      {title && variant !== "page" && <p className="mb-3 font-serif text-xl font-semibold text-strong">{title}</p>}
      {step < 4 && (
        <div className="mb-5">
          <p className="mb-2 text-sm text-mist-600" aria-live="polite">Step {step} of 3</p>
          <div className="flex items-end gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span key={n} className={`h-1 flex-1 rounded-full transition-colors duration-[var(--dur-3)] ${n <= step ? "bg-gold-500" : "bg-mist-200"}`} style={{ transform: `translateY(${-(2 * (n - 1))}px)` }} />
            ))}
          </div>
        </div>
      )}

      <form noValidate data-form="trial" hidden={step !== 1} onSubmit={step1}>
        <fieldset className="animate-step space-y-5">
          <legend className="contents"><H ref={step === 1 ? heading : undefined} tabIndex={-1} className={HEADING}>What would you like help with?</H></legend>
          <div>
            <span id={`${id}-cur`} className="field-label">Curriculum</span>
            <div role="radiogroup" aria-labelledby={`${id}-cur`} className="flex flex-wrap gap-2">
              {CURRICULA.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={curriculum === c} className="chip-pick"
                  onClick={() => { setCurriculum(c); setErrors((x) => ({ ...x, curriculum: undefined })); }}>
                  {curriculum === c && <svg aria-hidden="true" className="i size-4"><use href="/icons.svg?v=0258d4ef42#check" /></svg>}{c}
                </button>
              ))}
            </div>
            {errors.curriculum && <FieldError msg={errors.curriculum} />}
          </div>
          <div>
            <label htmlFor={`${id}-subject`} className="field-label">Subject</label>
            <input id={`${id}-subject`} list={`${id}-subjects`} value={subject} onChange={(e) => setSubject(e.target.value)}
              placeholder="Start typing, e.g. Physics" autoComplete="off" enterKeyHint="next" aria-invalid={!!errors.subject || undefined}
              className={`field ${errors.subject ? "field-err" : ""}`} />
            <datalist id={`${id}-subjects`}>{subjects.map((s) => <option key={s} value={s} />)}</datalist>
            {errors.subject && <FieldError msg={errors.subject} />}
          </div>
          <div>
            <label htmlFor={`${id}-level`} className="field-label">Year or grade</label>
            <select id={`${id}-level`} value={level} onChange={(e) => setLevel(e.target.value)} className="field">
              <option value="">Select (optional)</option>
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <button type="submit" className={SUBMIT}>Continue</button>
        </fieldset>
      </form>

      {step === 2 && (
        <form noValidate data-form="trial-contact" onSubmit={step2}>
          <fieldset className="animate-step space-y-5">
            <legend className="contents"><H ref={heading} tabIndex={-1} className={HEADING}>Who should we contact?</H></legend>
            <div>
              <span id={`${id}-who`} className="field-label">I am the</span>
              <div role="radiogroup" aria-labelledby={`${id}-who`} className="flex flex-wrap gap-2">
                {["Parent", "Student"].map((w) => (
                  <button key={w} type="button" role="radio" aria-checked={who === w} className="chip-pick" onClick={() => setWho(w)}>{w}</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor={`${id}-name`} className="field-label">{who === "Parent" ? "Your name" : "Your name"}</label>
              <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name || undefined} className={`field ${errors.name ? "field-err" : ""}`} />
              {errors.name && <FieldError msg={errors.name} />}
            </div>
            <PhoneField value={phone} onChange={setPhone} error={errors.phone} />
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="btn btn-outline btn-md btn-press">Back</button>
              <button type="submit" className={SUBMIT}>Continue</button>
            </div>
          </fieldset>
        </form>
      )}

      {step === 3 && (
        <form noValidate data-form="trial-finish" onSubmit={step3}>
          <fieldset className="animate-step space-y-5">
            <legend className="contents"><H ref={heading} tabIndex={-1} className={HEADING}>When suits you?</H></legend>
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <input tabIndex={-1} autoComplete="off" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
            </div>
            <div>
              <span id={`${id}-time`} className="field-label">Preferred time (optional)</span>
              <div role="radiogroup" aria-labelledby={`${id}-time`} className="flex flex-wrap gap-2">
                {TIMES.map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={time === t} className="chip-pick" onClick={() => setTime(t)}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor={`${id}-note`} className="field-label">Anything we should know? (optional)</label>
              <textarea id={`${id}-note`} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-sm border border-[var(--border-strong)] bg-mist-25 px-4 py-3 text-base" />
            </div>
            {errors.network && <p role="alert" className="rounded-md bg-error-50 p-3 text-sm text-error-600">{errors.network}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(2)} className="btn btn-outline btn-md btn-press">Back</button>
              <button type="submit" disabled={busy} aria-busy={busy} className={SUBMIT}>{busy ? "Sending…" : "Book my free trial"}</button>
            </div>
          </fieldset>
        </form>
      )}

      {step === 4 && (
        <div role="status" className="space-y-3">
          <H ref={heading} tabIndex={-1} className="text-h3 outline-none">You're booked in</H>
          <p>Thank you, {name.trim()}. We'll message you on WhatsApp shortly to confirm your free {curriculum} {subject} trial class.</p>
          <a href={whatsappHref(`Page: ${path}`)} target="_blank" rel="noopener" className="btn btn-whatsapp btn-md btn-shine btn-press">
            <svg aria-hidden="true" className="size-5"><use href="/icons.svg?v=0258d4ef42#whatsapp" /></svg> Message us now
          </a>
        </div>
      )}
    </div>
  );
}
