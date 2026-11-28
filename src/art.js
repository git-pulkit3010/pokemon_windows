"use strict";

const canvas = document.querySelector("#screen");
const ctx = canvas.getContext("2d", { alpha: false });
ctx.imageSmoothingEnabled = false;
const SW = canvas.width, SH = canvas.height;
const PALETTE = {
  ink: "#172632", panel: "#1c3039", panel2: "#28434a", border: "#48605e",
  white: "#fff1cf", muted: "#b0c3ad", gold: "#f4ce81", mint: "#a8dcac", danger: "#ff947e",
};
const FONT = {
  A:"0E11111F111111", B:"1E11111E11111E", C:"0E11101010110E", D:"1E11111111111E",
  E:"1F10101E10101F", F:"1F10101E101010", G:"0E11101711110F", H:"1111111F111111",
  I:"0E04040404040E", J:"0702020212120C", K:"11121418141211", L:"1010101010101F",
  M:"111B1515111111", N:"11191915131311", O:"0E11111111110E", P:"1E11111E101010",
  Q:"0E11111115120D", R:"1E11111E141211", S:"0F10100E01011E", T:"1F040404040404",
  U:"1111111111110E", V:"11111111110A04", W:"11111115151B11", X:"11110A040A1111",
  Y:"11110A04040404", Z:"1F01020408101F",
  "0":"0E11131519110E","1":"040C040404040E","2":"0E11010204081F","3":"1E01010601111E",
  "4":"02060A121F0202","5":"1F10101E01111E","6":"0E10101E11110E","7":"1F010204080808",
  "8":"0E11110E11110E","9":"0E11110F01010E","!":"04040404040004","?":"0E110102040004",
  ".":"00000000000C0C",",":"00000000000C08","'":"06040200000000",":":"000C0C000C0C00",
  "/":"01010204081010","-":"0000001F000000","+":"0004041F040400","&":"0C12140C15120D",
  "%":"19190204081313","(":"02040808080402",")":"08040202020408",">":"10080402040810",
  "<":"01020408040201","*":"00150E1F0E1500","#":"0A0A1F0A1F0A0A","=":"00001F001F0000",
};
const GLYPHS = Object.fromEntries(Object.entries(FONT).map(([key, bits]) =>
  [key, bits.match(/../g).map(value => parseInt(value, 16))]));
const spriteSheet = new Image();
spriteSheet.src = document.querySelector("#sprite-sheet").content;
const speciesList = Object.keys(SPECIES);

function fill(x, y, w, h, color, g = ctx) {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), w, h);
}

function polygon(points, color, g = ctx) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]);
  g.closePath();
  g.fill();
}

function oval(x, y, w, h, color, g = ctx) {
  // One flat run per row keeps diagonals sharp at native resolution.
  const ry = h / 2, rx = w / 2;
  for (let j = 0; j < h; j++) {
    const run = Math.round(rx * Math.sqrt(1 - ((j + 0.5 - ry) / ry) ** 2));
    fill(Math.round(x + rx - run), Math.round(y + j), run * 2, 1, color, g);
  }
}

function pixelText(message, x, y, color = PALETTE.white, size = 1, align = "left") {
  const text = String(message).toUpperCase();
  if (align === "center") x -= (text.length * 6 - 1) * size / 2;
  if (align === "right") x -= (text.length * 6 - 1) * size;
  ctx.fillStyle = color;
  x = Math.round(x);
  y = Math.round(y);
  for (let i = 0; i < text.length; i++) {
    const glyph = GLYPHS[text[i]];
    if (!glyph) continue;
    for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
      if (glyph[row] & (16 >> col)) ctx.fillRect(x + (i * 6 + col) * size, y + row * size, size, size);
    }
  }
}

function wrapped(message, x, y, columns, color = PALETTE.white, lineHeight = 11) {
  let line = "";
  for (const word of message.split(" ")) {
    if (line.length + word.length + 1 > columns && line) {
      pixelText(line, x, y, color);
      y += lineHeight;
      line = word;
    } else line += (line ? " " : "") + word;
  }
  pixelText(line, x, y, color);
  return y + lineHeight;
}

function panel(x, y, w, h, background = PALETTE.panel, edge = PALETTE.border) {
  fill(x + 2, y, w - 4, h, edge);
  fill(x, y + 2, w, h - 4, edge);
  fill(x + 2, y + 1, w - 4, h - 2, background);
  fill(x + 1, y + 2, w - 2, h - 4, background);
  fill(x + 3, y + 2, w - 6, 1, "#ffffff10");
}

