"use strict";

function menuButton(option, x, y, w, h, selected, index = null) {
  const { disabled, label, detail, color } = option;
  const shaded = disabled ? "#263740" : selected ? "#3c5854" : "#263e45";
  panel(x, y, w, h, shaded, selected && !disabled ? PALETTE.gold : "#465b5d");
  if (selected && !disabled) fill(x + 1, y + 4, 2, h - 8, PALETTE.gold);
  if (index !== null) pixelText(index + 1, x + 8, y + (detail ? 6 : Math.floor((h - 7) / 2)), disabled ? "#768784" : PALETTE.muted);
  const px = x + (index === null ? 10 : 19);
  pixelText(label, px, y + (detail ? 6 : Math.floor((h - 7) / 2)), disabled ? "#8c9b93" : (color || PALETTE.white));
  if (detail) pixelText(detail, px, y + 16, disabled ? "#778985" : PALETTE.muted);
  touch(x, y, w, h, () => activate(option));
}

function footer(text, key = null) {
  fill(0, 279, SW, 21, PALETTE.ink);
  fill(13, 279, SW - 26, 1, "#627671");
  pixelText(text, 14, 286, PALETTE.muted);
  if (key) pixelText(key, 465, 286, PALETTE.gold, 1, "right");
}

function header(title, subtitle, color = PALETTE.gold) {
  fill(0, 0, SW, SH, PALETTE.ink);
  fill(0, 0, SW, 43, "#223944");
  fill(0, 42, SW, 1, "#526a64");
  diamond(16, 19, 4, color);
  pixelText(title, 28, 12, PALETTE.white, 2);
  if (subtitle) pixelText(subtitle, 465, 19, color, 1, "right");
  pixelText("ESC BACK", 465, 31, PALETTE.muted, 1, "right");
  touch(407, 26, 62, 15, back);
}

function sealIcon(x, y, c = PALETTE.gold) {
  diamond(x + 5, y + 5, 5, "#273d44");
  diamond(x + 5, y + 5, 4, c);
  diamond(x + 5, y + 5, 2, "#273d44");
  fill(x + 5, y + 5, 1, 1, PALETTE.white);
}

function tonicIcon(x, y) {
  fill(x + 3, y, 5, 2, "#bad0b6");
  fill(x + 4, y + 2, 3, 3, "#b8d0c0");
  fill(x + 2, y + 5, 7, 6, "#e09b98");
  fill(x + 3, y + 6, 1, 4, "#fae4c6");
}

function renderTitle() {
  background("meadow", clock, true);
  frame(11, 11, 458, 278, "#d4bd8b7a");
  for (let i = 0; i < 10; i++) {
    const n = tileHash(i, 13, 8);
    const x = 264 + n % 182, y = 98 + (n >>> 11) % 144;
    const shimmer = (i + Math.floor(clock * 2)) % 8;
    if (shimmer < 3) diamond(x, y, shimmer ? 1 : 2, i % 2 ? "#f6d7a2" : "#a4d6ba");
  }
  oval(236, 208, 237, 39, "#142d378c");
  creature("cindrake", 234, 149 + Math.sin(clock * 1.6 + 1) * 2, 2);
  creature("thundrel", 286, 94 + Math.sin(clock * 1.6 + 3) * 2, 3);
  creature("lilyfin", 372, 158 + Math.sin(clock * 1.55) * 2, 2);
  diamond(34, 45, 7, PALETTE.gold);
  diamond(34, 45, 4, "#213841");
  diamond(34, 45, 2, PALETTE.gold);
  pixelText("A CREATURE-CATCHING RPG", 48, 42, PALETTE.mint);
  ctx.textBaseline = "top";
  ctx.font = "bold 48px Georgia, serif";
  ctx.fillStyle = "#122934";
  ctx.fillText("LUMEN", 28, 58);
  ctx.fillText("WILD", 28, 105);
  ctx.fillStyle = "#fff0cf";
  ctx.fillText("LUMEN", 26, 55);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("WILD", 26, 102);
  fill(29, 152, 115, 1, "#a59875");
  pixelText("EXPLORE THE VALLEY", 29, 162, PALETTE.white);
  pixelText("CATCH WILD COMPANIONS", 29, 175, PALETTE.muted);
  titleOptions().forEach((option, index) => menuButton(option, 28, 199 + index * 30, 180, 25, choice === index));
  pixelText("ENTER SELECT", 29, 269, PALETTE.muted);
  pixelText("F11 FULL SCREEN", 454, 269, PALETTE.muted, 1, "right");
}

