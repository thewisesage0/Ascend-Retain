// The one catalogue. The website, the checkout and the AI shopping server all read from here.
// Everything below is demo content: replace names, prices and ingredients with the real range.

export type Product = {
  id: string;
  word: string;
  name: string;
  kind: string;
  size: string;
  /** Whole naira. */
  price: number;
  line: string;
  about: string;
  how: string;
  ingredients: string[];
  goodFor: string[];
  image: string;
  /** Hero and card colours, light to deep. */
  world: [string, string, string];
};

export const CURRENCY = "NGN";
export const DELIVERY_FEE = 3500;
export const FREE_DELIVERY_FROM = 60000;

export const products: Product[] = [
  {
    id: "dew-drop", word: "dewy", name: "Dew Drop", kind: "Hydrating serum", size: "30 ml", price: 18500,
    line: "Water-light. Glass-bright.",
    about: "A thin, bouncy serum that sinks in fast and leaves skin looking freshly misted.",
    how: "Press three drops into damp skin, morning and night.",
    ingredients: ["Hyaluronic acid", "Niacinamide", "Rose water"],
    goodFor: ["dry", "dull", "all"],
    image: "/img/serum.webp", world: ["#fffafb", "#ffd3e0", "#ff9dbc"],
  },
  {
    id: "cloud-cream", word: "cloud", name: "Cloud Cream", kind: "Daily moisturiser", size: "50 ml", price: 21000,
    line: "Soft as a slow morning.",
    about: "A whipped cream that feels like nothing after a minute, and keeps skin soft all day.",
    how: "Warm a small scoop between your fingers, then press it over serum.",
    ingredients: ["Ceramides", "Squalane", "Shea butter"],
    goodFor: ["dry", "sensitive", "all"],
    image: "/img/cream.webp", world: ["#ffd0de", "#ff93b3", "#f5628f"],
  },
  {
    id: "petal-wash", word: "petal", name: "Petal Wash", kind: "Gel cleanser", size: "200 ml", price: 14000,
    line: "Clean, without the squeak.",
    about: "A soft gel that lifts off sunscreen, oil and city dust without leaving skin tight.",
    how: "Massage onto wet skin for a full minute. Rinse with lukewarm water.",
    ingredients: ["Rose extract", "Glycerin", "Gentle coconut cleansers"],
    goodFor: ["oily", "breakouts", "all"],
    image: "/img/pump.webp", world: ["#fff0f5", "#ffb9ce", "#ff7ea4"],
  },
  {
    id: "silk-balm", word: "silk", name: "Silk Balm", kind: "Body balm", size: "150 ml", price: 16500,
    line: "For knees, elbows and everything.",
    about: "A rich body balm that melts on contact and leaves a quiet sheen, not a greasy one.",
    how: "Smooth over warm skin straight after your shower.",
    ingredients: ["Cocoa butter", "Marula oil", "Vitamin E"],
    goodFor: ["dry", "body"],
    image: "/img/tube.webp", world: ["#ffffff", "#ffe6ee", "#ffb6cd"],
  },
  {
    id: "halo-mist", word: "halo", name: "Halo Mist", kind: "Face mist", size: "100 ml", price: 12500,
    line: "A small reset, any hour.",
    about: "A cloud-fine mist that wakes up tired skin and makes makeup sit softer.",
    how: "Close your eyes, hold it at arm's length, and spray twice.",
    ingredients: ["Aloe vera", "Cucumber water", "Panthenol"],
    goodFor: ["dull", "oily", "sensitive"],
    image: "/img/mist.webp", world: ["#ffd9ec", "#ff9fcb", "#ef5fa2"],
  },
  {
    id: "full-glow", word: "glow", name: "The Full Glow", kind: "All five, in one box", size: "Set of 5", price: 72000,
    line: "The whole shelf, for less.",
    about: "Petal Wash, Halo Mist, Dew Drop, Cloud Cream and Silk Balm, packed together as a gift or a fresh start.",
    how: "Wash, mist, serum, cream. Balm for the body.",
    ingredients: ["Everything above"],
    goodFor: ["all", "gift"],
    image: "/img/set.webp", world: ["#ffffff", "#ffd0de", "#ff8db0"],
  },
];

export const heroProducts = products.filter((p) => p.id !== "full-glow");

export const getProduct = (id: string) => products.find((p) => p.id === id);

export const money = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 }).format(n);
