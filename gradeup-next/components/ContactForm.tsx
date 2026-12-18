"use client";
import { useId, useRef, useState } from "react";
import PhoneField, { toE164, phoneError, type Phone } from "./PhoneField";

const INPUT = "h-12 w-full rounded-sm border border-[var(--border-strong)] bg-mist-25 px-4 text-base text-fg focus:border-navy-600 focus:ring-2 focus:ring-navy-600/25";
const LABEL = "mb-2 block text-[15px] font-semibold text-strong";

// Port of the live site's contact form.
export default function ContactForm() {
  const id = useId();
  const startedAt = useRef(Date.now());
  const [name, setName] = useState("");
  const [phone, setPhone] = useState<Phone>({ iso: "PK", national: "" });
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (name.trim().length < 2) err.name = "Enter your name.";
    const e164 = toE164(phone);
    if (!e164) err.phone = phoneError(phone.iso);
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) err.email = "Enter a valid email address, or leave it blank.";
    if (message.trim().length < 5) err.message = "Tell us briefly how we can help.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const r = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "complete", type: "parent", name: name.trim(), phone: e164, email: email.trim(), message: message.trim(), sourcePage: "/contact", website: honeypot, startedAt: startedAt.current }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error();
      setDone(true);
    } catch {
      setErrors({ network: "Your message didn't send. Check your connection and try again." });
    } finally { setBusy(false); }
  }

  if (done) return (
    <div role="status" className="space-y-3 rounded-xl border border-[var(--border)] bg-surface p-6">
      <h3 tabIndex={-1} className="text-h3 outline-none">Message received</h3>
      <p>Thank you. We'll reply on WhatsApp or email as soon as we can.</p>
    </div>
  );

  return (
    <form noValidate data-form="contact" onSubmit={submit} className="space-y-5 rounded-xl border border-[var(--border)] bg-surface p-6 md:p-8">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <input tabIndex={-1} autoComplete="off" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>
      {errors.network && <p role="alert" className="rounded-md bg-error-50 p-3 text-sm text-error-600">{errors.network}</p>}
      <div>
        <label htmlFor={`${id}-name`} className={LABEL}>Name</label>
        <input id={`${id}-name`} className={INPUT} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name || undefined} />
        {errors.name && <p className="mt-2 text-sm text-[var(--error)]">{errors.name}</p>}
      </div>
      <PhoneField value={phone} onChange={setPhone} error={errors.phone} helper="We usually reply on WhatsApp." />
      <div>
        <label htmlFor={`${id}-email`} className={LABEL}>Email (optional)</label>
        <input id={`${id}-email`} type="email" className={INPUT} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {errors.email && <p className="mt-2 text-sm text-[var(--error)]">{errors.email}</p>}
      </div>
      <div>
        <label htmlFor={`${id}-msg`} className={LABEL}>Message</label>
        <textarea id={`${id}-msg`} rows={4} maxLength={2000} className="w-full rounded-sm border border-[var(--border-strong)] bg-mist-25 px-4 py-3 text-base" value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!errors.message || undefined} />
        {errors.message && <p className="mt-2 text-sm text-[var(--error)]">{errors.message}</p>}
      </div>
      <button type="submit" disabled={busy} aria-busy={busy} className="btn btn-primary btn-md btn-shine btn-press w-full">{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