function typeTag(type, x, y, width = 50) {
  const color = ELEMENTS[type].color;
  panel(x, y, width, 15, "#263940", color);
  diamond(x + 8, y + 7, 2, color);
  pixelText(type, x + 14, y + 4, color);
}

function renderStarter() {
  background("meadow", clock, true);
  fill(0, 0, SW, SH, "#14243094");
  diamond(22, 23, 5, PALETTE.gold);
  pixelText("CHOOSE A COMPANION", 36, 15, PALETTE.white, 2);
  pixelText("TAKE ONE WITH YOU INTO THE VALLEY", 36, 35, PALETTE.muted);
  for (let i = 0; i < STARTERS.length; i++) {
    const id = STARTERS[i], entry = SPECIES[id];
    const x = 16 + i * 151, y = 60, w = 145, h = 163, selected = choice === i;
    const accent = ELEMENTS[entry.type].color;
    panel(x, y, w, h, selected ? "#304a4d" : "#20353e", selected ? accent : "#526668");
    const glow = ctx.createRadialGradient(x + w / 2, y + 63, 3, x + w / 2, y + 63, 63);
    glow.addColorStop(0, accent + "50");
    glow.addColorStop(1, accent + "00");
    fill(x + 2, y + 2, w - 4, 115, glow);
    oval(x + 24, y + 89, 96, 20, "#162d385c");
    creature(id, x + 24, y + 9 + (selected ? Math.sin(clock * 3.1) * 2 : 0), 2);
    fill(x + 12, y + 113, w - 24, 1, "#718179");
    pixelText(entry.name, x + w / 2, y + 121, PALETTE.white, 2, "center");
    typeTag(entry.type, x + 47, y + 143, 59);
    if (selected) frame(x - 2, y - 2, w + 4, h + 4, accent);
    touch(x, y, w, h, () => {
      if (choice === i) begin(id);
      else replaceSelected(STARTERS, i);
    });
  }
  panel(16, 230, 448, 39, "#1d343d", "#647471");
  wrapped(SPECIES[STARTERS[choice]].description, 26, 238, 48, PALETTE.white);
  menuButton({ label: "Choose", run: () => begin(STARTERS[choice]) }, 364, 238, 88, 22, true);
  footer("ARROWS CHOOSE  /  ENTER CONFIRM", "ESC BACK");
  touch(405, 279, 75, 21, back);
}

function renderConfirm() {
  renderTitle();
  hotspots.length = 0;
  fill(0, 0, SW, SH, "#131f2bcc");
  panel(78, 90, 324, 116, PALETTE.panel, PALETTE.gold);
  pixelText("NEW EXPEDITION", 92, 104, PALETTE.gold, 2);
  wrapped("Choosing a starter will replace your current saved expedition.", 92, 129, 46);
  confirmOptions.forEach((option, i) => menuButton(option, 92 + i * 151, 169, 145, 25, i === choice));
}

