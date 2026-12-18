import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/apply/"] }, sitemap: "https://www.gradeupinternational.com/sitemap.xml" };
}
