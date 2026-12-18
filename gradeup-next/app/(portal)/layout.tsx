import type { Metadata, Viewport } from "next";
import "../site.css";
import site from "@/lib/site.json";

// Sign-in and tutor-application screens: full-screen, no site header/footer (same as the live site).
export const metadata: Metadata = {
  metadataBase: new URL("https://www.gradeupinternational.com"),
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#F7F3EA" };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={site.htmlClass} suppressHydrationWarning>
      <body className={site.portalBodyClass ?? undefined}>{children}</body>
    </html>
  );
}