function renderWorld(ui = true) {
  const progress = motion ? Math.min(1, (clock - motion.start) / motion.duration) : 1;
  const px = (motion ? motion.x + (game.x - motion.x) * progress : game.x) * TILE;
  const py = (motion ? motion.y + (game.y - motion.y) * progress : game.y) * TILE;
  const cx = Math.min(worldLayer.width - SW, Math.max(0, Math.round(px + 8 - SW / 2)));
  const cy = Math.min(worldLayer.height - SH, Math.max(0, Math.round(py + 8 - SH / 2)));
  ctx.drawImage(worldLayer, cx, cy, SW, SH, 0, 0, SW, SH);
  const minX = Math.max(1, Math.floor(cx / TILE)), minY = Math.max(1, Math.floor(cy / TILE));
  const maxX = Math.min(WIDTH - 2, Math.ceil((cx + SW) / TILE)), maxY = Math.min(HEIGHT - 2, Math.ceil((cy + SH) / TILE));
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const n = tileHash(x, y, 12);
    const phase = Math.floor(clock * 5 + n % 17);
    if (n % 7 === 0 && WORLD[y][x] === "water") {
      const color = LAND[habitatAt(x, y)].ripple;
      fill(x * TILE - cx + 3 + phase % 7, y * TILE - cy + 7, 2 + phase % 4, 1, color);
    }
    if (n % 17 === 0 && WORLD[y][x] === "tall" && phase % 11 < 2) {
      fill(x * TILE - cx + 2 + n % 9, y * TILE - cy + 3 + (n >>> 10) % 10, 1, 1, "#e4de9d");
    }
  }
  const sorted = [];
  for (const object of scenery) if (object.x > cx - 24 && object.x < cx + SW + 24 && object.y > cy - 24 && object.y < cy + SH + 28) {
    sorted.push({
      y: object.y,
      draw: () => object.kind === "tree" ? drawTree(object.x - cx, object.y - cy, object.habitat, object.h) : drawRock(object.x - cx, object.y - cy, object.habitat),
    });
  }
  for (const npc of NPCS) {
    const x = npc.x * TILE - cx, y = npc.y * TILE - cy;
    if (x > -18 && x < SW && y > -20 && y < SH) sorted.push({ y: npc.y * TILE, draw: () => person(x, y - 2, npc.art, 0) });
  }
  CACHES.forEach((cache, index) => {
    const x = cache.x * TILE - cx, y = cache.y * TILE - cy;
    if (x > -18 && x < SW && y > -20 && y < SH) {
      sorted.push({ y: cache.y * TILE, draw: () => cacheArt(x, y, game.caches.includes(index)) });
    }
  });
  sorted.push({ y: py, draw: () => person(px - cx, py - cy - 2, "player", game.facing, motion ? (game.steps % 2 ? 1 : -1) : 0) });
  sorted.sort((a, b) => a.y - b.y);
  sorted.forEach(object => object.draw());
  if (!ui) return;
  const region = regionAt(game.x, game.y);
  const regionW = Math.max(117, region.length * 6 + 29);
  panel(10, 10, regionW, 24, "#1d343dee", "#b5c593");
  diamond(22, 21, 3, HABITATS[habitatAt(game.x, game.y)].color);
  pixelText(region, 31, 18, PALETTE.white);
  panel(358, 10, 112, 24, "#1d343dee", "#849a7f");
  sealIcon(367, 16);
  pixelText(game.seals, 382, 18, PALETTE.white);
  fill(406, 15, 1, 13, "#657c70");
  tonicIcon(416, 15);
  pixelText(game.tonics, 431, 18, PALETTE.white);
  touch(358, 10, 112, 24, () => openTab("team"));
  const target = closeBy();
  if (target && !dialogue) {
    const tx = target.x * TILE - cx + 8, ty = target.y * TILE - cy - 15;
    const x = Math.max(3, Math.min(SW - 27, tx - 11));
    panel(x, ty, 21, 14, PALETTE.panel, PALETTE.gold);
    pixelText("E", x + 8, ty + 3, PALETTE.gold);
    touch(x - 8, ty - 5, 37, 29, interact);
  }
  if (dialogue) {
    renderDialogue();
    return;
  }
  panel(10, 263, 320, 27, "#1d343df0", "#849a7f");
  diamond(22, 275, 4, game.complete ? PALETTE.mint : PALETTE.gold);
  pixelText(fieldGoal(), 33, 273, PALETTE.white);
  if (!game.complete && fieldCount() < GOAL) pixelText(`${fieldCount()}/${GOAL}`, 320, 273, PALETTE.gold, 1, "right");
  const tabs = [["J", "Guide", "guide", 338, 65], ["M", "Map", "map", 406, 64]];
  for (const [key, label, tab, x, w] of tabs) {
    panel(x, 263, w, 27, PALETTE.panel, "#849a7f");
    pixelText(key, x + 8, 273, PALETTE.gold);
    pixelText(label, x + 20, 273, PALETTE.white);
    touch(x, 263, w, 27, () => openTab(tab));
  }
}

