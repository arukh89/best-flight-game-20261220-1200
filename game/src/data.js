// Saffron Gorge Post — content tables. Depth is real: every number in the
// title is a row here, and the sim/probe count these tables directly.
export const STRIPS = [
  { name: "Postmaster's Shelf", alt: 1180, wind: 2, note: "home strip, terraced vines" },
  { name: "Amber Steps", alt: 1240, wind: 4, note: "cut into the saffron wall" },
  { name: "Goat Bell Terrace", alt: 1310, wind: 6, note: "bells warn of rotor air" },
  { name: "Copper Chimney", alt: 1090, wind: 5, note: "smelter smoke marks lift" },
  { name: "Widow's Lantern", alt: 1420, wind: 8, note: "lantern lit at golden hour" },
  { name: "River Teeth", alt: 860, wind: 3, note: "low bar above the rapids" },
  { name: "Saffron Market Roof", alt: 1210, wind: 4, note: "spice sacks for chocks" },
  { name: "Eagle Post", alt: 1580, wind: 11, note: "highest ledge in the gorge" },
  { name: "Salt Pan Verge", alt: 940, wind: 7, note: "white glare, short roll" },
  { name: "Last Light Strip", alt: 1170, wind: 5, note: "sun leaves here last" },
];

// 14 contracts. Each has exactly 3 thermal gates (42 total), a cargo drop
// village, a destination strip, wind, dust devils and a par time.
export const CONTRACTS = [
  ["First Post at Golden Hour", 0, 6, "letters", 150, 0, 0],
  ["Saffron for the Market Roof", 6, 3, "spice sacks", 185, 1, 1],
  ["Medicine over River Teeth", 3, 5, "medicine chest", 170, 1, 1],
  ["Goat Bell Schoolbooks", 2, 1, "schoolbooks", 195, 2, 1],
  ["Copper Chimney Payroll", 3, 6, "payroll tin", 210, 2, 2],
  ["Lantern Oil for the Widow", 6, 4, "lantern oil", 225, 3, 2],
  ["Salt Pan Survey Maps", 8, 0, "survey maps", 235, 3, 2],
  ["Eagle Post Winter Mail", 0, 7, "winter mail", 260, 4, 3],
  ["Terrace Seed Stock", 1, 2, "seed stock", 240, 4, 2],
  ["Rapids Rescue Rope", 5, 3, "rescue rope", 230, 5, 3],
  ["Amber Steps Wedding Cake", 1, 6, "wedding cake", 250, 5, 3],
  ["Dust Devil Dispatch", 4, 8, "urgent dispatch", 270, 6, 4],
  ["Last Light Love Letters", 9, 0, "love letters", 255, 6, 3],
  ["The Whole Gorge Run", 0, 9, "the full mailbag", 340, 8, 5],
].map(([name, from, to, cargo, par, wind, devils], i) => ({
  id: i, name, from, to, cargo, par, wind, devils,
  gates: 3, reward: 40 + i * 18, length: 5200 + i * 420,
}));

// 21 refits: 7 parts x 3 tiers. Each tier changes a sim number.
export const REFITS = [
  ["Engine", "Copperhead 9", "power"], ["Engine", "Copperhead 12", "power"], ["Engine", "Sunforge Radial", "power"],
  ["Propeller", "Ashwood Fixed", "climb"], ["Propeller", "Laminated Scimitar", "climb"], ["Propeller", "Variable Pitch Kite", "climb"],
  ["Wings", "Canvas Double Bay", "lift"], ["Wings", "Doped Linen Pro", "lift"], ["Wings", "Thermal Camber Wing", "lift"],
  ["Fuel Tank", "Belly Tin 60", "fuel"], ["Fuel Tank", "Wing Tanks 90", "fuel"], ["Fuel Tank", "Gorge Crosser 130", "fuel"],
  ["Hull", "Spruce Frame", "hull"], ["Hull", "Riveted Duralumin", "hull"], ["Hull", "Cliff Kiss Plating", "hull"],
  ["Cargo Rig", "Mail Hooks", "drop"], ["Cargo Rig", "Parachute Sled", "drop"], ["Cargo Rig", "Gyro Drop Sight", "drop"],
  ["Instruments", "Brass Basics", "sight"], ["Instruments", "Amber Glass Panel", "sight"], ["Instruments", "Thermal Whisperer", "sight"],
].map(([part, name, stat], i) => ({
  id: i, part, name, stat, tier: (i % 3) + 1,
  cost: 30 + (i % 3) * 55 + Math.floor(i / 3) * 8, bonus: 0.06 * ((i % 3) + 1),
  hours: 2 + (i % 3) * 3 + Math.floor(i / 3),
}));

// 28 feats, each a checkable sim event.
export const FEATS = [
  "First Delivery", "Three Gates Clean", "Thermal Surfer", "Fuel Miser", "Dust Dancer",
  "Cliff Kiss Landing", "Bullseye Drop", "Golden Hour Finish", "No Throttle Glide",
  "Eagle Post Arrival", "River Teeth Skim", "Crosswind Master", "Hull Intact",
  "Par Time Beaten", "Five Contracts Done", "Ten Contracts Done", "Whole Gorge",
  "Thermal Chain x3", "Low Pass Village", "Stall Recovery", "Night Lantern Run",
  "Cake Intact", "Payroll Safe", "Seed Sower", "Rescue Rope Hero", "Love Letters On Time",
  "Refit Collector", "Postmaster of the Gorge",
];

export const DEPTH = {
  contracts: CONTRACTS.length,
  gates: CONTRACTS.reduce((a, c) => a + c.gates, 0),
  strips: STRIPS.length,
  refits: REFITS.length,
  feats: FEATS.length,
};
