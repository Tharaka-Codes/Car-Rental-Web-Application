import { z } from "zod";
const line = (max = 100) =>
  z.string().trim().min(1, "Please fill in this field").max(max);
export const id = z.string().regex(/^[a-zA-Z0-9-]{1,48}$/);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ()-]{7,24}$/, "Enter a phone number.")
  .refine(
    (v) => /^\d{7,15}$/.test(v.replace(/\D/g, "")),
    "Enter a phone number",
  );
const email = z.email({ error: "Enter a valid email address." }).max(150);
const image = z
  .string()
  .regex(
    /^\/(images\/(kdh|kdh-coast|axio|yaris|axio-roses|axio-bows|axio-ribbon|yaris-red|yaris-sunset|yaris-orchids)\.webp|api\/photo\/[a-f0-9]{24})$/,
    "Choose a photo",
  );
export const schemas = {
  settings: z.object({
    name: line(36),
    area: line(),
    phone,
    email,
    about: line(2000),
    headline: line(55),
    intro: line(150),
    hero: image,
  }),
  vehicles: z.object({
    id,
    name: line(60),
    seats: z.int().min(1).max(60),
    transmission: z.enum(["Automatic", "Manual"]),
    fuel: z.enum(["Petrol", "Diesel", "Hybrid", "Electric"]),
    image,
    visibility: z.enum(["Listed", "Hidden"]),
  }),
  packages: z.object({
    id,
    vehicle: id,
    name: line(65),
    category: z.enum(["Hire", "Tour"]),
    hours: z.int().min(1).max(720),
    price: z.int().positive().max(100000000),
    details: line(500),
  }),
  gallery: z.object({
    id,
    caption: line(),
    image,
    width: z.int().positive().optional(),
    height: z.int().positive().optional(),
  }),
  faq: z.object({ id, question: line(180), answer: line(1000) }),
};
export const catalogSchema = z
  .object({
    revision: z.int().nonnegative(),
    settings: schemas.settings,
    vehicles: schemas.vehicles.array().max(500),
    packages: schemas.packages.array().max(2000),
    gallery: schemas.gallery.array().max(500),
    faq: schemas.faq.array().max(200),
  })
  .superRefine((c, ctx) => {
    for (const list of [c.vehicles, c.packages, c.gallery, c.faq])
      if (new Set(list.map((v) => v.id)).size !== list.length)
        ctx.addIssue({ code: "custom", message: "Duplicate ID" });
    if (c.packages.some((p) => !c.vehicles.some((v) => v.id === p.vehicle)))
      ctx.addIssue({
        code: "custom",
        message: "Remove this vehicle’s packages first.",
      });
  });
export type Catalog = z.infer<typeof catalogSchema>;
export type Package = Catalog["packages"][number];
export const when = (date: string, time: string) =>
  Date.parse(date + "T" + time + ":00+05:30");
export const local = (ms: number) =>
  new Date(ms + 19800000).toISOString().slice(0, 16);
export const money = (price: number) => "LKR " + price.toLocaleString("en-US");
const slot = z.object({
  date: z.iso.date({ error: "Choose a date." }),
  time: z.iso.time({ precision: -1, error: "Choose a time." }),
});
export const future = (s: z.infer<typeof slot>) =>
  when(s.date, s.time) > Date.now() &&
  when(s.date, s.time) < Date.now() + 730 * 86400000;
export const dateRule = {
  path: ["date"],
  message: "Choose a future time within two years (Sri Lanka).",
};
export const searchSchema = slot
  .extend({ category: z.enum(["All", "Hire", "Tour"]) })
  .refine(future, dateRule);
export const guest = slot.extend({
  packageId: id,
  name: line(80),
  phone,
  email,
  pickup: line(200),
  revision: z.int().nonnegative(),
});
export const requestSchema = guest.refine(future, dateRule);
export const editSchema = guest.extend({
  id: id.optional(),
  status: z.enum(["Pending", "Confirmed", "Rejected", "Cancelled"]),
  version: z.int().nonnegative(),
});
export const login = z.object({ password: z.string().min(12).max(128) });
export type Booking = z.infer<typeof editSchema> & {
  id: string;
  start: number;
  end: number;
  offer: Package;
  car: string;
  created: number;
};
export function options(
  c: Catalog,
  filter?: z.infer<typeof searchSchema>,
  busy: string[] = [],
) {
  return c.vehicles
    .filter((v) => v.visibility === "Listed")
    .map((v) => ({
      ...v,
      offers: c.packages
        .filter(
          (p) =>
            p.vehicle === v.id &&
            (!filter ||
              filter.category === "All" ||
              p.category === filter.category) &&
            !busy.includes(p.id),
        )
        .sort((a, b) => a.price - b.price),
    }))
    .filter((v) => v.offers.length);
}

export const changePasswordSchema = z
  .object({
    currentPassword: login.shape.password,
    newPassword: z
      .string()
      .min(15, "Use at least 15 characters.")
      .max(128)
      .refine(
        (value) => value.trim().length >= 15,
        "Use at least 15 characters without counting spaces at either end.",
      ),
    confirmPassword: z.string().max(128),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a different password.",
  });