function renderDialogue() {
  panel(10, 224, 460, 66, "#203741", PALETTE.gold);
  pixelText(dialogue.name, 23, 235, PALETTE.gold);
  wrapped(dialogue.messages[dialogue.at], 23, 251, 73, PALETTE.white, 10);
  pixelText("ENTER", 448, 277, PALETTE.muted, 1, "right");
  if (Math.floor(clock * 3) % 2 === 0) diamond(457, 280, 3, PALETTE.gold);
  touch(10, 224, 460, 66, nextDialogue);
}

function health(entry, x, y, w) {
  const hp = hpFor(entry.id, entry.level);
  const ratio = Math.max(0, Math.min(1, entry.hp / hp));
  fill(x, y, w, 5, "#152935");
  if (!ratio) return;
  const width = Math.max(1, Math.round((w - 2) * ratio));
  fill(x + 1, y + 1, width, 3, ratio > 0.53 ? "#9fd099" : ratio > 0.25 ? "#edc36e" : "#e8897f");
  fill(x + 1, y + 1, width, 1, "#ffffff33");
}

function battleStatus(entry, x, y, player, status = null) {
  const species = SPECIES[entry.id];
  panel(x, y, 151, 51, "#233742", "#93a28c");
  pixelText(species.name, x + 8, y + 8, PALETTE.white);
  pixelText(`LV ${entry.level}`, x + 143, y + 8, PALETTE.white, 1, "right");
  diamond(x + 11, y + 22, 2, ELEMENTS[species.type].color);
  pixelText(species.type, x + 18, y + 19, ELEMENTS[species.type].color);
  health(entry, x + 8, y + 30, 135);
  pixelText(`${entry.hp}/${hpFor(entry.id, entry.level)} HP`, x + 8, y + 40, PALETTE.muted);
  if (player) pixelText("ALLY", x + 143, y + 40, PALETTE.muted, 1, "right");
  if (status) pixelText(status, x + 143, y + 40, PALETTE.gold, 1, "right");
}

