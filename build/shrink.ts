// The last build step. Once Astro has written the pages, it looks at what they
// really use and drops the rest: CSS rules no element matches, and font glyphs
// no page shows. Neither can be known before the HTML exists. `astro dev`
// skips this and serves everything in full. It also holds the page's script
// back until the first paint.
import { createHash } from "node:crypto";
import { glob, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { transform } from "esbuild";
import { PurgeCSS } from "purgecss";
import subsetFont from "subset-font";

const STYLE = /<style>([\s\S]*?)<\/style>/g;

const TAG = /<([a-z][\w-]*)((?:\s+[^\s=>"']+(?:="[^"]*")?)*)\s*\/?>/gi;
const ATTRIBUTE = /([^\s=>"']+)(?:="([^"]*)")?/g;

/**
 * The tags, classes and attributes a page contains. PurgeCSS's own extractor
 * takes every word in the file, so an <input> would keep the .input recipe.
 */
function extractFromHtml(html: string) {
  const tags = new Set<string>();
  const classes = new Set<string>();
  const ids = new Set<string>();
  const names = new Set<string>();
  const values = new Set<string>();
  for (const [, tag, attributes] of html.matchAll(TAG)) {
    tags.add(tag);
    for (const [, name, value = ""] of attributes.matchAll(ATTRIBUTE)) {
      names.add(name);
      values.add(value);
      if (name === "class") value.split(/\s+/).forEach((c) => classes.add(c));
      if (name === "id") ids.add(value);
    }
  }
  return {
    tags: [...tags],
    classes: [...classes],
    ids: [...ids],
    attributes: { names: [...names], values: [...values] },
    undetermined: [],
  };
}

/** The classes, attributes and tags that scripts add to a page. */
async function readScriptAdditions() {
  const files = await Array.fromAsync(glob("src/{scripts,scenes}/**/*.ts"));
  const source = (await Promise.all(files.map((file) => readFile(file, "utf8")))).join("\n");
  const added = source.matchAll(/(?:classList\.add|createElement|setAttribute)\("([\w-]+)"/g);
  const datasets = source.matchAll(/dataset\.(\w+) = /g);
  return {
    selectors: Array.from(added, (match) => match[1]),
    attributes: Array.from(datasets, (match) => `data-${match[1]}`),
    variables: source.match(/--[\w-]+/g) ?? [],
  };
}
type ScriptAdditions = Awaited<ReturnType<typeof readScriptAdditions>>;

async function purge(css: string, page: string, scripts: ScriptAdditions) {
  const html = page.replace(STYLE, "");
  const purgeOnce = async (raw: string) => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: html, extension: "html" }],
      css: [{ raw }],
      extractors: [{ extensions: ["html"], extractor: extractFromHtml }],
      keyframes: true,
      variables: true,
      dynamicAttributes: scripts.attributes,
      safelist: {
        standard: scripts.selectors,
        variables: [...scripts.variables, ...(html.match(/--[\w-]+/g) ?? [])],
      },
    });
    return result.css;
  };
  // The second pass drops the variables only the first pass's rules used.
  const purged = await purgeOnce(await purgeOnce(css));
  const { code } = await transform(purged, { loader: "css", minify: true });
  return code.trim();
}

/**
 * Starts a page's inline script just after the first paint. The browser would
 * otherwise run it first, and the page showed up about 100ms later on a phone.
 */
function runAfterFirstPaint(page: string) {
  return page.replace(
    /<script type="module">([\s\S]*?)<\/script>/g,
    (_, code: string) =>
      `<script type="module">requestAnimationFrame(()=>setTimeout(()=>{${code}}))</script>`,
  );
}

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"' };

/** The text in some HTML, without its tags. */
function textOf(html: string) {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (entity, name: string) => ENTITIES[name] ?? entity);
}

/** Every character the pages can show. */
function shownCharacters(pages: string[]) {
  const text = textOf(pages.join(""));
  // The styles set some labels in capitals the HTML doesn't contain, and CSS
  // counters and text-overflow draw the digits and the ellipsis.
  return [...new Set(`${text}${text.toUpperCase()}0123456789…`)].join("");
}

