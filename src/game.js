"use strict";

const SAVE_KEY = "lumenwild.expedition.v1";
const SOUND_KEY = "lumenwild.sound.v1";
let mode = "title";
let choice = 0;
let game = null;
let battle = null;
let dialogue = null;
let clock = 0;
let toast = null;
let cut = 0;
let stride = 0;
let walkTime = 0;
let motion = null;
let guideIndex = 0;
let teamIndex = 0;
let previousMenu = "world";
let titleSave = readSave();
const held = new Set();
const hotspots = [];

const announce = message => { document.querySelector("#announce").textContent = message; };
const touch = (x, y, w, h, click) => hotspots.push({ x, y, w, h, click });
function notify(message) {
  toast = { message, end: clock + 2.7 };
  announce(message);
}

function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function readSave() {
  try {
    const save = JSON.parse(storageGet(SAVE_KEY));
    const valid = entry => !!SPECIES[entry?.id] && Number.isInteger(entry.level) && entry.level > 0 &&
      Number.isFinite(entry.hp) && Number.isFinite(entry.xp);
    if (save?.version === 1 && Array.isArray(save.party) && save.party.length > 0 &&
        save.party.length <= 6 && Number.isInteger(save.active) && !!save.party[save.active] &&
        save.party.every(valid) && Array.isArray(save.reserve) &&
        save.reserve.every(valid) && save.seen && save.caught && Array.isArray(save.caches) &&
        !blocked(save.x, save.y)) return save;
  } catch { /* A damaged or missing file can be replaced by a new expedition. */ }
  return null;
}

function saveGame(show = false) {
  if (!game) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    titleSave = game;
    if (show) notify("Expedition saved.");
  } catch {
    if (show) notify("This device could not save the expedition.");
  }
}

let soundOn = storageGet(SOUND_KEY) !== "off";
let audio = null, musicTimer = 0, musicStep = 0;
const melodies = {
  title:  [60, 0, 67, 69, 72, 0, 67, 64, 65, 0, 69, 71, 72, 0, 65, 67],
  world:  [60, 64, 67, 0, 69, 67, 64, 0, 62, 65, 69, 0, 67, 65, 62, 0],
  battle: [57, 57, 60, 64, 57, 64, 65, 64, 53, 53, 57, 60, 55, 62, 65, 67],
  dawn:   [57, 64, 69, 66, 57, 64, 71, 69, 53, 60, 65, 67, 55, 62, 67, 71],
};