function renderBattle() {
  const enemy = battle.enemy, entry = partyMember();
  background(battle.habitat, clock);
  fill(0, 207, SW, 93, PALETTE.ink);
  fill(0, 205, SW, 2, "#81958d");
  pixelText(battle.boss ? "DAWN TRIAL" : HABITATS[battle.habitat].name, 464, 15, PALETTE.white, 1, "right");
  battlePlatform(269, 103, 162, battle.habitat, clock);
  battlePlatform(32, 179, 175, battle.habitat, clock);
  const beat = clock - (battle.anim?.at ?? -2);
  const blink = beat < 0.35 && Math.floor(beat * 22) % 2;
  const caught = battle.result === "caught";
  const showEnemy = enemy.hp > 0 && !caught;
  if (showEnemy) creature(enemy.id, 302 + (blink ? 4 : 0), 31 + (Math.sin(clock * 2.7) > 0.2 ? 1 : 0), 2, true);
  if (entry.hp > 0) creature(entry.id, 70, 100 + (Math.sin(clock * 2.5) > 0 ? 1 : 0), 2);
  if (caught || battle.anim?.target === "seal" && beat < 0.42) {
    const pos = Math.min(1, beat / 0.32);
    const x = 152 + Math.round(pos * 190), y = 143 - Math.round(pos * 54 + 45 * Math.sin(pos * Math.PI));
    diamond(x, y + (caught ? 13 : 0), 10, "#2c404f");
    diamond(x, y + (caught ? 13 : 0), 8, PALETTE.gold);
    diamond(x, y + (caught ? 13 : 0), 4, "#588687");
  } else if (beat < 0.32 && battle.anim?.target === "enemy") {
    for (let i = 0; i < 9; i++) {
      const span = 12 + beat * 61;
      const angle = i / 9 * Math.PI * 2;
      diamond(351 + Math.cos(angle) * span, 74 + Math.sin(angle) * span, i % 2 ? 2 : 1, battle.anim.color);
    }
  }
  battleStatus(enemy, 15, 17, false, battle.boss ? "KEEPER" : "WILD");
  battleStatus(entry, 303, 145, true);
  const options = battleOptions();
  const logW = 219;
  panel(10, 215, logW, 75, "#233941", "#536f68");
  pixelText(battle.boss ? "TRIAL LOG" : "FIELD LOG", 20, 224, PALETTE.gold);
  let logY = 238;
  for (const message of battle.log) {
    logY = wrapped(message, 20, logY, 33, PALETTE.white, 9);
    if (logY >= 285) break;
  }
  const wide = options.length <= 2;
  const dense = options.length > 4;
  options.forEach((option, i) => {
    const x = wide ? 239 : 239 + i % 2 * 115;
    const y = wide ? 233 + i * 30 : 215 + Math.floor(i / 2) * (dense ? 25 : 38);
    menuButton(dense ? { ...option, detail: null } : option, x, y, wide ? 231 : 116, dense ? 23 : 31, choice === i, i);
  });
  if (options.length <= 4) pixelText(wide ? "ENTER CONFIRM" : "ARROWS / ENTER OR 1-4", 465, 289, PALETTE.muted, 1, "right");
}

function renderPause() {
  renderWorld(false);
  fill(0, 0, SW, SH, "#13242db0");
  panel(102, 23, 276, 254, "#1b323d", "#bcb88f");
  diamond(118, 44, 3, PALETTE.gold);
  pixelText("EXPEDITION", 130, 38, PALETTE.white, 2);
  pixelText(fieldCount() + "/" + GOAL + " RECORDED", 363, 62, PALETTE.gold, 1, "right");
  pauseOptions().forEach((option, i) => menuButton(option, 116, 75 + i * 29, 248, 25, i === choice));
  pixelText("ESC RESUME", 116, 255, PALETTE.muted);
  touch(109, 249, 75, 22, back);
}

function renderGuide() {
  header("FIELD GUIDE", `${fieldCount()} OF ${speciesList.length} RECORDED`, PALETTE.mint);
  for (let i = 0; i < speciesList.length; i++) {
    const id = speciesList[i], spec = SPECIES[id], selected = i === guideIndex;
    const x = 12 + i % 2 * 119, y = 50 + Math.floor(i / 2) * 31;
    const known = game.caught[id], seen = game.seen[id];
    panel(x, y, 115, 27, selected ? "#3b534d" : "#233a45", selected ? PALETTE.gold : "#45615f");
    diamond(x + 9, y + 13, 2, known ? ELEMENTS[spec.type].color : "#718480");
    pixelText(known || seen ? spec.name : "Unknown", x + 16, y + 6, known || seen ? PALETTE.white : PALETTE.muted);
    pixelText(known ? `${known} CAUGHT` : seen ? "SEEN" : "UNRECORDED", x + 16, y + 16, known ? PALETTE.mint : "#91a298");
    touch(x, y, 115, 27, () => { guideIndex = i; sfx("select"); });
  }
  const id = speciesList[guideIndex], spec = SPECIES[id], caught = game.caught[id], seen = game.seen[id];
  panel(253, 50, 215, 213, "#243e47", "#6b8375");
  fill(255, 52, 211, 102, "#294a50");
  owlFrame(357, 111, ELEMENTS[spec.type].color, caught || seen);
  if (caught || seen) creature(id, 309, 56 + (Math.sin(clock * 2) > 0 ? 1 : 0), 2, false, !caught);
  else pixelText("?", 359, 82, "#81958d", 4, "center");
  pixelText(caught || seen ? spec.name : "Unknown", 264, 162, PALETTE.white, 2);
  if (caught) {
    typeTag(spec.type, 265, 183, 57);
    pixelText(spec.place, 265, 210, PALETTE.mint);
    wrapped(spec.description, 265, 224, 31, PALETTE.white, 10);
  } else wrapped(seen ? "Catch this companion to complete its record." : "Explore wild habitats to discover this companion.", 265, 188, 30, PALETTE.muted, 11);
  footer("ARROWS BROWSE", "J / ESC BACK");
}