// What browsers turn on by themselves, plus tabular numbers, which the styles
// ask for. Inter's many alternate letterforms are a fifth of its size.
const FONT_FEATURES = ["calt", "ccmp", "kern", "liga", "locl", "mark", "mkmk", "tnum"];

/**
 * Writes a copy of a font with only these characters and returns its name.
 * `axes` pins or narrows the font's other axes.
 */
async function shrinkFont(
  assets: string,
  name: string,
  characters: string,
  axes: Record<string, number> = {},
) {
  const font = await subsetFont(await readFile(join(assets, name)), characters, {
    targetFormat: "woff2",
    variationAxes: { wght: { min: 400, max: 800 }, ...axes },
    keepFeatures: FONT_FEATURES,
  });
  const hash = createHash("sha256").update(font).digest("hex").slice(0, 8);
  const newName = name.replace(/\.[^.]+\.woff2$/, `.${hash}.woff2`);
  await writeFile(join(assets, newName), font);
  return newName;
}

/**
 * Inter has a separate drawing for large text, and carrying both was two
 * fifths of the font. On the site only the h1 is large, so it gets those few
 * letters in the page itself, as the "Inter Display" that intro.css asks for,
 * and the site's Inter stays at 16, the middle of its 14 to 18px text.
 */
async function addHeadingFont(page: string, inter: Buffer) {
  const [heading] = page.match(/<h1[\s\S]*?<\/h1>/) ?? [];
  if (!heading) throw new Error("shrink: the page has no <h1> to make a font for");
  const font = await subsetFont(inter, textOf(heading), {
    targetFormat: "woff2",
    variationAxes: { wght: 700, opsz: 32 },
    keepFeatures: FONT_FEATURES,
  });
  const url = `data:font/woff2;base64,${font.toString("base64")}`;
  const face = `@font-face{font-family:"Inter Display";src:url(${url}) format("woff2");font-weight:700}`;
  return page.replace("<style>", () => `<style>${face}`);
}

export default function shrink(): AstroIntegration {
  return {
    name: "shrink",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const assets = join(dist, "_astro");
        const paths = await Array.fromAsync(glob(join(dist, "**/*.html")));
        const pages = await Promise.all(paths.map((path) => readFile(path, "utf8")));

        // The scenes share one set of fonts and the site has its own, so a
        // visitor who never plays a scene doesn't download its glyphs.
        const isScene = (i: number) => paths[i].startsWith(join(dist, "art"));
        const indexes = [...pages.keys()];
        const groups = [indexes.filter(isScene), indexes.filter((i) => !isScene(i))];
        const fonts = await Array.fromAsync(glob("*.woff2", { cwd: assets }));
        for (const group of groups) {
          const characters = shownCharacters(group.map((i) => pages[i]));
          for (const font of fonts) {
            if (!group.some((i) => pages[i].includes(font))) continue;
            const isSiteInter = group === groups[1] && font.startsWith("inter");
            const axes: Record<string, number> = isSiteInter ? { opsz: 16 } : {};
            const newName = await shrinkFont(assets, font, characters, axes);
            for (const i of group) pages[i] = pages[i].replaceAll(font, newName);
            if (!isSiteInter) continue;
            const inter = await readFile(join(assets, font));
            for (const i of group) pages[i] = await addHeadingFont(pages[i], inter);
          }
        }
        await Promise.all(fonts.map((font) => rm(join(assets, font))));

        // Not the scenes, whose scripts draw their first frame.
        for (const i of groups[1]) pages[i] = runAfterFirstPaint(pages[i]);

        const scripts = await readScriptAdditions();
        await Promise.all(
          pages.map(async (page, i) => {
            const styles = [...page.matchAll(STYLE)].map((match) => match[1]);
            const shrunk = await Promise.all(styles.map((css) => purge(css, page, scripts)));
            await writeFile(
              paths[i],
              page.replace(STYLE, () => `<style>${shrunk.shift()}</style>`),
            );
          }),
        );
        logger.info(`${pages.length} pages`);
      },
    },
  };
}
