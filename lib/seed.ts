import { catalogSchema } from "./model";
const vehicles = [
  "Mercedes-Benz E-Class",
  "Toyota Land Cruiser Prado",
  "Toyota Hiace",
  "BMW 5 Series",
  "Toyota Prius",
  "Honda Vezel",
].map((name, i) => ({
  name,
  id: "v" + i,
  image: "/images/car" + i + ".webp",
  seats: [4, 7, 12, 4, 4, 5][i],
  transmission: "Automatic",
  fuel: ["Petrol", "Diesel", "Diesel", "Petrol", "Hybrid", "Hybrid"][i],
  visibility: "Listed",
}));
export const demo = catalogSchema.parse({
  revision: 0,
  settings: {
    name: "Ceylon Drive",
    area: "Colombo, Sri Lanka",
    phone: "+94 77 000 0000",
    email: "hello@example.com",
    headline: "Your journey, our wheels.",
    intro:
      "From wedding hires to island tours, find the right ride in Sri Lanka.",
    about:
      "We bring wedding cars and island tours together in one place. Based in Colombo, our team helps you plan the drive, from a morning ceremony to a weekend in the hills. Pick a vehicle and a package, then tell us where to meet you.",
    hero: "/images/coast.webp",
  },
  vehicles,
  packages: vehicles.flatMap(({ id: vehicle }, i) => [
    ...(i === 2 || i === 5
      ? []
      : [
          {
            id: "h" + i,
            vehicle,
            name: "Wedding hire",
            category: "Hire",
            hours: 5,
            price: [35000, 32000, 0, 38000, 15000][i],
            details:
              "Includes a driver and up to 60 km. Flowers by arrangement.",
          },
        ]),
    ...(i === 0 || i === 3
      ? []
      : [
          {
            id: "t" + i,
            vehicle,
            name: "Island day tour",
            category: "Tour",
            hours: 10,
            price: [0, 28000, 22000, 0, 12500, 18000][i],
            details:
              "Includes a driver and up to 150 km. Plan your stops with us.",
          },
        ]),
  ]),
  gallery: vehicles.map((v) => ({ id: v.id, caption: v.name, image: v.image })),
  faq: [
    [
      "How do I reserve a vehicle?",
      "Pick a date, time and package. Send your details and we will hold your time until our team reviews the request.",
    ],
    [
      "Do I need to pay online?",
      "No. Our team will discuss payment with you when confirming your trip.",
    ],
    [
      "Is a driver included?",
      "Check each package for driver and distance details.",
    ],
    [
      "Can I change my request?",
      "Contact us with your booking reference and your preferred time.",
    ],
  ].map(([question, answer], i) => ({ question, answer, id: "q" + i })),
});