function owlFrame(x, y, color, show) {
  oval(x - 48, y + 17, 96, 17, "#152e3c77");
  frame(x - 80, y - 48, 160, 84, show ? color + "99" : "#647c76");
}

function renderTeam() {
  const roster = [...game.party, ...game.reserve];
  const first = Math.max(0, Math.min(teamIndex - 2, roster.length - 6));
  header("YOUR TEAM", `${game.party.length}/6 ACTIVE  /  ${game.reserve.length} RESERVE`);
  for (let i = first; i < Math.min(first + 6, roster.length); i++) {
    const entry = roster[i], selected = i === teamIndex, y = 51 + (i - first) * 35;
    panel(12, y, 217, 31, selected ? "#3a554f" : "#263e45", selected ? PALETTE.gold : "#56706a");
    creature(entry.id, 17, y + 1, 0.6);
    pixelText(SPECIES[entry.id].name, 50, y + 6);
    pixelText(i === game.active ? "LEAD" : i >= game.party.length ? "RESERVE" : `LV ${entry.level}`, 219, y + 6, i === game.active ? PALETTE.gold : PALETTE.muted, 1, "right");
    health(entry, 50, y + 20, 91);
    pixelText(entry.hp ? `${entry.hp} HP` : "FAINTED", 152, y + 18, entry.hp ? PALETTE.muted : PALETTE.danger);
    touch(12, y, 217, 31, () => { teamIndex = i; sfx("select"); });
  }
  const entry = roster[teamIndex], spec = SPECIES[entry.id];
  panel(237, 51, 231, 216, "#243e47", "#6b8375");
  owlFrame(352, 105, ELEMENTS[spec.type].color, true);
  creature(entry.id, 304, 51, 2, false, !entry.hp);
  pixelText(spec.name, 249, 153, PALETTE.white, 2);
  typeTag(spec.type, 249, 173, 56);
  pixelText(`LEVEL ${entry.level}`, 454, 177, PALETTE.muted, 1, "right");
  pixelText(`${entry.hp}/${hpFor(entry.id, entry.level)} HP   ${entry.xp}/${xpTarget(entry.level)} XP`, 249, 199, PALETTE.white);
  pixelText(spec.move, 249, 214, ELEMENTS[spec.type].color);
  menuButton({ label: "Set lead", disabled: !entry.hp || teamIndex === game.active, run: () => makeLead(teamIndex) }, 248, 233, 102, 24, teamIndex !== game.active);
  menuButton({ label: `Tonic x${game.tonics}`, disabled: teamIndex >= game.party.length || !entry.hp || entry.hp >= hpFor(entry.id, entry.level) || !game.tonics, run: () => useTonic(false) }, 353, 233, 103, 24, false);
  footer("ENTER SET LEAD  /  R USE TONIC", "T / ESC BACK");
}

