import { notFound } from "next/navigation";

// Unknown URLs render (site)/not-found.tsx inside the site layout instead of Next's bare 404.
export default function Missing() {
  notFound();
}
