"use client";
import { usePathname } from "next/navigation";
import { whatsappHref } from "@/lib/whatsapp";

// ponytail: the live site opens an AI assistant here; this sends the question to WhatsApp instead.
// Swap the onClick for a chat panel when there is an assistant backend.
export default function AskButton({ className, prompt, children, ...rest }: React.ComponentProps<"button"> & { prompt?: string }) {
  const path = usePathname();
  return (
    <button type="button" className={className} {...rest}
      onClick={() => window.open(whatsappHref(`Page: ${path}`, prompt ?? "Hi GradeUp, I have a question."), "_blank", "noopener")}>
      {children}
    </button>
  );
}
