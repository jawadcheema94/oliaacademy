import Link from "next/link";

export const metadata = { title: "Page not found | GradeUp International", robots: "noindex" };

export default function NotFound() {
  return (
    <section className="container-content py-24 text-center">
      <p className="text-sm font-semibold text-muted">404</p>
      <h1 className="text-h1 mt-2">This page could not be found</h1>
      <p className="mt-5 text-lead">It may have moved. Try the home page or book a free trial class.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="inline-flex h-11 items-center rounded-md border border-[var(--border)] px-4 font-semibold text-strong">Home</Link>
        <Link href="/free-trial" className="inline-flex h-11 items-center rounded-md bg-navy-900 px-4 font-semibold text-white">Book a free trial class</Link>
      </div>
    </section>
  );
}
