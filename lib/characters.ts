// Collectable avatar characters. Unlocked with reward points (some need Premium).

export type Accessory = "none" | "shades" | "crown" | "horns" | "mask" | "visor" | "beanie";

export type Character = {
  id: string;
  name: string;
  tagline: string;
  price: number; // points
  premium: boolean; // Premium members only
  bg: [string, string];
  body: [string, string];
  band: string;
  accessory: Accessory;
};

export const CHARACTERS: Character[] = [
  { id: "classic", name: "Peaky", tagline: "The original gym buddy.", price: 0, premium: false, bg: ["#2b2e3a", "#101015"], body: ["#ff8a3d", "#e0260c"], band: "#d7ff3c", accessory: "none" },
  { id: "iron", name: "Iron Pump", tagline: "Too cool for cardio.", price: 150, premium: false, bg: ["#3b4252", "#151820"], body: ["#c3cad8", "#5b6475"], band: "#ff5a1f", accessory: "shades" },
  { id: "volt", name: "Volt Rush", tagline: "Pure pre-workout energy.", price: 200, premium: false, bg: ["#1f2a10", "#0b0f05"], body: ["#e6ff6a", "#7ac70c"], band: "#ff5a1f", accessory: "none" },
  { id: "frost", name: "Frosty", tagline: "Ice baths? Daily.", price: 250, premium: false, bg: ["#11314a", "#07131f"], body: ["#bff0ff", "#3aa0d8"], band: "#ffffff", accessory: "beanie" },
  { id: "ninja", name: "Shadow Ninja", tagline: "Silent but deadly sets.", price: 350, premium: false, bg: ["#2a1014", "#0c0507"], body: ["#4a4e5e", "#15161c"], band: "#e11d48", accessory: "mask" },
  { id: "lava", name: "Lava Beast", tagline: "Burns 1000 kcal by breathing.", price: 400, premium: false, bg: ["#3a0c06", "#120403"], body: ["#ff6b4a", "#8b0a0a"], band: "#ffb703", accessory: "horns" },
  { id: "cyber", name: "Cyber Peak", tagline: "Runs on protein and wifi.", price: 300, premium: true, bg: ["#1d1240", "#08051a"], body: ["#c4a1ff", "#5b2bd6"], band: "#22d3ee", accessory: "visor" },
  { id: "gold", name: "Golden Champ", tagline: "Only for the elite.", price: 500, premium: true, bg: ["#3a2a05", "#120c01"], body: ["#ffe27a", "#d49a06"], band: "#ff5a1f", accessory: "crown" },
];

export function getCharacter(id?: string | null): Character {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
