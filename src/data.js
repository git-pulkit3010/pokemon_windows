"use strict";

const ELEMENTS = {
  Volt:  { color: "#f4cb72", mark: "V", strong: ["Tide", "Gale"], weak: ["Grove", "Stone"] },
  Ember: { color: "#ff9276", mark: "E", strong: ["Grove", "Gale"], weak: ["Tide", "Stone"] },
  Tide:  { color: "#7cd5df", mark: "T", strong: ["Ember", "Stone"], weak: ["Grove", "Volt"] },
  Grove: { color: "#b2de8a", mark: "G", strong: ["Tide", "Stone"], weak: ["Ember", "Gale"] },
  Gale:  { color: "#d7b9f0", mark: "A", strong: ["Grove"], weak: ["Volt", "Ember"] },
  Stone: { color: "#e3b697", mark: "S", strong: ["Volt", "Ember"], weak: ["Tide", "Grove"] },
  Dawn:  { color: "#f9d398", mark: "D", strong: [], weak: [] },
};

const SPECIES = {
  thundrel: { name: "Thundrel", type: "Volt", hp: 28, attack: 5, move: "Static Arc", place: "Camp / Hearthmeadow", description: "A dusk-colored stoat that stores static in its ribbon tail." },
  cindrake: { name: "Cindrake", type: "Ember", hp: 30, attack: 5, move: "Kiln Breath", place: "Camp / Cinderstep", description: "A kiln gecko whose ceramic scales glow just before it sneezes." },
  lilyfin:  { name: "Lilyfin", type: "Tide", hp: 31, attack: 4, move: "Ripple Jet", place: "Camp / Glimmerfen", description: "A river newt that shelters hatchlings beneath its floating frills." },
  thornlet: { name: "Thornlet", type: "Grove", hp: 21, attack: 3, move: "Bramble Jab", place: "Hearthmeadow", description: "Its leaf hood curls into a ball when it hears footsteps." },
  puffowl:  { name: "Puffowl", type: "Gale", hp: 21, attack: 4, move: "Downburst", place: "Hearthmeadow", description: "Its down makes a faint flute sound when it glides." },
  fernhart: { name: "Fernhart", type: "Grove", hp: 25, attack: 4, move: "Fern Lash", place: "Hearthmeadow", description: "A swift forest grazer with new leaves growing from its antlers." },
  shaleback:{ name: "Shaleback", type: "Stone", hp: 29, attack: 4, move: "Shale Ram", place: "Hearthmeadow", description: "Look for little quartz ridges moving through the long grass." },
  rillisk:  { name: "Rillisk", type: "Tide", hp: 24, attack: 4, move: "Rill Snap", place: "Glimmerfen", description: "This reed skink skips across still water on its hind feet." },
  tidelume: { name: "Tidelume", type: "Tide", hp: 27, attack: 5, move: "Lantern Wave", place: "Glimmerfen", description: "Its lantern lights up the mud wherever it slips ashore." },
  stormantis:{ name: "Stormantis", type: "Volt", hp: 25, attack: 6, move: "Storm Shear", place: "Glimmerfen", description: "It folds its bright forelimbs together during thunderstorms." },
  ashveil:  { name: "Ashveil", type: "Gale", hp: 23, attack: 5, move: "Ash Draft", place: "Cinderstep", description: "A soot moth with wing markings that resemble floating embers." },
  magmole:  { name: "Magmole", type: "Ember", hp: 28, attack: 5, move: "Magma Claw", place: "Cinderstep", description: "Its heat softens stone so it can dig without making a sound." },
  pumice:   { name: "Pumice Pup", type: "Stone", hp: 30, attack: 5, move: "Pumice Roll", place: "Cinderstep", description: "A curious stone cub that naps on surprisingly warm ledges." },
  lumivane: { name: "Lumivane", type: "Dawn", hp: 55, attack: 7, move: "Dawn Flare", place: "Dawn Observatory", description: "The Observatory's keeper remembers every light that once shone here." },
};
const STARTERS = ["thundrel", "cindrake", "lilyfin"];
const HABITATS = {
  meadow: { name: "Hearthmeadow", color: "#d3e7a3", encounters: ["thornlet", "puffowl", "fernhart", "shaleback"], rare: "thundrel", level: 2 },
  fen: { name: "Glimmerfen", color: "#90dfd7", encounters: ["rillisk", "tidelume", "stormantis"], rare: "lilyfin", level: 4 },
  cinder: { name: "Cinderstep", color: "#f2af8e", encounters: ["ashveil", "magmole", "pumice"], rare: "cindrake", level: 4 },
  dawn: { name: "Dawn Observatory", color: "#ead3a9", encounters: [], level: 0 },
};
const GOAL = 5;
const WIDTH = 94, HEIGHT = 55, TILE = 16;
const SPAWN = { x: 13, y: 27 };
const DIRECTIONS = [[0, 1], [-1, 0], [1, 0], [0, -1]];
const NPCS = [
  { id: "rook", x: 12, y: 25, name: "Rook", art: "rook" },
  { id: "medic", x: 16, y: 25, name: "Mira", art: "medic" },
  { id: "shop", x: 19, y: 25, name: "Kit", art: "scout" },
  { id: "fen", x: 46, y: 11, name: "Vale", art: "scout" },
  { id: "cinder", x: 47, y: 44, name: "Em", art: "medic" },
  { id: "warden", x: 83, y: 25, name: "Observatory Keeper", art: "warden" },
];
const SIGNS = [
  { x: 24, y: 26, name: "Hearthmeadow", message: "Wild companions hide in tall grass. Walk into a patch to find one." },
  { x: 42, y: 26, name: "Field Junction", message: "North to Glimmerfen. South to Cinderstep. East to the Dawn Observatory." },
  { x: 75, y: 26, name: "Dawn Observatory", message: "The keeper asks for five different companions in your Field Guide." },
];
const CACHES = [
  { x: 29, y: 19, name: "Meadow cache", seals: 3, tonic: 1 },
  { x: 66, y: 12, name: "Fen cache", seals: 4, tonic: 2 },
  { x: 65, y: 46, name: "Cinder cache", seals: 4, tonic: 2 },
  { x: 79, y: 23, name: "Observatory cache", seals: 2, tonic: 2 },
];

