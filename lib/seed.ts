import { catalogSchema } from "./model";
const fleet = [
  {
    id: "kdh",
    name: "Toyota Hiace KDH",
    seats: 12,
    fuel: "Diesel",
    hire: 20000,
    tour: 22000,
  },
  {
    id: "axio",
    name: "Toyota Corolla Axio",
    seats: 4,
    fuel: "Hybrid",
    hire: 15000,
    tour: 12500,
  },
  {
    id: "yaris",
    name: "Toyota Yaris",
    seats: 4,
    fuel: "Petrol",
    hire: 15000,
    tour: 12500,
  },
];
const vehicles = fleet.map(({ id, name, seats, fuel }) => ({
  id,
  name,
  seats,
  fuel,
  image: `/images/${id}.webp`,
  transmission: "Automatic",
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
    hero: "/images/kdh-coast.webp",
  },
  vehicles,
  packages: fleet.flatMap(({ id: vehicle, hire, tour }) => [
    {
      id: vehicle + "-hire",
      vehicle,
      name: "Wedding hire",
      category: "Hire",
      hours: 5,
      price: hire,
      details: "Includes a driver and up to 60 km. Flowers by arrangement.",
    },
    {
      id: vehicle + "-tour",
      vehicle,
      name: "Island day tour",
      category: "Tour",
      hours: 10,
      price: tour,
      details: "Includes a driver and up to 150 km. Plan your stops with us.",
    },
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
