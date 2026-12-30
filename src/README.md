# balajileninrajan.dev

An Astro site that builds to static files. The README at the repo root is my GitHub profile, so the site's notes live here.

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # writes dist/
pnpm preview   # serves dist/
pnpm check     # type checks
```

## Where things are

- `data/` has the jobs and projects. Most edits to the site only touch these files.
- `components/` has the page's markup, and `pages/index.astro` puts it together.
- `styles/` has one file per part of the page, listed in `index.css`. They sit on top of [catppuccin-neu](https://catppuccin-neu.balajileninrajan.dev).
- `scripts/` has the browser code.
- `pages/art/` has the project scenes, the animations that play on hover. `scenes/` has the longer code behind some of them.
- `../functions/where.ts` runs on Cloudflare and tells the analytics which region a visitor is in.
- `../build/shrink.ts` runs after the build and removes unused CSS and font glyphs.

## Adding a project

Add it to `data/projects.ts`. That's enough for a plain row. A project with a card also needs a `scene`:

1. Write the animation in `pages/art/<slug>.astro`.
2. Put a 40px icon in `images/thumbs/<slug>.svg`.
3. Run `pnpm dev`, then `pnpm stills <slug>` in another terminal to draw its stills.