function tileHash(x, y, salt = 0) {
  let n = Math.imul(x + 7, 374761393) ^ Math.imul(y + 11, 668265263) ^ Math.imul(salt + 1, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

function habitatAt(x, y) {
  if (x >= 75) return "dawn";
  if (x >= 36 && y <= 23) return "fen";
  if (x >= 36 && y >= 32) return "cinder";
  return "meadow";
}

function regionAt(x, y) {
  if (x < 22 && y >= 20 && y <= 33) return "Survey Camp";
  if (x >= 34 && x < 52 && y >= 24 && y <= 31) return "Field Junction";
  return HABITATS[habitatAt(x, y)].name;
}

function makeWorld() {
  const world = Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (_, x) => {
      const boundary = x <= 1 || y <= 1 || x >= WIDTH - 2 || y >= HEIGHT - 2;
      const camp = x < 22 && y >= 20 && y <= 33;
      const habitat = habitatAt(x, y);
      const noise = tileHash(x, y, 1) % 100;
      const cluster = Math.sin(x * 0.33 + y * 0.19) + Math.cos(y * 0.51 - x * 0.18);
      if (boundary) return habitat === "cinder" || habitat === "dawn" ? "rock" : "tree";
      if (camp || habitat === "dawn") return noise < 10 ? "flower" : "ground";
      if (cluster > 0.12 && noise > 10) return "tall";
      if (noise < 9 && cluster < -0.35) return habitat === "cinder" ? "rock" : "tree";
      return noise < 17 ? "flower" : "ground";
    })
  );
  const rect = (x1, y1, x2, y2, tile) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) world[y][x] = tile;
  };
  const pool = (cx, cy, rx, ry) => {
    for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1.08) world[y][x] = "water";
    }
  };
  pool(20, 16, 11, 4);
  pool(59, 9, 10, 5);
  pool(61, 19, 12, 4);
  pool(29, 46, 12, 5);
  pool(63, 47, 8, 4);
  rect(5, 22, 9, 25, "wall");
  rect(14, 21, 18, 23, "wall");
  rect(5, 29, 8, 31, "wall");
  rect(79, 17, 87, 21, "wall");
  rect(81, 22, 85, 23, "stone");
  rect(80, 24, 86, 28, "stone");
  rect(10, 26, 20, 28, "path");
  rect(8, 27, 90, 27, "path");
  rect(21, 22, 31, 25, "tall");
  rect(21, 29, 33, 34, "tall");
  rect(28, 19, 29, 25, "ground");
  rect(43, 8, 44, 46, "path");
  rect(43, 12, 69, 12, "path");
  rect(66, 12, 66, 21, "bridge");
  rect(55, 13, 64, 15, "tall");
  rect(46, 9, 50, 10, "tall");
  rect(45, 35, 52, 41, "tall");
  rect(43, 43, 71, 43, "path");
  rect(65, 43, 65, 48, "bridge");
  rect(25, 27, 25, 39, "path");
  rect(25, 39, 44, 39, "path");
  rect(21, 26, 21, 26, "flower");
  rect(81, 25, 85, 28, "stone");
  return world;
}
const WORLD = makeWorld();
const blocked = (x, y) => {
  const tile = WORLD[y]?.[x];
  return !tile || ["tree", "rock", "water", "wall"].includes(tile) ||
    NPCS.some(npc => npc.x === x && npc.y === y) || SIGNS.some(sign => sign.x === x && sign.y === y);
};
const hpFor = (id, level) => SPECIES[id].hp + level * 3;
const makeCreature = (id, level) => ({ id, level, hp: hpFor(id, level), xp: 0 });
const xpTarget = level => 12 + level * 5;
const effectiveness = (attack, target) =>
  ELEMENTS[attack].strong.includes(target) ? 1.5 : ELEMENTS[attack].weak.includes(target) ? 0.65 : 1;
