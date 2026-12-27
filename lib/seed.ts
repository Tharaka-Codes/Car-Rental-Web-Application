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
const [kdh, axio, yaris] = vehicles.map((v) => ({
  id: v.id,
  caption: v.name,
  image: v.image,
}));
function wedding(id: string, caption: string, height: number) {
  return { id, caption, image: `/images/${id}.webp`, width: 412, height };
}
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
  gallery: [
    wedding("axio-roses", "White Axio with blush roses and ivory tulle", 620),
    yaris,
    wedding("axio-ribbon", "Pink roses and a satin bow on the Axio door", 412),
    wedding("yaris-red", "Blue Yaris with red roses under a floral arch", 490),
    wedding("axio-bows", "Peach flowers and trailing ribbons on the Axio", 452),
    kdh,
    wedding("yaris-orchids", "White orchids on the blue Yaris bonnet", 412),
    axio,
    wedding(
      "yaris-sunset",
      "Yaris with white flowers at sunset by the sea",
      620,
    ),
  ],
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
