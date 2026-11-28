"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const build = path.join(__dirname, "..", "build");
const keys = ["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"];

async function play() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true,
    ...(process.env.CHROMIUM_TEST_FLAGS ? { args: process.env.CHROMIUM_TEST_FLAGS.split(" ") } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1110, height: 825 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => { Math.random = () => 0.22; });
    await page.route("http://localhost:4580/**", route => route.fulfill({
      path: path.join(build, "Lumenwild.html"), contentType: "text/html; charset=utf-8",
    }));
    await page.goto("http://localhost:4580/", { timeout: 8000 });
    await page.waitForFunction(() => spriteSheet.complete && spriteSheet.naturalWidth === 336);
    const press = key => page.keyboard.press(key);
    const state = () => page.evaluate(() => ({ mode, game, battle, dialogue }));
    const settle = () => page.waitForFunction(() => !motion);

    async function step(direction) {
      const before = (await state()).game;
      await page.keyboard.down(keys[direction]);
      try {
        await page.waitForFunction(([x, y]) => mode !== "world" || game.x !== x || game.y !== y, [before.x, before.y], { timeout: 1400 });
      } finally {
        await page.keyboard.up(keys[direction]);
      }
      await settle();
    }

    async function travel(x, y, avoidGrass = true) {
      const route = await page.evaluate(({ x, y, avoidGrass }) => {
        const queue = [{ x: game.x, y: game.y, path: [] }];
        const visited = new Set([`${game.x},${game.y}`]);
        for (const point of queue) {
          if (point.x === x && point.y === y) return point.path;
          DIRECTIONS.forEach(([dx, dy], direction) => {
            const a = point.x + dx, b = point.y + dy;
            const key = `${a},${b}`;
            if (!visited.has(key) && !blocked(a, b) &&
                (!avoidGrass || WORLD[b][a] !== "tall" || (a === x && b === y))) {
              visited.add(key);
              queue.push({ x: a, y: b, path: [...point.path, direction] });
            }
          });
        }
        return null;
      }, { x, y, avoidGrass });
      assert.ok(route, `No walking route to ${x},${y}`);
      for (const direction of route) {
        await step(direction);
        if ((await state()).mode !== "world") return;
      }
      const arrived = (await state()).game;
      assert.deepEqual([arrived.x, arrived.y], [x, y]);
    }

    async function healCamp() {
      await travel(16, 26);
      await press("e");
      const current = await state();
      assert.equal(current.dialogue.name, "Mira");
      assert.equal(current.game.seals >= 9, true);
      assert.ok(current.game.party.every(member => member.hp > 0));
      await press("Enter");
    }

    async function triggerEncounter() {
      await travel(22, 25);
      for (let attempts = 0; attempts < 5 && (await state()).mode === "world"; attempts++) {
        const current = (await state()).game;
        await step(current.x === 22 ? 2 : 1);
      }
      assert.equal((await state()).mode, "battle");
    }

    async function catchWild(expected) {
      let current = await state();
      assert.equal(current.battle.enemy.id, expected);
      const total = current.battle.enemy.hp;
      while (current.battle.enemy.hp / total > 0.53) {
        await press("1");
        assert.equal((await state()).battle.phase, "ack");
        await press("Enter");
        current = await state();
      }
      await press("3");
      current = await state();
      assert.equal(current.battle.result, "caught");
      assert.ok(current.game.caught[expected]);
      await press("Enter");
      assert.equal((await state()).mode, "world");
    }

    assert.equal((await state()).mode, "title");
    await press("Enter");
    assert.equal((await state()).mode, "starter");
    await press("ArrowRight");
    await press("ArrowRight");
    await press("Enter");
    assert.equal((await state()).game.party[0].id, "lilyfin");
    await press("Enter");
    await press("Enter");
    assert.equal((await state()).dialogue, null);
    await triggerEncounter();
    await page.waitForFunction(() => cut === 0);
    await page.screenshot({ path: path.join(build, "battle.png") });
    await catchWild("thornlet");
    console.log("Starter, world movement, battle and first catch passed");

    for (const species of ["puffowl", "fernhart", "shaleback"]) {
      await healCamp();
      await triggerEncounter();
      await catchWild(species);
    }
    assert.equal(Object.keys((await state()).game.caught).length, 5);
    await press("j");
    assert.equal((await state()).mode, "guide");
    await page.screenshot({ path: path.join(build, "guide.png") });
    await press("Escape");
    await press("t");
    assert.equal((await state()).mode, "team");
    await press("ArrowDown");
    await press("Enter");
    assert.equal((await state()).game.active, 1);
    await press("ArrowUp");
    await press("Enter");
    await press("Escape");
    await press("m");
    assert.equal((await state()).mode, "map");
    await page.screenshot({ path: path.join(build, "map.png") });
    await press("Escape");
    console.log("Five unique catches, Field Guide, team management and map passed");

    await travel(83, 26);
    await press("e");
    assert.equal((await state()).dialogue.name, "Observatory Keeper");
    await press("Enter");
    await press("Enter");
    assert.equal((await state()).battle.enemy.id, "lumivane");
    assert.equal((await state()).battle.boss, true);
    for (let turn = 0; turn < 24; turn++) {
      const current = await state();
      if (current.battle.phase === "result") break;
      if (current.battle.phase === "ack") await press("Enter");
      else if (current.battle.phase === "forced") await press("1");
      else await press("2");
    }
    assert.equal((await state()).battle.result, "victory");
    await press("Enter");
    await page.waitForFunction(() => mode === "victory" && cut === 0);
    await page.screenshot({ path: path.join(build, "victory.png") });
    await press("Enter");
    assert.equal((await state()).mode, "world");
    assert.equal((await state()).game.complete, true);

    await page.reload();
    await press("Enter");
    const final = await state();
    assert.equal(final.mode, "world");
    assert.ok(final.game.complete);
    assert.equal(final.game.caught.lumivane, 1);
    assert.deepEqual([final.game.x, final.game.y], [83, 26]);
    console.log("Dawn Trial victory, post-game exploration and save/reload passed");

    await healCamp();
    await travel(56, 13);
    await step(2);
    assert.equal((await state()).battle.habitat, "fen");
    await catchWild("rillisk");
    await press("t");
    await press("r");
    await press("Escape");
    await travel(44, 41);
    await step(2);
    await step(2);
    assert.equal((await state()).battle.habitat, "cinder");
    await catchWild("ashveil");
    assert.deepEqual(errors, []);
    console.log("Glimmerfen and Cinderstep reached on foot, with captures in both habitats");
  } finally {
    await browser.close();
  }
}

play().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
