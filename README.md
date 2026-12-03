# Start Tab

<p align="right">🇺🇸 English · <a href="README.pt-BR.md">🇧🇷 Português</a></p>

**Your new tab, organized your way.**

Start Tab is a new-tab page for your browser where you create your own categories (Studies, Work, Fun, whatever makes sense to you) and keep the links you use inside each one. Nothing comes preset: the page starts empty and becomes whatever you need.

<p align="center">
  <img src="docs/screenshots/vidro-escuro.jpg" width="49%" alt="Glass style, dark theme" />
  <img src="docs/screenshots/vidro-claro.jpg" width="49%" alt="Glass style, light theme" />
</p>

> 💡 **Original idea by [@SrSmithsm](https://github.com/SrSmithsm).**
> The project came from a personal pain: browser bookmarks kept turning into a mess of links and scattered folders.
> The code was written with **[Claude Code](https://claude.com/claude-code)** (Anthropic), following the author's ideas, direction and design decisions.

---

## Why it exists

Bookmark bars grow until nobody can find anything. Start Tab replaces that with a calm screen showing your categories. One click opens a category, another opens the site. You can also type a link's name in the search box and jump straight to it.

## Features

### Organization
- **Your own categories and links.** Create, edit, drag to reorder, and delete with "Undo".
- **Custom icons** (28 icons drawn for the project), 11 colors, and the option to use **your own image** as the icon or as the **card background**.
- **Site icons** load automatically. When a site has no icon, a colored initial appears instead.
- **Search that also finds your links.** Type "you", press ↓ and Enter opens YouTube. Pressing Enter right away searches the web (Brave, Google, DuckDuckGo or Bing).
- **Keyboard shortcuts:**
  - `/` focuses the search;
  - `1` to `9` open categories;
  - `Esc` goes back to the home screen.

### Appearance
- **4 styles:**
  - **Glass**, inspired by Liquid Glass;
  - **Minimal**;
  - **Classic**, the look of the first version;
  - **Vibrant**.
- **3 themes:** Dark, Light and Paper (off-white).
- **Accent color:** 8 presets and up to 3 custom colors.
- **Light direction:** a map with a draggable dot sets where the light comes from. Highlights, edges and shadows follow it.
- **Fonts:** 6 options for the greeting and 6 for the clock and date, including a retro pixel font and a digital LED one.
- **Wallpaper:** image or video, from a file or a direct link, with dim and blur controls.
- **Profile photo:** next to the greeting or tucked into a corner of the screen.
- **Adjustable opacity** for the settings panel.
- **Christmas mode** (December 1 to January 6): snow that piles up on the page, a shovel to clear it and a bell tune.

<p align="center">
  <img src="docs/screenshots/papel-de-parede.jpg" width="49%" alt="Glass over a wallpaper" />
  <img src="docs/screenshots/classico.jpg" width="49%" alt="Classic style" />
</p>

### Layout editor
In **Settings → Layout → Edit layout**, every part of the home page becomes a free piece:
- **The pieces:** photo, greeting, clock and date, search, and categories.
- **Move:** drag any piece anywhere. Guide lines appear when it lines up with the edges or the center of another piece, or with the middle of the screen, and it snaps into place.
- **Resize:** use the edges and corners.
- **Fine-tune with the keyboard:**
  - arrow keys move (hold Shift to move faster);
  - `+` and `−` change the size;
  - `[` and `]` change the width.
- **Hide:** the eye icon hides what you don't use.
- **Per style:** each style keeps its own layout. If you prefer, one option uses the same layout in every style.

<p align="center"><img src="docs/screenshots/editor-layout.jpg" width="70%" alt="Layout editor" /></p>

### Your data
- **No account:** everything stays in your browser. There is no sign-up and no server.
- **Backup:** export and import a JSON file with your categories, links, images and preferences. The wallpaper file is not included.
- **Languages:** English and Portuguese.

## Installation

### As an extension (recommended), in Brave, Chrome or Edge
1. Download the project: **Code → Download ZIP** and unzip it, or use `git clone`.
2. Open `brave://extensions` (or `chrome://extensions`, or `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that has `manifest.json` **directly inside it**. Windows often extracts to `start-tab-main\start-tab-main`: choose the inner folder, or you'll see "Manifest file is missing or unreadable".
5. Open a new tab.

### Just to try it
Open `index.html` in your browser. To run it with a local server:

```bash
python -m http.server 5173
```

Then go to `http://localhost:5173`.

## Project structure

```
index.html          the whole page (home, category, dialogs, settings)
manifest.json       turns the folder into a new-tab extension (Manifest V3)
css/style.css       base: themes, components, layout editor
css/templates.css   the Glass, Classic and Vibrant styles
js/i18n.js          every text, in Portuguese and English
js/icons.js         icons, category colors and accent colors
js/store.js         the data: one object, saved in the browser, ready for sync later
js/ui.js            dialogs, menus, toasts, site icons, drag and animations
js/layout.js        layout editor and profile photo
js/wallpaper.js     wallpaper (image or video, stored in IndexedDB)
js/background.js    background particles
js/christmas.js     modo natalino / Christmas mode
js/app.js           screens, routes, search, settings
icons/              the extension icons (made by tools/make_icons.py)
_locales/           the extension name and description in each language
tools/build.py      packs the extension into dist/start-tab-<version>.zip for the stores
store/              store texts, screenshots and promo image
```

Built with plain HTML, CSS and JavaScript: no frameworks, no build step, no dependencies.

## Privacy
Full policy: [PRIVACY.md](PRIVACY.md).

- **Your data:** categories, links and preferences stay in your browser's local storage.
- **Site icons:** come from Google's public favicon service, which only receives the site's domain.
- **Fonts:** are loaded from Google Fonts.

## Roadmap
- Publish on the extension stores (Chrome Web Store, Edge and Firefox).
- Optional account with sync across computers.
- Import browser bookmarks.
- Move to TypeScript with Vite.

## Support the project
Start Tab is free. If it helps you, consider supporting it: **[☕ ko-fi.com/srsmithsm](https://ko-fi.com/srsmithsm)**. The link is also in the app's settings.

## License
© 2026 SrSmithsm. Released under the **[PolyForm Noncommercial 1.0.0](LICENSE.md)** license.

- ✅ **You may:** use, study, modify and share it for **personal, study, research or hobby** purposes, and in schools, nonprofits and public institutions.
- ❌ **You may not:** use it for **commercial purposes**, such as selling Start Tab, charging for a modified version or using it inside a paid product.
- 💼 **At work:** any individual may use Start Tab for themselves at work or while freelancing. Selling it, or a company deploying it to its staff, needs a separate license. See the [additional permission](LICENSE.md#additional-permission-personal-use-at-work).
- 📌 **When sharing** the code or a modified version, keep the copyright notice and the license.

Want to use it commercially? Contact the author on [GitHub](https://github.com/SrSmithsm).

---

<sub>Idea, concept and direction: <a href="https://github.com/SrSmithsm">@SrSmithsm</a> · Built with <a href="https://claude.com/claude-code">Claude Code</a></sub>
