import { pages } from "@/lib/site";
export default function sitemap() {
  return Object.keys(pages).map((path) => ({
    url: new URL(path, process.env.SITE_URL || "http://localhost:3000").href,
  }));
}
