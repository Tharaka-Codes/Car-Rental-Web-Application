export default function robots() {
  return {
    rules: { user: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: new URL(
      "/sitemap.xml",
      process.env.SITE_URL || "http://localhost:3000",
    ).href,
  };
}
