export const WIND_MIN = 3;
export const WIND_MAX = 28;

// roughly the beaufort scale
const SIGNS: [number, string][] = [
  [3, "Smoke drifts, flags hang still"],
  [7, "You feel it on your face, leaves rustle"],
  [12, "Twigs keep moving, a light flag lifts"],
  [18, "Dust and loose paper blow around"],
  [24, "Small trees sway"],
  [Infinity, "Umbrellas are hard to hold"],
];
export const describeWind = (mph: number) => SIGNS.find(([limit]) => mph <= limit)![1];

export function flyability(range: [number, number], mph: number): "flies" | "too calm" | "too windy" {
  if (mph < range[0]) return "too calm";
  return mph > range[1] ? "too windy" : "flies";
}