function diamond(x, y, radius, color) {
  for (let i = -radius; i <= radius; i++) fill(x - radius + Math.abs(i), y + i, 2 * (radius - Math.abs(i)) + 1, 1, color);
}

function frame(x, y, w, h, color = PALETTE.gold) {
  for (const [a, b, dx, dy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) {
    fill(a + Math.min(dx * 5, 0), b, 6, 1, color);
    fill(a, b + Math.min(dy * 5, 0), 1, 6, color);
  }
}

function creature(id, x, y, scale = 1, flip = false, dim = false) {
  if (!spriteSheet.complete || !spriteSheet.naturalWidth) return;
  const index = speciesList.indexOf(id);
  ctx.save();
  ctx.translate(Math.round(x) + (flip ? 48 * scale : 0), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  if (dim) ctx.filter = "grayscale(1) brightness(0.38)";
  ctx.drawImage(spriteSheet, index % 7 * 48, Math.floor(index / 7) * 48, 48, 48, 0, 0, 48 * scale, 48 * scale);
  ctx.restore();
}

const LAND = {
  meadow: { ground: "#88aa6a", ground2: "#8dab6f", light: "#a2bd78", dark: "#6f945f", path: "#d1b282", pathEdge: "#ad936d", tall: "#67905c", stem: "#416c51", tip: "#9bbc69", water: "#417f81", ripple: "#77b4aa", rock: "#89987e", bloom: "#f5d49a" },
  fen: { ground: "#678e79", ground2: "#6d947e", light: "#8aaa8e", dark: "#5c8374", path: "#a9ad88", pathEdge: "#85967b", tall: "#4d7d6b", stem: "#315b56", tip: "#8fba93", water: "#396e79", ripple: "#79b6b8", rock: "#779689", bloom: "#cfb0d0" },
  cinder: { ground: "#aa7c70", ground2: "#ad8071", light: "#c3967e", dark: "#906c66", path: "#d4a482", pathEdge: "#b48d75", tall: "#91675d", stem: "#614d5a", tip: "#d39e72", water: "#aa624e", ripple: "#e89566", rock: "#847480", bloom: "#f7b581" },
  dawn: { ground: "#9c9a83", ground2: "#a5a08a", light: "#b7b197", dark: "#868876", path: "#c6b493", pathEdge: "#ad9c82", tall: "#84967f", stem: "#667d6d", tip: "#b8c39d", water: "#4e7e82", ripple: "#88ada7", rock: "#85878a", bloom: "#f6d8a3" },
};
const worldLayer = document.createElement("canvas");
worldLayer.width = WIDTH * TILE;
worldLayer.height = HEIGHT * TILE;
const worldCtx = worldLayer.getContext("2d", { alpha: false });
const scenery = [];

function terrain(x, y, kind, g) {
  const ox = x * TILE, oy = y * TILE;
  const colors = LAND[habitatAt(x, y)];
  const h = tileHash(x, y);
  const p = (a, b, w, z, c) => fill(ox + a, oy + b, w, z, c, g);
  fill(ox, oy, TILE, TILE, h % 8 === 0 ? colors.ground2 : colors.ground, g);
  for (let i = 0; i < 5; i++) {
    const n = tileHash(x, y, i + 10);
    p(n % 15, (n >>> 7) % 16, i % 3 + 1, 1, i % 2 ? colors.light : colors.dark);
  }
  if (kind === "path" || kind === "stone") {
    p(0, 0, 16, 16, kind === "stone" ? "#b8b2a0" : colors.path);
    const close = (a, b) => ["path", "stone", "bridge"].includes(WORLD[b]?.[a]);
    if (!close(x, y - 1)) { p(0, 0, 16, 2, colors.pathEdge); p(h % 12, 2, 4, 1, colors.pathEdge); }
    if (!close(x, y + 1)) { p(0, 15, 16, 1, colors.pathEdge); p((h >>> 4) % 12, 14, 4, 1, colors.pathEdge); }
    if (!close(x - 1, y)) p(0, 0, 1, 16, colors.pathEdge);
    if (!close(x + 1, y)) p(15, 0, 1, 16, colors.pathEdge);
    if (kind === "stone") {
      p(0, 7, 16, 1, "#999286"); p(0, 15, 16, 1, "#a29b8d"); p(8, 0, 1, 7, "#a29b8d"); p(4, 8, 1, 7, "#a29b8d");
    } else {
      p((h >>> 9) % 12 + 1, 4, 2, 1, colors.pathEdge); p(h % 13 + 1, 10, 3, 1, colors.pathEdge);
    }
  }
  if (kind === "water" || kind === "bridge") {
    p(0, 0, 16, 16, colors.water);
    p(2 + h % 7, 4, 5, 1, colors.ripple);
    p(1 + (h >>> 8) % 8, 12, 4, 1, "#ffffff28");
    if (WORLD[y - 1]?.[x] !== "water" && WORLD[y - 1]?.[x] !== "bridge") p(0, 0, 16, 1, colors.ripple);
    if (WORLD[y + 1]?.[x] !== "water" && WORLD[y + 1]?.[x] !== "bridge") p(0, 15, 16, 1, colors.dark);
    if (WORLD[y]?.[x - 1] !== "water") p(0, 0, 1, 16, colors.ripple);
    if (WORLD[y]?.[x + 1] !== "water") p(15, 0, 1, 16, colors.dark);
    if (kind === "bridge") for (let j = 0; j < 16; j += 4) {
      p(1, j, 14, 3, j % 8 ? "#ac6861" : "#c9896f"); p(1, j + 3, 14, 1, "#644c55");
      p(2, j, 1, 4, "#ead0a1"); p(13, j, 1, 4, "#895e55");
    }
  }
  if (kind === "tall") {
    p(0, 0, 16, 16, colors.tall);
    for (let j = 0; j < 4; j++) {
      const offset = tileHash(x, y, j + 9);
      const a = 1 + offset % 12, b = 5 + j * 2 + (offset >>> 10) % 4;
      p(a, b - 4, 1, 5, colors.stem); p(a - 1, b - 3, 1, 2, colors.stem); p(a + 1, b - 2, 1, 2, colors.stem);
      p(a, b - 5, 1, 3, colors.tip); p(a + 1, b - 4, 1, 2, colors.tip);
    }
    p(3, 14, 3, 1, colors.dark); p(11, 2, 2, 1, colors.tip);
  }
  if (kind === "flower") {
    const a = 3 + h % 6, b = 4 + (h >>> 10) % 6;
    p(a, b + 2, 1, 3, colors.stem); p(a + 1, b + 3, 2, 1, colors.stem);
    p(a - 1, b + 1, 3, 1, colors.bloom); p(a, b, 1, 3, colors.bloom);
    p(a + 4, b + 5, 2, 1, "#ffffff60");
  }
  if (kind === "tree" || kind === "rock") scenery.push({ x: ox, y: oy, kind, habitat: habitatAt(x, y), h });
}

function drawTree(x, y, habitat, h, g = ctx) {
  const colors = habitat === "fen" ? ["#284e54", "#49776e", "#629689", "#8db7a0"] : ["#355849", "#4d7453", "#75975e", "#94ad6f"];
  oval(x - 3, y + 9, 23, 8, "#172c3548", g);
  fill(x + 7, y + 5, 4, 10, "#6d5c52", g);
  fill(x + 7, y + 6, 1, 8, "#aa8662", g);
  const crown = [[x + 7,y - 14],[x + 12,y - 13],[x + 14,y - 9],[x + 17,y - 7],[x + 20,y + 2],[x + 17,y + 8],[x + 11,y + 10],[x + 5,y + 8],[x,y + 9],[x - 4,y + 4],[x - 3,y - 3],[x + 1,y - 9]];
  polygon(crown, colors[0], g);
  oval(x - 2, y - 11, 20, 18, colors[1], g);
  oval(x + 1, y - 11, 13, 11, colors[2], g);
  oval(x + 6, y - 6, 10, 9, colors[2], g);
  fill(x + 5, y - 9, 5, 1, colors[3], g);
  fill(x + 3, y - 7, 3, 1, colors[3], g);
  fill(x + 10, y - 3, 4, 1, colors[3], g);
  if (h % 4 === 0) {
    fill(x + 3, y, 2, 2, "#deb37e", g);
    fill(x + 12, y + 2, 2, 2, "#e5be82", g);
  }
}

function drawRock(x, y, habitat, g = ctx) {
  const c = LAND[habitat];
  oval(x - 2, y + 8, 20, 7, "#33283a55", g);
  polygon([[x-1,y+11],[x+1,y+3],[x+7,y-4],[x+14,y-2],[x+18,y+5],[x+17,y+12],[x+11,y+15],[x+3,y+14]], "#655d6a", g);
  polygon([[x+1,y+7],[x+7,y-3],[x+14,y],[x+16,y+6],[x+11,y+10],[x+4,y+10]], c.rock, g);
  polygon([[x+3,y+5],[x+8,y-2],[x+13,y],[x+10,y+5]], c.light, g);
  fill(x + 11, y + 7, 3, 1, "#564e5a", g);
  if (habitat === "cinder") fill(x + 3, y + 9, 4, 1, "#c99481", g);
}

function lodge(x, y, width, height, theme, g = ctx) {
  const roof = theme === "medic" ? "#487d78" : theme === "dawn" ? "#817084" : "#935a60";
  const roofLight = theme === "medic" ? "#78a590" : theme === "dawn" ? "#b697a3" : "#bc7c74";
  const wall = theme === "dawn" ? "#cab49e" : "#e0bc8a";
  oval(x - 4, y + height - 8, width + 8, 15, "#29313a50", g);
  fill(x + 1, y + 9, width - 2, height - 8, "#6d5953", g);
  fill(x + 3, y + 10, width - 6, height - 12, wall, g);
  for (let j = 31; j < height - 3; j += 5) fill(x + 4, y + j, width - 8, 1, "#a38a77", g);
  const roofHeight = Math.min(27, Math.round(height * 0.5));
  polygon([[x - 3,y + roofHeight],[x + 7,y + 2],[x + width - 8,y + 2],[x + width + 3,y + roofHeight]], "#483d50", g);
  polygon([[x,y + roofHeight - 2],[x + 8,y + 4],[x + width - 9,y + 4],[x + width,y + roofHeight - 2]], roof, g);
  for (let j = 7; j < roofHeight - 1; j += 4) {
    const inset = Math.max(0, Math.floor(8 - j * 0.28));
    fill(x + inset, y + j, width - 2 * inset, 1, roofLight, g);
    for (let i = 11 + j % 7; i < width - 4; i += 12) fill(x + i, y + j, 1, 3, "#29283746", g);
  }
  fill(x + 7, y + 2, width - 15, 2, roofLight, g);
  fill(x - 3, y + roofHeight, width + 6, 3, "#564650", g);
  const door = x + Math.round(width / 2) - 5;
  fill(door - 2, y + height - 19, 14, 20, "#917264", g);
  fill(door, y + height - 17, 10, 18, "#4f4854", g);
  fill(door + 2, y + height - 15, 6, 6, "#b6d2a6", g);
  fill(door + 7, y + height - 6, 2, 1, "#dcb883", g);
  for (const a of [x + 9, x + width - 20]) {
    fill(a, y + height - 18, 11, 10, "#725f5e", g);
    fill(a + 1, y + height - 17, 9, 7, "#f3d799", g);
    fill(a + 5, y + height - 17, 1, 7, "#b59a77", g);
    fill(a, y + height - 7, 12, 2, "#967363", g);
  }
  if (theme === "medic") {
    fill(x + width / 2 - 5, y + 13, 10, 3, "#ecdfa6", g);
    fill(x + width / 2 - 2, y + 10, 4, 9, "#ecdfa6", g);
  }
  if (theme === "dawn") {
    oval(x + width / 2 - 20, y - 16, 40, 28, "#565166", g);
    oval(x + width / 2 - 17, y - 14, 34, 22, "#88849b", g);
    oval(x + width / 2 - 15, y - 12, 27, 15, "#b0a4ad", g);
    fill(x + width / 2 - 18, y + 2, 36, 3, "#5d5366", g);
    fill(x + width / 2 + 2, y - 15, 3, 15, "#ded2b7", g);
  }
}

function drawScenery(g = ctx) {
  lodge(5 * TILE + 2, 22 * TILE - 4, 76, 66, "camp", g);
  lodge(14 * TILE + 1, 21 * TILE - 3, 78, 50, "medic", g);
  lodge(5 * TILE + 2, 29 * TILE, 60, 47, "camp", g);
  lodge(79 * TILE + 1, 17 * TILE + 2, 141, 78, "dawn", g);
  const fence = (x, y, length) => {
    fill(x, y + 4, length, 2, "#8b7560", g);
    fill(x, y + 9, length, 2, "#b69974", g);
    for (let i = 0; i <= length; i += 9) {
      fill(x + i, y + 2, 3, 11, "#7e6c5a", g);
      fill(x + i, y + 2, 2, 9, "#d9bb86", g);
    }
  };
  fence(3 * TILE, 26 * TILE - 3, 87);
  fence(9 * TILE, 31 * TILE + 5, 72);
  fence(15 * TILE + 7, 30 * TILE + 1, 50);
  fence(77 * TILE, 25 * TILE, 35);
  fence(86 * TILE + 11, 25 * TILE, 43);
  // A few camp details give the starting clearing recognizable landmarks.
  for (const [a, b] of [[10, 23], [10, 24], [11, 23], [17, 30], [18, 30], [77, 26], [88, 26]]) {
    const x = a * TILE + 3, y = b * TILE + 2;
    fill(x, y + 8, 10, 3, "#635849", g);
    fill(x + 1, y + 3, 8, 7, "#ad8366", g);
    fill(x + 2, y + 4, 6, 1, "#e2b883", g);
    fill(x, y + 2, 10, 2, "#796f59", g);
    fill(x + 2, y - 1, 2, 3, "#547955", g);
    fill(x + 5, y - 3, 3, 5, "#83a975", g);
    fill(x + 6, y - 4, 2, 2, "#f4c789", g);
  }
  for (const s of SIGNS) {
    const x = s.x * TILE + 5, y = s.y * TILE + 3;
    fill(x + 4, y, 3, 12, "#665145", g);
    fill(x, y, 12, 7, "#785d51", g);
    fill(x, y, 11, 2, "#d3b07f", g);
    fill(x + 2, y + 3, 7, 1, "#bfa47b", g);
  }
}

for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) terrain(x, y, WORLD[y][x], worldCtx);
drawScenery(worldCtx);

const PEOPLE = {
  player: ["#a13f57", "#e98480", "#f6be90", "#486077", "#e1bb79"],
  rook: ["#5c5f76", "#998da3", "#d6a47d", "#6d8079", "#d1bc85"],
  medic: ["#437772", "#8cd0b4", "#edbc90", "#d8cc9e", "#f2dfa3"],
  scout: ["#734b5c", "#c68a73", "#b78470", "#5e8982", "#eed393"],
  warden: ["#53456a", "#a395b5", "#e1ae90", "#897b9b", "#f0c08d"],
};

function person(x, y, skin, facing, step = 0) {
  const [cap, light, face, coat, trim] = PEOPLE[skin];
  const a = Math.round(x), b = Math.round(y);
  const p = (r, s, w, h, c) => fill(a + r, b + s, w, h, c);
  oval(a + 1, b + 13, 14, 5, "#26363445");
  p(4, 11, 8, 5, "#30384b");
  p(4, 15 + step, 3, 2, "#273240"); p(9, 15 - step, 3, 2, "#273240");
  p(3, 9, 10, 6, "#293744"); p(4, 9, 8, 5, coat);
  p(facing === 1 ? 9 : 4, 10, 3, 4, trim);
  p(3, 2, 10, 9, "#49394a");
  p(4, 3, 8, 7, facing === 3 ? cap : face);
  p(4, 1, 8, 4, cap); p(5, 0, 6, 2, light);
  p(facing === 1 ? 2 : 4, 4, facing === 1 || facing === 2 ? 10 : 8, 1, light);
  if (facing !== 3) {
    if (facing !== 2) p(5, 6, 1, 2, "#433849");
    if (facing !== 1) p(10, 6, 1, 2, "#433849");
  }
}

function cacheArt(x, y, opened) {
  oval(x + 1, y + 10, 13, 5, "#29363866");
  fill(x + 2, y + 5, 12, 8, "#513d49");
  fill(x + 3, y + 5, 10, 6, opened ? "#8c706b" : "#ba795d");
  fill(x + 3, y + (opened ? 3 : 5), 10, 2, opened ? "#a98e7e" : "#efc17e");
  fill(x + 7, y + 7, 2, 3, "#ecd39a");
}

function background(kind, time, title = false) {
  const themes = {
    meadow: ["#18323d", "#477a79", "#b0b192", "#6f8a78", "#466b65", "#315657", "#254851"],
    fen:    ["#203a56", "#54878b", "#b3c3b1", "#678599", "#3e667b", "#2a5364", "#234854"],
    cinder: ["#3b2944", "#9c6972", "#e2aa84", "#9e7180", "#794e63", "#594058", "#45374d"],
    dawn:   ["#21283f", "#766882", "#e6b292", "#a488a2", "#6a627c", "#4a4965", "#3a415a"],
    title:  ["#142734", "#426b70", "#afab8e", "#648175", "#3d625e", "#294b4f", "#203b42"],
  };
  const [sky, horizon, glow, distant, middle, front, ground] = themes[title ? "title" : kind];
  const height = title ? SH : 208;
  const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.8);
  gradient.addColorStop(0, sky);
  gradient.addColorStop(0.70, horizon);
  gradient.addColorStop(1, glow);
  fill(0, 0, SW, height, gradient);
  const moonX = title ? 355 : 365, moonY = title ? 114 : 72, moonR = title ? 78 : 38;
  oval(moonX - moonR - 8, moonY - moonR - 8, (moonR + 8) * 2, (moonR + 8) * 2, "#f8d29a21");
  oval(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2, title ? "#f3cb96" : "#eac39b");
  if (title) {
    for (let k = 1; k < 13; k++) {
      const n = tileHash(k, 6, 2);
      const y = moonY + 5 + n % 64, inset = Math.floor(Math.sqrt(moonR ** 2 - (y - moonY) ** 2));
      fill(moonX - inset + 3, y, Math.min(inset * 2 - 6, 60 + ((n >>> 8) % 140)), 2, "#d8a67f65");
    }
  }
  for (let i = 0; i < (title ? 40 : 19); i++) {
    const n = tileHash(i, 10, 3);
    const x = n % SW, y = 13 + (n >>> 9) % (title ? 160 : 91);
    if ((x - moonX) ** 2 + (y - moonY) ** 2 < (moonR + 4) ** 2) continue;
    fill(x, y, i % 11 === 0 ? 2 : 1, 1, (Math.floor(time * 2) + i) % 7 ? "#d7e5bf88" : "#ffebc1");
  }
  const ridge = (vertices, y, color) => {
    polygon([[0, height], ...vertices.map(([x, d]) => [x, y + d]), [SW, height]], color);
  };
  const offset = title ? 61 : 0;
  ridge([[0, 60],[42,39],[65,49],[114,14],[140,42],[172,9],[218,56],[252,28],[267,49],[304,31],[337,53],[382,24],[403,32],[447,9],[480,52]], 94 + offset, distant);
  ridge([[0,29],[41,19],[84,52],[117,44],[161,64],[209,31],[229,48],[273,22],[298,32],[337,56],[371,39],[393,42],[429,23],[480,59]], 99 + offset, middle);
  ridge([[0,18],[53,12],[85,29],[131,31],[155,46],[217,47],[253,37],[287,54],[333,41],[377,43],[416,31],[452,26],[480,34]], 125 + offset, front);
  ridge([[0,36],[63,26],[112,32],[183,35],[238,40],[294,37],[367,44],[422,36],[480,31]], 151 + offset, ground);
  for (let i = 0; i < 70; i++) {
    const h = tileHash(i, 11, 8);
    const x = h % 478, y = 170 + offset + ((h >>> 9) % (title ? 69 : 35));
    fill(x, y, 1 + (h >>> 21) % 5, 1, i % 3 ? "#c7d09922" : "#8ba98461");
  }
  if (title) {
    const shade = ctx.createLinearGradient(0, 0, 320, 0);
    shade.addColorStop(0, "#142934f7"); shade.addColorStop(0.56, "#142934ed"); shade.addColorStop(1, "#14293400");
    fill(0, 0, SW, SH, shade);
  }
}

function battlePlatform(x, y, w, habitat, time) {
  const colors = LAND[habitat];
  oval(x + 1, y + 5, w - 2, 25, "#172a365c");
  oval(x, y, w, 25, colors.dark);
  oval(x + 3, y - 2, w - 6, 22, colors.ground);
  oval(x + 10, y - 3, w - 20, 14, colors.ground2);
  for (let i = 0; i < 17; i++) {
    const n = tileHash(i, 16);
    const a = 12 + n % (w - 24);
    const b = 3 + (n >>> 11) % 11;
    fill(x + a, y + b, 1 + i % 3, 1, i % 2 ? colors.light : colors.dark);
    if (i % 6 === 0 && Math.floor(time * 4) % 4 === i % 3) fill(x + a, y + b - 1, 1, 2, colors.tip);
  }
}
