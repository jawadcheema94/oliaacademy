"use client";
import { useId } from "react";

export const COUNTRIES = [
  { iso: "PK", dial: "92", name: "Pakistan", example: "300 1234567" },
  { iso: "AE", dial: "971", name: "United Arab Emirates", example: "50 123 4567" },
  { iso: "SA", dial: "966", name: "Saudi Arabia", example: "50 123 4567" },
  { iso: "QA", dial: "974", name: "Qatar", example: "3312 3456" },
  { iso: "OM", dial: "968", name: "Oman", example: "9212 3456" },
  { iso: "KW", dial: "965", name: "Kuwait", example: "500 12345" },
  { iso: "BH", dial: "973", name: "Bahrain", example: "3600 1234" },
  { iso: "EG", dial: "20", name: "Egypt", example: "100 123 4567" },
  { iso: "LK", dial: "94", name: "Sri Lanka", example: "71 234 5678" },
  { iso: "MV", dial: "960", name: "Maldives", example: "771 2345" },
  { iso: "MU", dial: "230", name: "Mauritius", example: "5251 2345" },
  { iso: "GB", dial: "44", name: "United Kingdom", example: "7400 123456" },
  { iso: "CA", dial: "1", name: "Canada", example: "506 234 5678" },
  { iso: "US", dial: "1", name: "United States", example: "201 555 0123" },
  { iso: "AU", dial: "61", name: "Australia", example: "412 345 678" },
  { iso: "IN", dial: "91", name: "India", example: "81234 56789" },
];
export type Phone = { iso: string; national: string };

// ponytail: length check only (E.164 is 8–15 digits); the live site used libphonenumber, add it if bad numbers get through.
export function toE164({ iso, national }: Phone): string | null {
  const c = COUNTRIES.find((x) => x.iso === iso) ?? COUNTRIES[0];
  const digits = national.replace(/\D/g, "").replace(/^0+/, "");
  const full = c.dial + digits;
  return digits.length >= 6 && full.length >= 8 && full.length <= 15 ? `+${full}` : null;
}
export const phoneError = (iso: string) => {
  const c = COUNTRIES.find((x) => x.iso === iso);
  return c ? `Enter a valid WhatsApp number for ${c.name}, like ${c.example}.` : "Enter a valid WhatsApp number.";
};

export default function PhoneField({ value, onChange, error, label = "WhatsApp number", helper = "We'll message you on WhatsApp to confirm your trial." }:
  { value: Phone; onChange: (p: Phone) => void; error?: string; label?: string; helper?: string }) {
  const id = useId();
  const c = COUNTRIES.find((x) => x.iso === value.iso) ?? COUNTRIES[0];
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] font-semibold text-strong">{label}</label>
      <div className={`flex h-12 overflow-hidden rounded-sm border bg-mist-25 focus-within:border-navy-600 focus-within:ring-2 focus-within:ring-navy-600/25 ${error ? "border-error-600" : "border-[var(--border-strong)]"}`}>
        <label htmlFor={`${id}-cc`} className="sr-only">Country code</label>
        <select id={`${id}-cc`} value={c.iso} onChange={(e) => onChange({ ...value, iso: e.target.value })} autoComplete="tel-country-code"
          className="h-full max-w-[42%] shrink-0 border-r border-[var(--border)] bg-transparent pl-3 pr-1 text-base font-semibold text-strong">
          {COUNTRIES.map((x) => <option key={x.iso} value={x.iso}>{x.iso} +{x.dial}</option>)}
        </select>
        <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" enterKeyHint="next" required placeholder={c.example}
          value={value.national} onChange={(e) => onChange({ ...value, national: e.target.value })}
          aria-invalid={!!error || undefined} aria-describedby={`${id}-help`}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-fg outline-none placeholder:text-mist-400" />
      </div>
      {error && <FieldError msg={error} />}
      {helper && <p id={`${id}-help`} className="mt-2 text-sm text-muted">{helper}</p>}
    </div>
  );
}

export const FieldError = ({ msg, id }: { msg: string; id?: string }) => (
  <p id={id} className="mt-2 flex items-start gap-1.5 text-sm text-[var(--error)]">
    <svg aria-hidden="true" className="i mt-0.5 size-4 shrink-0"><use href="/icons.svg?v=0258d4ef42#circle-alert" /></svg>{msg}
  </p>
);