const mapLayer = document.createElement("canvas");
mapLayer.width = WIDTH * 4;
mapLayer.height = HEIGHT * 4;
const mapCtx = mapLayer.getContext("2d");
for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
  const type = WORLD[y][x];
  const land = LAND[habitatAt(x, y)];
  const color = type === "water" ? land.water : ["path", "stone", "bridge"].includes(type) ? land.path :
    ["tall", "tree", "rock", "wall"].includes(type) ? land.tall : land.ground;
  fill(x * 4, y * 4, 4, 4, color, mapCtx);
}
function renderMap() {
  header("VALLEY MAP", regionAt(game.x, game.y), PALETTE.mint);
  const x = 52, y = 49, w = 376, h = 220;
  panel(x - 3, y - 3, w + 6, h + 6, PALETTE.panel, "#8c9987");
  ctx.drawImage(mapLayer, x, y);
  const places = [
    [13, 26, "Camp", 7, -12],
    [62, 12, "Glimmerfen", -77, -13],
    [57, 44, "Cinderstep", -67, -14],
    [83, 26, "Observatory", -33, 10],
    [28, 33, "Hearthmeadow", -77, 10],
  ];
  for (const [a, b, name, dx, dy] of places) {
    const xx = x + a * 4 + dx, yy = y + b * 4 + dy, ww = name.length * 6 + 9;
    panel(xx, yy, ww, 14, "#233947ee", "#a4b697");
    pixelText(name, xx + 5, yy + 4);
  }
  const gx = x + game.x * 4 + 2, gy = y + game.y * 4 + 2;
  diamond(gx, gy, Math.floor(clock * 4) % 2 ? 6 : 5, "#2d3544");
  diamond(gx, gy, 4, PALETTE.gold);
  diamond(gx, gy, 1, PALETTE.white);
  footer("GOLD MARKER: YOUR LOCATION", "M / ESC BACK");
}

function renderVictory() {
  background("dawn", clock, true);
  fill(0, 0, SW, SH, "#192e4262");
  frame(12, 12, 456, 276, PALETTE.gold);
  pixelText("THE VALLEY GLOWS AGAIN", 240, 25, PALETTE.white, 2, "center");
  oval(180, 136, 120, 24, "#192e4466");
  creature("lumivane", 168, 40 + Math.sin(clock * 2) * 2, 3);
  panel(55, 185, 370, 66, "#203640", "#bdad83");
  pixelText("EXPEDITION COMPLETE", 240, 195, PALETTE.gold, 2, "center");
  pixelText(`LUMIVANE JOINED YOU  /  ${fieldCount()} SPECIES RECORDED`, 240, 223, PALETTE.white, 1, "center");
  menuButton({ label: "Keep exploring", run: () => setMode("world") }, 166, 256, 148, 23, true);
}

let previousFrame = performance.now();
const screenRenderers = {
  title: renderTitle, confirm: renderConfirm, starter: renderStarter, world: renderWorld,
  battle: renderBattle, pause: renderPause, guide: renderGuide, team: renderTeam,
  map: renderMap, victory: renderVictory,
};
function drawLoop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - previousFrame) / 1000));
  previousFrame = now;
  update(dt);
  hotspots.length = 0;
  screenRenderers[mode]();
  if (toast && toast.end > clock && !dialogue) {
    const w = Math.min(462, toast.message.length * 6 + 20);
    const x = Math.floor((SW - w) / 2), y = mode === "world" ? 47 : 5;
    panel(x, y, w, 20, PALETTE.panel, PALETTE.gold);
    pixelText(toast.message, SW / 2, y + 7, PALETTE.white, 1, "center");
  }
  if (cut > 0) {
    const opacity = Math.min(0.92, cut * 3.7);
    fill(0, 0, SW, SH, `rgba(18,32,42,${opacity})`);
  }
  requestAnimationFrame(drawLoop);
}
requestAnimationFrame(drawLoop);
