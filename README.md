
# 2026

Your best moments of the year uploaded as Christmas tree ornaments. Add them, move them around, give them titles, put a song on, and download or share a short video of the result.

Your photos never leave your browser as there is no server, no account, and no upload.

**[Open it](https://olemali.github.io/2026/)**

<img src="./docs/tree.gif" width="480" alt="The tree makes one full turn and changes its style four times" />

## Install

```bash
git clone https://github.com/OleMali/2026.git
cd 2026
npm install
npm run dev
```

- The tree: [localhost:5173](http://localhost:5173)
- The library: [localhost:5173/library](http://localhost:5173/library)

## What you can do

### Add your memories

- **Add photos and videos.** On an empty tree, press any ball. Later, press the plus in the toolbar, then the square at the bottom left. A phone opens your gallery. On a computer, choose files from a folder, or drop them anywhere on the page. Each one gets its own ball, up to 100. The balls resize and spread out to fit. A chip under the title counts them as they are added.
- **Come back later.** Your photos, titles, tree style, and song are still there after a reload, in the same browser.

### Play with the balls

- **Open a ball.** Click or tap it. It grows, comes forward, and turns a little. Click elsewhere or press Escape to put it back.
- **Give it a title.** Open a ball and type next to it, up to 32 characters. Double-click or double-tap to select the whole title and write a new one. It curves around the ball in Foil, sits in rows under it in Kilim and Pixel, and follows the hexagon in Geometric: down one side and up the next. It stays visible under the ball on the tree. The letters are the same size on every ball, so a very long title can end in “…” there. On a phone, the photo and its title move to the middle of the space above the keyboard while you type.
- **Spin it.** Open it, then drag it left or right. The picture is on both sides, and the ball always comes to rest facing you.
- **Hang it somewhere else.** Without opening it, drag a ball anywhere on the tree. It stays where you let go, in front of any ball already there. Hold it past the side and the tree turns, so you can reach the back.

Open a ball and press the three dots next to its title for the rest:

- **Change the photo.** Press the plus and pick another one.
- **Swap two photos.** Press the arrows, then tap another ball. Or drag from the arrows straight to it.
- **Delete it.** Press the bin. The ball goes too.

To start over, press the broom at the top right, then Proceed. The photos crumble into dust that drifts up to the star. Or press Ctrl+A or ⌘A to select every ball, then press Delete all.

### Change the tree

- **Turn it.** Drag anywhere that isn't a ball, or swipe sideways on a touchpad. It keeps the speed you let go with.
- **Look closer.** On a touch screen, spread two fingers on the tree or on an open photo. Then drag with one finger to look around, like scrolling. Pinch back to see the whole tree again.
- **Pick a style.** Foil, Kilim, Pixel, or Geometric. Each has its own colors, pattern, shape of ball, and star on top. Your photos stay where they are.

### Put a song on

- **Stop and restart.** The record in the toolbar spins while music plays. The song repeats until you press it. Press it again to start the song over.
- **Choose your own.** Pressing the record also opens a panel at the bottom left. Paste any Spotify link there and press Add.
- **Use your own file.** In the same panel, press Add own music file and pick an audio file of up to 10 minutes. It plays instead of Spotify, stays in your browser like your photos, and is heard in the video you download.

### Keep it and share it

- **Download it.** You get a 20-second MP4 of one full turn, with "My 2026" above the tree. You see it before you save it. On an iPhone, choose Save Video to put it in Photos. The titles of the balls are in it too, and the first seconds of your own song if you added one.
- **Share it.** WhatsApp, Instagram, X, and Bluesky get the video itself, signed “Created in 2026 in your memories” with a link to the site. On a phone, the share sheet opens and you pick the app there. On a computer, the video is saved and the app opens, so you add the video to your post. The signature is copied too, for apps that leave it out. Copy link copies the address of the site. Embed copies the code that shows the site on another page.

## Structure

```
docs/                 Pictures for this README
index.html            The tree
library.html          The library
src/
  tokens/             Colors, spacing, typography, corners. Start here to restyle.
  components/         Buttons, tabs, glass. They know nothing about trees.
  features/
    tree/             The 3D scene: styles, balls, garland, snow, camera
    ornaments/        Photos: adding, storing, swapping, deleting
    music/            Spotify player, link parsing, and your own song
    export/           The MP4: preview, share, and download
    analytics/        The cookie question, and what is counted after a yes
  pages/              Puts features together. One folder per HTML page.
  assets/             icons/, logo/, illustrations/
  lib/                Small helpers with no opinion
```

Imports go one way: `pages → features → components → tokens`. A component never imports a feature.

## Principles

**One source of truth.** The library reads the real files. Token values come from `primitives.css`, and the code you see under a component is the code that renders the preview. Documentation you have to update by hand is documentation that's wrong.

**Components read semantic tokens, never primitives.** `--action-bg`, not `--color-gray-0`. That's what lets each tree bring its own theme.

**The CSS owns the layout, the camera follows.** The tree fits whatever space the header and toolbar leave free. Make the title three times bigger and nothing overlaps.

**Nothing re-renders per frame.** Rotation, spin, and ball positions live outside React. Snow and lights move on the GPU.

**The finger is in charge.** Dragging tracks 1:1. A spinning tree stops when you touch it. A photo you drop in the wrong place goes back where it came from.

**Accessible is part of done.** Touch targets are 44px. Reduced motion stops the snow and calms the lights. Every photo can be moved and deleted from the keyboard.

The interaction rules come from [Emil Kowalski's skills](https://github.com/emilkowalski/skills), mainly `emil-design-eng`, `gestures`, `mobile-native`, and `apple-design`.

## Make it yours

### Change the look

Colors, spacing, and type live in `src/tokens/primitives.css`. Each tree picks its colors in `src/tokens/themes.css`. The app, the 3D scene, and the library all read from there.

### Add a component

```
src/components/Badge/
  Badge.tsx
  Badge.module.css
  Badge.demo.tsx      Shows up in the library on its own
  index.ts
```

### Add a tree

Create it in `src/features/tree/styles/`, add it to the list in `index.ts`, and give it a block in `src/tokens/themes.css`. The list is also the order in the toolbar. Keep it inside the cone described in `envelope.ts`, because that's where the balls hang.

### Add an icon, logo, or illustration

Drop the file into `src/assets/`. Icons are SVGs that use `currentColor`.

### Update the cover

Take a screenshot of a tree, then:

```bash
npm run thumbnail -- foil.png kilim.png pixel.png geometric.png
```

## Good to know

- **A link opens an empty tree.** Your photos stay in your browser, so to show someone your own tree, send the video.
- **Spotify songs aren't in the video.** Spotify's player doesn't let a page record its music. Your own audio file is.
- **The video needs a browser that can encode it.** If yours can't, the app says so.
- **Music starts with the page, if your browser allows it.** Most block sound until your first tap or key press, and it starts then.
- **Spotify decides how much you hear.** Without being logged in to Spotify, you usually get a preview.
- **The glass bends light in Chrome and Edge.** Safari and Firefox can't do that yet, so they get a blur.
- **HEIC photos open in Safari.** Most other browsers can't read them, and the app tells you when that happens.
- **Spotify loads with the page.** Its player may set its own cookies.
- **Google Analytics loads only if you accept it.** See [what is counted](#what-is-counted).

## What is counted

The site asks first. If you decline, or don't answer, Google Analytics never loads. You can change your answer with Cookies at the top left.

If you accept, it counts:

- **Visits.** New and returning visitors, their country, device, and browser, and the site they came from.
- **What people do.** Opening the gallery, how many photos and videos were added, picking a style, changing the music, making, saving, and sharing a video, and deleting everything.
- **Where people get stuck.** Files that don't open, videos that fail or are cancelled, a slow tree, errors, and many quick taps on one spot.

It never gets your photos, videos, titles, file names, or songs. Ads features are off.

Your own copy counts nothing until you put your Google Analytics ID and your address in `analytics` in `src/pages/home/content.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app |
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds to `dist/`. Works on any static host, GitHub Pages included |
| `npm run thumbnail` | Makes the pixelated cover |

## Built with

[React](https://react.dev), [three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs), [Base UI](https://base-ui.com), [Zustand](https://zustand.docs.pmnd.rs), [Mediabunny](https://mediabunny.dev) with its AAC encoder (MPL-2.0, contains [FFmpeg](https://ffmpeg.org) under LGPL-2.1), and [Vite](https://vite.dev). Icons are from [Phosphor](https://phosphoricons.com), bold weight (MIT). Titles are set in [Inter](https://rsms.me/inter/) (OFL), the credit in [Caveat](https://github.com/googlefonts/caveat) (OFL).

## Author and license

Designed and built by [Sasha Malinovska](https://sashamalinovska.com).

[MIT](./LICENSE): use it, change it, and share it, but keep the copyright notice.
If you publish your own version, please also keep a visible credit:
"Based on 2026 by Sasha Malinovska", linked to this repository.
