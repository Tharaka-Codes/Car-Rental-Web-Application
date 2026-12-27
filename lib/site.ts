import { cache } from "react";
import { read } from "./store";
export const site = cache(async () => {
  const c = await read();
  const vehicles = c.vehicles.filter((v) => v.visibility === "Listed");
  return {
    ...c,
    vehicles,
    packages: c.packages.filter((p) =>
      vehicles.some((v) => v.id === p.vehicle),
    ),
  };
});
export const pages = {
  "/": "Home",
  "/vehicles": "Vehicles",
  "/gallery": "Gallery",
  "/about": "About us",
  "/faq": "FAQ",
  "/contact": "Contact us",
};
export async function meta(path: keyof typeof pages) {
  const { settings: s } = await site();
  const title =
    (path === "/" ? "Car Hire & Tours in Sri Lanka" : pages[path]) +
    " | " +
    s.name;
  const description =
    path === "/" ? s.intro : pages[path] + " – " + s.name + ". " + s.intro;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: [s.hero] },
  };
}
