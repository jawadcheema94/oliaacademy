import type { MetadataRoute } from "next";
import routes from "@/lib/routes.json";

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((r) => ({ url: `https://www.gradeupinternational.com${r === "/" ? "" : r}` }));
}
