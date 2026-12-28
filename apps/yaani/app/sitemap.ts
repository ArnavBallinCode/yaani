import type { MetadataRoute } from "next";
import { origin, pages } from "@/lib/discovery";

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(([path]) => ({ url: origin + path }));
}
