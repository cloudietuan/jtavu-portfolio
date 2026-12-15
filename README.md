# JTAVU portfolio

John Vu's marketing portfolio (UC Berkeley '30, Economics and Data Science): a comic-strip site that opens with a little-house intro, has an interactive companion called Punch, and tells the story of marketing done in person.

**Live site:** https://cloudietuan.github.io/jtavu-portfolio/

## What is on the site

In page order:

- **Intro.** Punch wakes up in his little house, hugging his orangutan plush, and swings a roller blind open to reveal the site. Direct links such as `/#work` skip it.
- **MARKETING hero.** A comic-cover city behind the MARKETING word (CREATOR when MARKETING_ONLY is off), draggable props, the line "Marketing for small businesses." and a live "Right now" status.
- **In-person story** (`src/InPerson.jsx`). Scroll storytelling adapted from landonorris.com, in the comic style:
  - a pinned black panel where two lines slide opposite ways past John's polaroid while his name writes itself
  - a manifesto whose words light up as you scroll
  - a sideways field log of real moments with place stamps (Sunset Nails, the Hinksey survey, Golden Summit, game days, Cal Baseball and Redline, Bayu Consulting), each linking to its own page
  - hand-drawn route lines that draw themselves behind the scenes
  - a scrolling strip of the places he works with, and numbers that count up
- **Work.** Sunset Nails, Bayu Consulting and JTAVU Apparel, with a four-panel comic story for each.
- **Services.** Brand and websites, content and social, outreach and partnerships.
- **Experience.** Two doors, On the clock and Off the clock. Every item has its own comic page at `#/a/<slug>`, and there is a printable résumé at `#/resume`.
- **Hall of Fame.** Real awards and certificates in taped frames.
- **About and contact.** A message from John, and jtavu3@gmail.com.

Extras: a jump menu (press K), an animated pixel cursor, comic sound-effect pops, and smooth scrolling.

## How it is built

- React 19 and Vite. Styles are in `src/styles.css` and `src/comic.css`.
- Scroll animation uses GSAP (ScrollTrigger, SplitText) and Lenis, the same tools landonorris.com uses. Phones pin fewer sections, and everything respects the reduced-motion setting.
- Punch is a jointed SVG puppet (`src/punchRig.js`, poses in `src/punchPoses.js`, drawn by `src/PunchSprite.jsx`). His behaviour (terrain, routines, physics, his plush) lives in the `src/punch*.js` files. Credits for his likeness: `CREDITS.md`.
- All content comes from `src/experience.js`, `src/projects.js` and `src/hall.js`. Nothing on the site is invented.

## Deploying the live site

The live site is served by GitHub Pages from the `gh-pages` branch, which holds a bundle with relative paths. `tools/package-preview.py` builds that bundle (it expects the folder layout of the machine it was written on, so adjust the paths at the top). Copy the output over a checkout of `gh-pages` and push.

## Demos

`demos/in-person-lab/` is the standalone test page where the in-person story was designed. It also holds three ideas not yet on the site: a loading counter, a pop-art lens over the hero photo, and a cursor that labels what a click does. Serve the folder with any static server to view it.

## History

`AGENTS.md` is the full design log: every decision, in date order, from the first canvas to the in-person story. `design-qa.md` records verification.

## Run locally

Requires Node.js 22 or later and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4175
```

Open http://127.0.0.1:4175/. The root opens the introduction; `/#top` opens Creator directly and `/#work` opens selected work.

## Build and verify

```sh
npm run build
npm test
```

Build first: the packaging tests check the generated output. The build compiles the preserved introduction, builds the portfolio into `dist/client`, and prepares the worker in `dist/server`. Generated output and dependencies are excluded from Git.

## Character interactions

Use the Punch header button for controls. Drag him to pick him up (he dangles) and let go to drop him onto the surface below. Quick tricks include Hop, Zoomies, Take a bow and Backflip; every third tap on him is a backflip too. His orangutan plush lives on the page: he hugs it, carries it around and sits by it glancing back, and if you drag it somewhere he goes to find it. Additional actions include a project guide, ball play, camera framing, ladder, rope swing, and helping reveal a real project addition.

By default he lives on the page: he stands on headings, project images and canvas props, rides them as you scroll, strolls, hops between surfaces, follows a nearby cursor, visits a project you linger on, and naps when you go idle. If his surface scrolls away he waits in the corner dock and hops back on once the page is quiet. "Keep Punch in his corner" in his panel restores the earlier dock-only behavior. Direct interaction interrupts performances; pause, nap, keyboard controls, and reduced-motion preferences remain available.

These are authored character behaviors, not an AI or self-learning system. The character’s animation and broader playground experience remain in development. See `AGENTS.md` for current design constraints and `design-qa.md` for verification history.

## Project structure

- `src/`: portfolio, character renderer, behavior, and controls.
- `homepage-src/`: the introduction (Punch's little house); built into `public/homepage/`.
- `public/`: portfolio artwork and character assets.
- `tests/`: movement, safety, timing, and hosting checks.
- `demos/`, `tools/`: the in-person demo page and the script that builds the live-site bundle.
- `worker/`, `scripts/`, `.openai/`: existing hosting package support.

Pushing to `main` does not change the live site or jtavu.com; the live site updates only when `gh-pages` is pushed. Character and third-party artwork retain their respective owners’ rights.
