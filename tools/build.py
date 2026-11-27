"""Packs the extension into dist/start-tab-<version>.zip, ready to upload
to the Chrome Web Store, Edge Add-ons and Firefox Add-ons.

Only the files the extension needs go in: no README, screenshots,
personal data or tools. Run from anywhere:  python tools/build.py
"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INCLUDE_FILES = ['manifest.json', 'index.html', 'LICENSE.md']
INCLUDE_DIRS = ['css', 'js', 'icons', '_locales']


def main():
    manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    for size, path in manifest.get('icons', {}).items():
        if not (ROOT / path).exists():
            raise SystemExit(f'missing icon {path}: run python tools/make_icons.py')

    files = [ROOT / f for f in INCLUDE_FILES]
    for d in INCLUDE_DIRS:
        files += sorted(p for p in (ROOT / d).rglob('*') if p.is_file())

    out = ROOT / 'dist' / f"start-tab-{manifest['version']}.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f, f.relative_to(ROOT).as_posix())  # forward slashes, as the stores expect

    size = out.stat().st_size / 1024
    print(f'{out.relative_to(ROOT)}  ({len(files)} files, {size:.0f} KB)')


if __name__ == '__main__':
    main()
