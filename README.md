# Lumenwild

Lumenwild is an original creature-catching RPG with handheld-style pixel art and chiptune audio. Choose one of three starters, explore the valley, and build a team from 14 species. Register five different companions in the Field Guide to unlock the Dawn Trial.

## Play

Download [Lumenwild-Windows.zip](https://github.com/git-pulkit3010/pokemon_windows/releases/latest/download/Lumenwild-Windows.zip), extract the entire ZIP, and run **Lumenwild.exe**. The desktop edition runs offline on 64-bit Windows 10 and 11.

The [offline browser edition](https://github.com/git-pulkit3010/pokemon_windows/releases/latest/download/Lumenwild.html) is a single HTML file. Open it in a current browser. Each edition stores progress in its own profile.

| Key | Action |
| --- | --- |
| Arrows or WASD | Move or navigate |
| Enter, E, or Z | Select, interact, or advance dialogue |
| 1–4 | Choose a battle action |
| J, T, or M | Open the Field Guide, Team, or Valley Map |
| Esc or X | Go back or pause |
| F11 | Toggle full screen |

## Build and test

Build the offline game with Python 3. The prebuilt pixel atlas is included in `assets/`.

```sh
python tools/build.py
```

Open `build/Lumenwild.html` in a browser. To run the automated playthrough, install Playwright and its Chromium runtime.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/playthrough.cjs
```

The test covers starter selection, movement, battles, catches in all three habitats, team management, the Dawn Trial, and save reload.

To create the Windows ZIP, supply the official [Electron 45.5.0 Windows x64 archive](https://github.com/electron/electron/releases/download/v45.5.0/electron-v45.5.0-win32-x64.zip).

```sh
python tools/build.py --windows electron-v45.5.0-win32-x64.zip
```

The output is `build/Lumenwild-Windows.zip`. It includes Electron's license and Chromium's third-party notices.
