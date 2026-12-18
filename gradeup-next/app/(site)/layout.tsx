import type { Metadata, Viewport } from "next";
import "../site.css";
import site from "@/lib/site.json";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomActions from "@/components/BottomActions";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.gradeupinternational.com"),
  applicationName: "GradeUp International",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
  formatDetection: { telephone: false },
  openGraph: { siteName: "GradeUp International", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: "GradeUp International study guides" }] } },
};
export const viewport: Viewport = { themeColor: "#F7F3EA" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={site.htmlClass} suppressHydrationWarning>
      <head>
        {/* adds html.js and reveals [data-reveal] blocks on scroll (copied from the live site) */}
        <script dangerouslySetInnerHTML={{ __html: site.headScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <BottomActions />
      </body>
    </html>
  );
}
