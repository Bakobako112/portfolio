export const RIPSTOP = {
  red: "#E4412B",
  orange: "#F58A1F",
  yellow: "#FFC629",
  teal: "#12908E",
  blue: "#2A5BD7",
  navy: "#1C2B5A",
  sky: "#8CC9EE",
  pink: "#F28AAE",
  white: "#FFFDF7",
} as const;

export type Colour = keyof typeof RIPSTOP;
export const KINDS = ["single_line", "stunt", "accessory"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = {
  single_line: "Single line",
  stunt: "Stunt",
  accessory: "Accessories",
};

export type Skill = "First kite" | "Some practice" | "Experienced";
export type Shape =
  | "delta" | "diamond" | "rokkaku" | "box" | "parafoil" | "sled"
  | "stunt" | "fighter" | "spool" | "winder" | "tail" | "patch";

export type Product = {
  id: string;
  name: string;
  kind: Kind;
  shape: Shape;
  colours: [Colour, Colour, Colour];
  priceCents: number;
  // mph
  wind: [number, number] | null;
  skill: Skill | null;
  summary: string;
  description: string;
  specs: [string, string][];
  stock: { start: number; reorderAt: number; reorderQty: number };
  popularity: number;
};

export const PRODUCTS = [
  {
    id: "kestrel", name: "Kestrel", kind: "single_line", shape: "delta",
    colours: ["red", "yellow", "navy"], priceCents: 3800, wind: [6, 18], skill: "First kite",
    summary: "A steady delta that launches from your hand.",
    description:
      "The kite we hand to people who have never flown one. The wide wings find lift in light wind, and the loose spreader lets gusts spill off instead of pulling you down the beach.",
    specs: [["Wingspan", "68 in"], ["Sail", "Ripstop nylon"], ["Frame", "Fibreglass"], ["Line included", "300 ft, 50 lb"]],
    stock: { start: 5, reorderAt: 4, reorderQty: 12 }, popularity: 20,
  },
  {
    id: "paperboy", name: "Paperboy", kind: "single_line", shape: "diamond",
    colours: ["blue", "white", "red"], priceCents: 2400, wind: [8, 16], skill: "First kite",
    summary: "The kite you drew as a child, with a proper bow in it.",
    description:
      "A classic diamond with a bowed cross-spar, so it stays level without a long tail. Rolls up to the size of an umbrella.",
    specs: [["Height", "34 in"], ["Sail", "Ripstop nylon"], ["Frame", "Birch and fibreglass"], ["Line included", "200 ft, 30 lb"]],
    stock: { start: 18, reorderAt: 6, reorderQty: 20 }, popularity: 17,
  },
  {
    id: "sanjo", name: "Sanjo", kind: "single_line", shape: "rokkaku",
    colours: ["navy", "pink", "white"], priceCents: 6400, wind: [5, 16], skill: "Some practice",
    summary: "A six-sided rokkaku that climbs almost straight up.",
    description:
      "Built on the Japanese rokkaku pattern. Bow the two cross-spars before you launch: more bow for stability, less for a steeper line and sharper steering.",
    specs: [["Height", "60 in"], ["Sail", "Ripstop polyester"], ["Frame", "Carbon spine"], ["Line included", "None"]],
    stock: { start: 9, reorderAt: 3, reorderQty: 8 }, popularity: 8,
  },
  {
    id: "crate", name: "Crate", kind: "single_line", shape: "box",
    colours: ["orange", "teal", "navy"], priceCents: 7200, wind: [12, 25], skill: "Some practice",
    summary: "A box kite for the days other kites stay in the car.",
    description:
      "Two open cells and four long spars. It needs real wind to get going, and then it sits there like it has been nailed to the sky.",
    specs: [["Height", "36 in"], ["Sail", "Ripstop nylon"], ["Frame", "Ash"], ["Line included", "300 ft, 90 lb"]],
    stock: { start: 7, reorderAt: 3, reorderQty: 6 }, popularity: 6,
  },
  {
    id: "bellows", name: "Bellows", kind: "single_line", shape: "parafoil",
    colours: ["teal", "yellow", "white"], priceCents: 5800, wind: [8, 20], skill: "First kite",
    summary: "No spars at all. The wind is the frame.",
    description:
      "A soft parafoil that packs into its own pocket. Air rams into the open cells and holds the shape, so there is nothing to snap when it comes down hard.",
    specs: [["Width", "54 in"], ["Sail", "Coated ripstop"], ["Frame", "None"], ["Line included", "300 ft, 90 lb"]],
    stock: { start: 14, reorderAt: 5, reorderQty: 12 }, popularity: 11,
  },
  {
    id: "skiff", name: "Skiff", kind: "single_line", shape: "sled",
    colours: ["yellow", "sky", "red"], priceCents: 1800, wind: [8, 18], skill: "First kite",
    summary: "Two spars, two vents, ready in ten seconds.",
    description:
      "A vented sled for small hands. Unroll it, clip the line, and let go. The vents keep it open when the wind drops for a moment.",
    specs: [["Height", "30 in"], ["Sail", "Ripstop nylon"], ["Frame", "Fibreglass"], ["Line included", "150 ft, 30 lb"]],
    stock: { start: 26, reorderAt: 8, reorderQty: 24 }, popularity: 16,
  },
  {
    id: "patang", name: "Patang", kind: "single_line", shape: "fighter",
    colours: ["pink", "orange", "blue"], priceCents: 2200, wind: [5, 14], skill: "Experienced",
    summary: "An Indian fighter that spins until you tell it not to.",
    description:
      "Unstable on purpose. Slack line makes it turn, a sharp pull sends it wherever the nose is pointing. Learn it in an empty field.",
    specs: [["Width", "24 in"], ["Sail", "Ripstop polyester"], ["Frame", "Bamboo"], ["Line included", "None"]],
    stock: { start: 12, reorderAt: 4, reorderQty: 15 }, popularity: 5,
  },
  {
    id: "heron", name: "Heron", kind: "single_line", shape: "delta",
    colours: ["sky", "navy", "white"], priceCents: 8400, wind: [4, 12], skill: "First kite",
    summary: "A ten-foot delta for evenings with barely any wind.",
    description:
      "All sail and very little weight. It will go up on a breeze you can hardly feel, and it will pull harder than you expect once it is there.",
    specs: [["Wingspan", "120 in"], ["Sail", "Ripstop polyester"], ["Frame", "Carbon"], ["Line included", "500 ft, 90 lb"]],
    stock: { start: 6, reorderAt: 2, reorderQty: 5 }, popularity: 7,
  },
  {
    id: "switchback", name: "Switchback", kind: "stunt", shape: "stunt",
    colours: ["blue", "orange", "white"], priceCents: 9600, wind: [8, 22], skill: "Some practice",
    summary: "A two-line kite for learning loops and ground passes.",
    description:
      "Pull left to turn left, pull right to turn right. Tough leading edges forgive the nose-first landings you are going to have.",
    specs: [["Wingspan", "72 in"], ["Sail", "Ripstop polyester"], ["Frame", "Wrapped carbon"], ["Line included", "2 × 85 ft, 90 lb"]],
    stock: { start: 10, reorderAt: 4, reorderQty: 8 }, popularity: 9,
  },
  {
    id: "razorbill", name: "Razorbill", kind: "stunt", shape: "stunt",
    colours: ["navy", "red", "sky"], priceCents: 14800, wind: [4, 14], skill: "Experienced",
    summary: "An ultralight for slow tricks in slow air.",
    description:
      "Tapered carbon and a paper-thin sail. It will slack-line tricks at walking pace and it will break if you fly it in a gale.",
    specs: [["Wingspan", "90 in"], ["Sail", "Icarex"], ["Frame", "Tapered carbon"], ["Line included", "None"]],
    stock: { start: 4, reorderAt: 1, reorderQty: 3 }, popularity: 3,
  },
  {
    id: "spool", name: "Braided line, 500 ft", kind: "accessory", shape: "spool",
    colours: ["yellow", "navy", "white"], priceCents: 1400, wind: null, skill: null,
    summary: "90 lb braided polyester on a plastic spool.",
    description: "Low stretch, easy on the fingers, bright enough to find in the grass.",
    specs: [["Strength", "90 lb"], ["Length", "500 ft"], ["Material", "Braided polyester"]],
    stock: { start: 40, reorderAt: 12, reorderQty: 40 }, popularity: 15,
  },
  {
    id: "winder", name: "Hoop winder", kind: "accessory", shape: "winder",
    colours: ["red", "white", "navy"], priceCents: 1900, wind: null, skill: null,
    summary: "Brings in 300 feet of line in about a minute.",
    description: "A smooth nine-inch hoop. Hold it steady and wind around it; there is no crank to jam with sand.",
    specs: [["Diameter", "9 in"], ["Material", "ABS"], ["Holds", "1,000 ft of 90 lb line"]],
    stock: { start: 22, reorderAt: 6, reorderQty: 20 }, popularity: 9,
  },
  {
    id: "tail", name: "Tube tail, 30 ft", kind: "accessory", shape: "tail",
    colours: ["orange", "pink", "yellow"], priceCents: 1600, wind: null, skill: null,
    summary: "Adds drag, and makes every loop visible.",
    description: "A spun tube that fills with air. Settles a jumpy kite in strong wind and draws circles behind a stunt kite.",
    specs: [["Length", "30 ft"], ["Material", "Ripstop nylon"], ["Clip", "Swivel"]],
    stock: { start: 19, reorderAt: 6, reorderQty: 18 }, popularity: 8,
  },
  {
    id: "patch", name: "Sail repair kit", kind: "accessory", shape: "patch",
    colours: ["white", "blue", "red"], priceCents: 900, wind: null, skill: null,
    summary: "Ripstop tape, thread and two spare nocks.",
    description: "Enough to get you flying again the same afternoon.",
    specs: [["Tape", "3 colours, 24 in each"], ["Thread", "Bonded polyester"], ["Nocks", "2"]],
    stock: { start: 31, reorderAt: 8, reorderQty: 30 }, popularity: 6,
  },
] as const satisfies readonly Product[];

export const PRODUCT_IDS = PRODUCTS.map((p) => p.id) as [string, ...string[]];
export const FEATURED_PRODUCT_ID = "kestrel";

const byId = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]));
export function getProduct(id: string): Product | undefined {
  return byId.get(id);
}

export const REGIONS = ["west", "midwest", "south", "northeast", "canada"] as const;
export type Region = (typeof REGIONS)[number];
export const REGION_LABEL: Record<Region, string> = {
  west: "West", midwest: "Midwest", south: "South", northeast: "Northeast", canada: "Canada",
};

export const CHANNELS = ["online", "stall", "wholesale"] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_LABEL: Record<Channel, string> = {
  online: "Online store", stall: "Beach stall", wholesale: "Wholesale",
};