function armAudio() {
  if (!soundOn) return;
  try {
    if (!audio) audio = new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch { /* The game is playable when the system audio device is unavailable. */ }
}

function toggleSound() {
  soundOn = !soundOn;
  try { localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off"); } catch {}
  const control = document.querySelector("#sound");
  control.setAttribute("aria-pressed", String(soundOn));
  control.querySelector("span:last-child").textContent = soundOn ? "Sound on" : "Sound off";
  if (soundOn) {
    armAudio();
    sfx("select");
  }
}

function tone(note, duration, gain, kind, offset = 0) {
  if (!soundOn || !audio || audio.state !== "running" || !note) return;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const start = audio.currentTime + offset;
  oscillator.type = kind;
  oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
  volume.gain.setValueAtTime(0.001, start);
  volume.gain.linearRampToValueAtTime(gain, start + 0.012);
  volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(volume);
  volume.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.012);
}

function sfx(name) {
  const effects = {
    select: [71], open: [64, 72], hit: [50, 38], volt: [72, 58, 77],
    catch: [64, 67, 72, 79], heal: [61, 65, 68, 73], lose: [62, 57, 50], win: [60, 64, 67, 72, 76],
  };
  effects[name].forEach((note, i) => tone(note, 0.14, 0.052, name === "hit" ? "sawtooth" : "triangle", i * 0.076));
}

function music(dt) {
  if (!soundOn || !audio || audio.state !== "running") return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  const theme = mode === "battle" ? (battle.boss ? "dawn" : "battle") :
    ["title", "starter", "confirm"].includes(mode) ? "title" : "world";
  const faster = theme === "battle" || theme === "dawn";
  musicTimer = faster ? 0.19 : 0.29;
  const index = musicStep++ % 16;
  tone(melodies[theme][index], faster ? 0.17 : 0.24, 0.027, "triangle");
  if (index % 4 === 0) tone((melodies[theme][index] || 60) - 24, 0.24, 0.016, "triangle");
}

function setMode(next) {
  if (mode !== next) toast = null;
  mode = next;
  choice = 0;
  if (next !== "world") motion = null;
}

function titleOptions() {
  return titleSave
    ? [{ label: "Continue expedition", run: resume }, { label: "New expedition", run: () => setMode("confirm") }]
    : [{ label: "Start expedition", run: () => setMode("starter") }];
}

function begin(id) {
  game = {
    version: 1, ...SPAWN, facing: 0, party: [makeCreature(id, 4)], reserve: [],
    active: 0, seals: 9, tonics: 3, caught: { [id]: 1 }, seen: { [id]: true },
    caches: [], steps: 0, encounters: 0, wins: 0, complete: false,
  };
  setMode("world");
  walkTime = 0;
  cut = 0.24;
  saveGame();
  speak("Rook", [
    `${SPECIES[id].name} is ready to travel with you. Walk east to Hearthmeadow. Wild companions hide in tall grass.`,
    "Weaken a wild companion in battle, then use a Field Seal to catch it. Register five different companions to enter the Dawn Observatory.",
  ]);
  sfx("catch");
}

function resume() {
  game = titleSave;
  battle = null;
  dialogue = null;
  setMode("world");
  if (!game.party.some(entry => entry.hp > 0)) recover();
  cut = 0.2;
  notify("Expedition resumed.");
}

function speak(name, messages, after = null) {
  dialogue = { name, messages, at: 0, after };
  announce(`${name}. ${messages[0]}`);
  sfx("open");
}

function nextDialogue() {
  const current = dialogue;
  if (++current.at < current.messages.length) {
    announce(current.messages[current.at]);
    sfx("select");
    return;
  }
  dialogue = null;
  current.after?.();
}

function partyMember() { return game.party[game.active]; }
function fieldCount() { return Object.keys(game.caught).length; }
function fieldGoal() {
  if (game.complete) return "Expedition complete. Keep exploring!";
  return fieldCount() >= GOAL ? "Meet the keeper at the Dawn Observatory" : `Register ${GOAL} companions in your Field Guide`;
}

function closeBy() {
  const [dx, dy] = DIRECTIONS[game.facing];
  const targets = [...NPCS, ...SIGNS, ...CACHES];
  const front = targets.find(entry => entry.x === game.x + dx && entry.y === game.y + dy);
  if (front) return front;
  return targets.find(entry => Math.abs(entry.x - game.x) + Math.abs(entry.y - game.y) <= 1);
}

function healTeam() {
  for (const entry of [...game.party, ...game.reserve]) entry.hp = hpFor(entry.id, entry.level);
  game.seals = Math.max(game.seals, 9);
  game.tonics = Math.max(game.tonics, 3);
}

function recover() {
  game.x = SPAWN.x;
  game.y = SPAWN.y;
  game.facing = 0;
  game.active = 0;
  healTeam();
  saveGame();
  cut = 0.24;
}

function interact() {
  const target = closeBy();
  if (!target) {
    if (game.steps < 5) notify("Walk up to someone and press E to talk.");
    return;
  }
  if (target.message) {
    speak(target.name, [target.message]);
    return;
  }
  if (CACHES.includes(target)) {
    const key = CACHES.indexOf(target);
    if (game.caches.includes(key)) {
      speak(target.name, ["The cache is empty."]);
      return;
    }
    game.caches.push(key);
    game.seals += target.seals;
    game.tonics += target.tonic;
    saveGame();
    speak(target.name, [`You found ${target.seals} Field Seals and ${target.tonic} ${target.tonic === 1 ? "tonic" : "tonics"}.`]);
    sfx("catch");
    return;
  }
  const conversations = {
    rook: [
      "Visit the tall grass in Hearthmeadow, Glimmerfen or Cinderstep. Your Field Guide keeps a record of every species you catch.",
      "The route east leads to the Dawn Observatory. Bring five different companions and the keeper will let you ascend.",
    ],
    shop: ["Running low on Field Seals or tonics? Mira tops up your supplies at the camp clinic for free."],
    fen: ["Glimmerfen is home to river companions. Volt moves work well against Tide. Search the reeds by the boardwalk."],
    cinder: ["Follow the stone trail for a good view of the hot pools. Tide moves are especially effective against Ember companions."],
  };
  if (target.id === "medic") {
    healTeam();
    saveGame();
    speak("Mira", ["Your companions are rested and your kit is topped up. Come back any time."]);
    sfx("heal");
  } else if (target.id === "warden") {
    if (game.complete) {
      speak(target.name, ["The Observatory glows again. Lumivane chose to join you. The rest of the valley is yours to explore."]);
    } else if (fieldCount() < GOAL) {
      speak(target.name, [`You have registered ${fieldCount()} of ${GOAL} companions. Fill out your guide, then return for the Dawn Trial.`]);
    } else {
      speak(target.name, [
        "You've completed the field survey. Lumivane is waiting to test your team.",
        "I have restored your team and refilled your kit. Get ready for the Dawn Trial.",
      ], () => {
        healTeam();
        saveGame();
        startBattle("lumivane", 7, "dawn", true);
      });
    }
  } else speak(target.name, conversations[target.id]);
}

function checkEncounter() {
  const area = habitatAt(game.x, game.y);
  if (WORLD[game.y][game.x] !== "tall" || !HABITATS[area].encounters.length) {
    stride = 0;
    return;
  }
  stride++;
  if (stride < 2 || (game.encounters && stride < 5 && Math.random() > 0.28)) return;
  stride = 0;
  const hab = HABITATS[area];
  const encounters = game.complete ? [...hab.encounters, hab.rare] : hab.encounters;
  const missing = encounters.filter(id => !game.caught[id]);
  const pool = missing.length && (game.encounters === 0 || Math.random() < 0.60) ? missing : encounters;
  const id = game.encounters === 0 && area === "meadow" ? "thornlet" : pool[Math.floor(Math.random() * pool.length)];
  const level = hab.level + (game.encounters < 2 ? 0 : Math.floor(Math.random() * 3));
  startBattle(id, level, area);
}

function move(direction) {
  game.facing = direction;
  const [dx, dy] = DIRECTIONS[direction];
  const x = game.x + dx, y = game.y + dy;
  if (blocked(x, y)) return;
  motion = { x: game.x, y: game.y, start: clock, duration: 0.102 };
  game.x = x;
  game.y = y;
}

function update(dt) {
  clock += dt;
  cut = Math.max(0, cut - dt);
  music(dt);
  if (mode !== "world" || dialogue) return;
  if (motion && clock >= motion.start + motion.duration) {
    motion = null;
    const oldRegion = game.lastRegion;
    game.lastRegion = regionAt(game.x, game.y);
    if (oldRegion && oldRegion !== game.lastRegion) notify(game.lastRegion);
    if (++game.steps % 9 === 0) saveGame();
    checkEncounter();
    if (mode !== "world") return;
  }
  walkTime = Math.max(0, walkTime - dt);
  if (motion || walkTime > 0) return;
  const keys = [["ArrowDown", "s"], ["ArrowLeft", "a"], ["ArrowRight", "d"], ["ArrowUp", "w"]];
  const direction = keys.findIndex(pair => pair.some(key => held.has(key)));
  if (direction >= 0) {
    move(direction);
    walkTime = 0.115;
  }
}

function startBattle(id, level, habitat, boss = false) {
  if (partyMember().hp <= 0) game.active = game.party.findIndex(entry => entry.hp > 0);
  if (game.active < 0) {
    recover();
    speak("Mira", ["Your companions needed a rest. You're ready to go again."]);
    return;
  }
  if (!boss) game.encounters++;
  game.seen[id] = true;
  battle = {
    enemy: makeCreature(id, level), habitat, boss, phase: "menu", page: "main",
    log: [boss ? "Lumivane descends into the arena." : `A wild ${SPECIES[id].name} appeared!`],
    result: null, attempts: 0, turn: 0, anim: null, start: clock,
  };
  setMode("battle");
  cut = 0.29;
  announce(battle.log[0]);
  sfx("open");
}

function damage(attacker, defender, special, enemyAttack = false) {
  const species = SPECIES[attacker.id];
  const multiplier = special ? effectiveness(species.type, SPECIES[defender.id].type) : 1;
  const power = enemyAttack ? 2 + species.attack * 0.7 + attacker.level * 0.85 :
    3 + species.attack + attacker.level * 0.9;
  return {
    amount: Math.max(1, Math.round(power * (special ? 1.21 : 0.79) * multiplier + Math.random() * 2 - 1)),
    multiplier,
  };
}

function register(creature) {
  // The guide tracks species while the roster keeps individual companions.
  game.caught[creature.id] = (game.caught[creature.id] || 0) + 1;
  game.seen[creature.id] = true;
  if (game.party.length < 6) {
    game.party.push(creature);
    return "Joined your team.";
  }
  game.reserve.push(creature);
  return "Sent to your reserve.";
}

function gainXp(entry, amount) {
  const lines = [`${SPECIES[entry.id].name} gained ${amount} XP.`];
  entry.xp += amount;
  while (entry.xp >= xpTarget(entry.level)) {
    entry.xp -= xpTarget(entry.level);
    entry.level++;
    entry.hp += 3;
    lines.push(`Reached Lv ${entry.level}!`);
  }
  return lines;
}

function battleResult(kind, lines) {
  battle.phase = "result";
  battle.result = kind;
  battle.log = lines;
  choice = 0;
  announce(lines.join(" "));
}

function enemyTurn(lines) {
  const entry = partyMember();
  const enemy = battle.enemy;
  const special = battle.boss ? battle.turn % 3 !== 1 : battle.turn % 3 === 2;
  const hit = damage(enemy, entry, special, true);
  entry.hp = Math.max(0, entry.hp - hit.amount);
  lines.push(`${SPECIES[enemy.id].name} hit back for ${hit.amount}.`);
  if (!entry.hp) {
    lines.push(`${SPECIES[entry.id].name} fainted.`);
    if (!game.party.some(member => member.hp > 0)) {
      battleResult("loss", lines);
      sfx("lose");
      return;
    }
    battle.phase = "forced";
    battle.log = lines;
  } else {
    battle.phase = "ack";
    battle.log = lines;
  }
  choice = 0;
  announce(lines.join(" "));
}

function strike(special) {
  const entry = partyMember();
  const enemy = battle.enemy;
  const hit = damage(entry, enemy, special);
  enemy.hp = Math.max(0, enemy.hp - hit.amount);
  battle.turn++;
  battle.anim = { target: "enemy", at: clock, color: special ? ELEMENTS[SPECIES[entry.id].type].color : PALETTE.white };
  sfx(special ? "volt" : "hit");
  const lines = [`${SPECIES[entry.id].name} used ${special ? SPECIES[entry.id].move : "Strike"} for ${hit.amount}.`];
  if (hit.multiplier > 1) lines.push("Super effective!");
  if (hit.multiplier < 1) lines.push("Resisted.");
  if (enemy.hp > 0) {
    enemyTurn(lines);
    return;
  }
  game.wins++;
  const xp = gainXp(entry, 8 + enemy.level * 3);
  if (battle.boss) {
    const keeper = makeCreature(enemy.id, enemy.level);
    register(keeper);
    game.complete = true;
    battleResult("victory", ["Lumivane has joined your expedition!", ...xp]);
  } else {
    battleResult("win", [`${SPECIES[enemy.id].name} fainted.`, ...xp]);
  }
  saveGame();
  sfx("win");
}

function throwSeal() {
  if (battle.boss || game.seals < 1) return;
  game.seals--;
  battle.turn++;
  battle.attempts++;
  const enemy = battle.enemy;
  const ratio = enemy.hp / hpFor(enemy.id, enemy.level);
  const chance = Math.min(0.95, 0.16 + (1 - ratio) * 0.92 + (battle.attempts - 1) * 0.10);
  const first = Object.keys(game.caught).length === 1;
  battle.anim = { target: "seal", at: clock, color: PALETTE.gold };
  if ((first && ratio <= 0.55) || (ratio <= 0.34 && battle.attempts >= 3) || Math.random() < chance) {
    const caught = makeCreature(enemy.id, enemy.level);
    const destination = register(caught);
    const xp = gainXp(partyMember(), 6 + enemy.level * 2);
    battleResult("caught", [`Caught ${SPECIES[enemy.id].name}! ${destination}`, ...xp]);
    saveGame();
    sfx("catch");
  } else {
    sfx("hit");
    enemyTurn([`${SPECIES[enemy.id].name} broke free!`]);
  }
}

function useTonic(inBattle) {
  const member = inBattle ? partyMember() : game.party[teamIndex];
  if (!game.tonics || !member || member.hp <= 0 || member.hp >= hpFor(member.id, member.level)) {
    notify("A tonic needs an injured, conscious companion.");
    return;
  }
  game.tonics--;
  const healed = Math.min(22, hpFor(member.id, member.level) - member.hp);
  member.hp += healed;
  sfx("heal");
  if (inBattle) {
    battle.turn++;
    enemyTurn([`Tonic restored ${healed} HP.`]);
  } else {
    saveGame();
    notify(`Restored ${healed} HP to ${SPECIES[member.id].name}.`);
  }
}

function changeCompanion(index, forced) {
  if (!game.party[index]?.hp || index === game.active) return;
  game.active = index;
  battle.page = "main";
  const message = `${SPECIES[partyMember().id].name} is ready!`;
  if (forced) {
    battle.phase = "menu";
    battle.log = [message];
    choice = 0;
  } else {
    battle.turn++;
    enemyTurn([message]);
  }
}

function leaveBattle() {
  const result = battle.result;
  battle = null;
  setMode("world");
  if (result === "loss") {
    recover();
    speak("Mira", ["I brought you back to camp. Your companions are rested and your kit is refilled."]);
  } else if (result === "victory") {
    setMode("victory");
    sfx("win");
  } else if (result === "caught" && fieldCount() === GOAL && !game.complete) {
    notify("The Dawn Observatory is now open!");
  }
  stride = 0;
  walkTime = 0.21;
  saveGame();
}

function battleOptions() {
  if (battle.phase === "result") {
    return [{ label: battle.result === "loss" ? "Return to camp" : "Continue", run: leaveBattle }];
  }
  if (battle.phase === "ack") {
    return [{ label: "Continue", run: () => { battle.phase = "menu"; battle.page = "main"; choice = 0; } }];
  }
  if (battle.page === "swap" || battle.phase === "forced") {
    const forced = battle.phase === "forced";
    const options = game.party.map((entry, index) => ({
      label: SPECIES[entry.id].name,
      detail: entry.hp ? `Lv ${entry.level} / ${entry.hp} HP` : "Fainted",
      disabled: !entry.hp || index === game.active,
      run: () => changeCompanion(index, forced),
    })).filter(option => !option.disabled);
    if (!forced) options.push({ label: "Back", run: () => { battle.page = "kit"; choice = 0; } });
    return options;
  }
  if (battle.page === "kit") {
    return [
      { label: "Tonic", detail: `x${game.tonics} / +22 HP`, run: () => useTonic(true), disabled: !game.tonics },
      { label: "Swap", detail: "Pick companion", run: () => { battle.page = "swap"; choice = 0; } },
      { label: "Flee", detail: battle.boss ? "Trial in progress" : "Return to trail", disabled: battle.boss, run: () => battleResult("fled", ["You returned to the trail."]) },
      { label: "Back", run: () => { battle.page = "main"; choice = 0; } },
    ];
  }
  const species = SPECIES[partyMember().id];
  return [
    { label: "Strike", detail: "Neutral attack", run: () => strike(false) },
    { label: species.move, detail: `${species.type} attack`, color: ELEMENTS[species.type].color, run: () => strike(true) },
    { label: "Field Seal", detail: battle.boss ? "Trial in progress" : `x${game.seals} / Catch`, disabled: battle.boss || !game.seals, run: throwSeal },
    { label: "Kit", detail: "Tonic/Swap/Flee", run: () => { battle.page = "kit"; choice = 0; } },
  ];
}

function openTab(tab, from = "world") {
  if (mode === tab) {
    setMode(previousMenu);
    return;
  }
  previousMenu = from;
  if (tab === "team") teamIndex = game.active;
  if (tab === "guide") guideIndex = Math.max(0, speciesList.indexOf(partyMember().id));
  setMode(tab);
}

function pauseOptions() {
  return [
    { label: "Resume", run: () => setMode("world") },
    { label: "Team", run: () => openTab("team", "pause") },
    { label: "Field Guide", run: () => openTab("guide", "pause") },
    { label: "Valley Map", run: () => openTab("map", "pause") },
    { label: "Save expedition", run: () => saveGame(true) },
    { label: "Title screen", run: () => { saveGame(); setMode("title"); } },
  ];
}

function makeLead(index) {
  const available = [...game.party, ...game.reserve];
  const entry = available[index];
  if (!entry?.hp) {
    notify("Rest this companion at camp before using it.");
    return;
  }
  if (index >= game.party.length) {
    const reserveIndex = index - game.party.length;
    game.reserve[reserveIndex] = partyMember();
    game.party[game.active] = entry;
    teamIndex = game.active;
  } else game.active = index;
  saveGame();
  notify(`${SPECIES[entry.id].name} is your lead companion.`);
  sfx("select");
}

function replaceSelected(options, next) {
  if (!options.length) return;
  choice = ((next % options.length) + options.length) % options.length;
  sfx("select");
}

function activate(option) {
  if (!option || option.disabled) return;
  sfx("select");
  option.run();
}

function back() {
  if (dialogue) { nextDialogue(); return; }
  if (mode === "world") { setMode("pause"); return; }
  if (mode === "pause") { setMode("world"); return; }
  if (["guide", "team", "map"].includes(mode)) { setMode(previousMenu); return; }
  if (["starter", "confirm"].includes(mode)) { setMode("title"); return; }
  if (mode === "victory") { setMode("world"); return; }
  if (mode === "battle" && battle.phase === "menu" && battle.page !== "main") {
    battle.page = battle.page === "swap" ? "kit" : "main";
    choice = 0;
  }
}

const confirmOptions = [
  { label: "Keep expedition", run: () => setMode("title") },
  { label: "Start a new one", run: () => setMode("starter") },
];

function onKey(key) {
  const yes = ["e", "z", "Enter", " "].includes(key);
  if (key === "Escape" || key === "x" || key === "Backspace") { back(); return; }
  if (dialogue) { if (yes) nextDialogue(); return; }
  const moveKeys = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1, ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
  const delta = moveKeys[key];
  if (mode === "world") {
    if (yes) interact();
    if (key === "j" || key === "Tab") openTab("guide");
    if (key === "t") openTab("team");
    if (key === "m") openTab("map");
    return;
  }
  if (mode === "starter") {
    if (delta) replaceSelected(STARTERS, choice + delta);
    if (yes) begin(STARTERS[choice]);
    return;
  }
  if (mode === "guide") {
    if (key === "j" || key === "Tab") { back(); return; }
    if (delta) {
      const vertical = ["ArrowUp", "w", "ArrowDown", "s"].includes(key);
      guideIndex = (guideIndex + (vertical ? delta * 2 : delta) + speciesList.length) % speciesList.length;
      sfx("select");
    }
    return;
  }
  if (mode === "team") {
    if (key === "t") { back(); return; }
    if (delta) {
      const count = game.party.length + game.reserve.length;
      teamIndex = (teamIndex + delta + count) % count;
      sfx("select");
    }
    if (yes) makeLead(teamIndex);
    if (key === "r" && teamIndex < game.party.length) useTonic(false);
    return;
  }
  if (mode === "map") {
    if (key === "m" || yes) back();
    return;
  }
  if (mode === "victory") {
    if (yes) setMode("world");
    return;
  }
  const options = mode === "title" ? titleOptions() : mode === "confirm" ? confirmOptions :
    mode === "pause" ? pauseOptions() : mode === "battle" ? battleOptions() : [];
  if (delta) {
    const verticalBattle = mode === "battle" && options.length > 2 &&
      ["ArrowUp", "w", "ArrowDown", "s"].includes(key);
    replaceSelected(options, choice + (verticalBattle ? delta * 2 : delta));
  }
  if (yes || (key >= "1" && key <= "6" && mode === "battle")) {
    activate(options[yes ? choice : Number(key) - 1]);
  }
}

document.addEventListener("keydown", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (event.target instanceof HTMLButtonElement && [" ", "Enter"].includes(key)) return;
  if (["Tab", " ", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) event.preventDefault();
  if (key === "F11") {
    event.preventDefault();
    if (!event.repeat) toggleFullscreen();
    return;
  }
  armAudio();
  held.add(key);
  if (!event.repeat) {
    const modeBefore = mode;
    onKey(key);
    // Release the key used to dismiss a screen before moving the character.
    if (mode !== modeBefore) held.delete(key);
  }
});
document.addEventListener("keyup", event => held.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
window.addEventListener("blur", () => held.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) held.clear();
});
canvas.addEventListener("pointerdown", event => {
  canvas.focus({ preventScroll: true });
  armAudio();
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * SW / bounds.width;
  const y = (event.clientY - bounds.top) * SH / bounds.height;
  const target = hotspots.findLast(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  target?.click();
});
document.querySelector("#sound").addEventListener("click", toggleSound);
document.querySelector("#sound").setAttribute("aria-pressed", String(soundOn));
document.querySelector("#sound span:last-child").textContent = soundOn ? "Sound on" : "Sound off";
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.querySelector("#cabinet").requestFullscreen().catch(() => {});
}
document.querySelector("#fullscreen").addEventListener("click", toggleFullscreen);
window.addEventListener("beforeunload", () => {
  if (game && mode !== "battle") saveGame();
});
