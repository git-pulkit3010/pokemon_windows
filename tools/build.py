"""Make a single offline HTML file, and optionally a portable Windows ZIP."""
import argparse
import base64
import json
import shutil
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
VERSION = "1.0.0"


def data_url(path):
    return "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def make_html(target):
    source = ROOT / "src"
    html = (source / "index.html").read_text(encoding="utf-8")
    replacements = {
        "SPRITES": data_url(ROOT / "assets" / "creatures.png"),
        "ICON": data_url(ROOT / "assets" / "icon.png"),
        "CSS": (source / "style.css").read_text(encoding="utf-8"),
        "JS": "\n".join((source / f"{name}.js").read_text(encoding="utf-8") for name in ("data", "art", "game", "screens")),
    }
    for key, value in replacements.items():
        html = html.replace("{{" + key + "}}", value)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")


def make_app(target, html):
    target.mkdir(parents=True, exist_ok=True)
    spec = {
        "name": "lumenwild", "productName": "Lumenwild", "version": VERSION,
        "description": "An original creature-catching RPG", "main": "main.js",
    }
    (target / "package.json").write_text(json.dumps(spec, indent=2) + "\n", encoding="utf-8")
    shutil.copy2(ROOT / "src" / "main.js", target / "main.js")
    shutil.copy2(ROOT / "assets" / "icon.png", target / "icon.png")
    shutil.copy2(ROOT / "assets" / "icon.ico", target / "icon.ico")
    shutil.copy2(html, target / "index.html")


def add_zip_info(output, name, data, compression):
    entry = ZipInfo(name)
    entry.compress_type = compression
    output.writestr(entry, data)


def make_zip(runtime, app, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix(".zip.tmp")
    with ZipFile(runtime) as source, ZipFile(temp, "w", compression=ZIP_DEFLATED, compresslevel=5) as result:
        if "electron.exe" not in source.namelist():
            raise RuntimeError("Expected an official Windows Electron distribution")
        for file in source.infolist():
            if file.is_dir() or file.filename == "resources/default_app.asar":
                continue
            name = "Lumenwild.exe" if file.filename == "electron.exe" else file.filename
            add_zip_info(result, "Lumenwild/" + name, source.read(file), file.compress_type)
        for path in sorted(app.iterdir()):
            result.write(path, "Lumenwild/resources/app/" + path.name)
        for name in ("README.txt", "THIRD-PARTY-NOTICES.txt"):
            path = ROOT / name
            if path.exists():
                result.write(path, "Lumenwild/" + name)
    temp.replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, default=BUILD / "Lumenwild.html")
    parser.add_argument("--windows", type=Path, help="Official electron win32-x64 ZIP")
    parser.add_argument("--output", type=Path, default=BUILD / "Lumenwild-Windows.zip")
    args = parser.parse_args()
    make_html(args.html)
    make_app(BUILD / "app", args.html)
    if args.windows:
        make_zip(args.windows, BUILD / "app", args.output)
        print(args.output, args.output.stat().st_size, "bytes")
