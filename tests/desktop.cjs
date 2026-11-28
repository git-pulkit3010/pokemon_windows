"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { _electron } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

async function smokeTest() {
  assert.ok(process.argv[2], "Supply the path to the packaged desktop executable.");
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), "lumenwild-test-"));
  let app;
  try {
    app = await _electron.launch({
      executablePath: path.resolve(process.argv[2]),
      args: [`--user-data-dir=${profile}`],
    });
    const page = await app.firstWindow();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.waitForFunction(() => typeof mode !== "undefined" && spriteSheet.naturalWidth === 336);
    assert.equal(await page.title(), "Lumenwild");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.deepEqual(await page.evaluate(() => [mode, game.party[0].id]), ["world", "cindrake"]);
    await page.reload();
    await page.waitForFunction(() => typeof mode !== "undefined" && !!titleSave);
    await page.keyboard.press("Enter");
    assert.deepEqual(await page.evaluate(() => [mode, game.party[0].id]), ["world", "cindrake"]);
    assert.deepEqual(errors, []);
    console.log("Desktop executable rendered the game, accepted keyboard input, and reloaded a save.");
  } finally {
    if (app) await app.close();
    await fs.rm(profile, { recursive: true, force: true });
  }
}

smokeTest().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
