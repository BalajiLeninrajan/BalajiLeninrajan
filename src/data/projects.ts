export type LinkKind = "website" | "github" | "npm" | "crates" | "pypi";

export interface ProjectLink {
  kind: LinkKind;
  href: string;
  /** Tooltip. Defaults to the href without its protocol. */
  title?: string;
}

export interface Project {
  name: string;
  stack: string[];
  summary: string;
  /** Shown as icon buttons. The first one is where the whole card links. */
  links: ProjectLink[];
  /**
   * Projects with a scene get an image card on wide screens and art in their
   * row on phones. The slug names its files: src/pages/art/<slug>.astro,
   * src/images/stills/<slug>-*.avif and src/images/thumbs/<slug>.svg.
   */
  scene?: { slug: string; alt: string };
}

const repo = (name: string): ProjectLink => ({
  kind: "github",
  href: `https://github.com/BalajiLeninrajan/${name}`,
});
const site = (subdomain: string): ProjectLink => ({
  kind: "website",
  href: `https://${subdomain}.balajileninrajan.dev`,
});
const npm = (name: string): ProjectLink => ({
  kind: "npm",
  href: `https://www.npmjs.com/package/${name}`,
});

export const projects: Project[] = [
  {
    name: "varchar",
    stack: ["Rust", "WebAssembly", "Preact"],
    summary:
      "A SQL database whose entire state is one UTF-8 string, with every SELECT run as a regex over it.",
    links: [
      site("varchar"),
      { kind: "crates", href: "https://crates.io/crates/varchar-cli" },
      repo("varchar"),
    ],
    scene: {
      slug: "varchar",
      alt: "The database string with a users row matched by a regex",
    },
  },
  {
    name: "cfa-lsp",
    stack: ["C++", "Cforall", "LSP"],
    summary:
      "A language server for Cforall built on a fork of the CFA translator, so hover and go to definition land on the overload the resolver actually picked.",
    links: [repo("cfa-lsp")],
    scene: {
      slug: "cfa-lsp",
      alt: "Hovering a call of an overloaded function shows the overload picked",
    },
  },
  {
    name: "salt",
    stack: ["Rust", "TypeScript", "Cloudflare Workers"],
    summary:
      "A CLI that reads your local coding-agent session logs, counts the profanity in your prompts, and publishes the tally to a shareable link.",
    links: [site("salt"), npm("salt-ai"), repo("salt")],
    scene: {
      slug: "salt",
      alt: "A swear jar holding 1,337 coins, one for each swear at a coding agent",
    },
  },
  {
    name: "epicycle",
    stack: ["TypeScript", "Preact", "WebGPU"],
    summary:
      "Turns any image into one continuous line, then draws it with a chain of spinning circles, like 3Blue1Brown's Fourier series video.",
    links: [site("epicycle"), repo("epicycle")],
    scene: {
      slug: "epicycle",
      alt: "A chain of circles drawing an avocado holding a screen",
    },
  },
  {
    name: "Schmilblick",
    stack: ["TypeScript", "React", "Durable Objects"],
    summary:
      "A multiplayer browser version of the CS343 assignment card game, so you can lose to your friends instead of Peter Buhr.",
    links: [site("schmilblick"), repo("schmilblick")],
    scene: { slug: "schmilblick", alt: "A fan of five card characters" },
  },
  {
    name: "harness racer",
    stack: ["TypeScript", "React", "Ink"],
    summary:
      "Races the coding agents installed on your machine and streams their speed side by side.",
    links: [site("harness-racer"), npm("harness-racer"), repo("harness-racer")],
    scene: {
      slug: "harness-racer",
      alt: "Four coding agents mid-race, each with its speed in tokens per second",
    },
  },
  {
    name: "Skill Issue",
    stack: ["TypeScript", "Cloudflare Workers", "D1"],
    summary:
      "Enter a company and job title and get a parody rejection email 2 to 48 hours later, no application required.",
    links: [site("skill-issue"), repo("skill-issue")],
    scene: {
      slug: "skill-issue",
      alt: "A rejection email from Evil Company Inc. for a job never applied to",
    },
  },
  {
    name: "catppuccin-neu",
    stack: ["CSS", "TypeScript"],
    summary:
      "The CSS-only Catppuccin Mocha design system this site is built on.",
    links: [site("catppuccin-neu"), repo("catppuccin-neu")],
    scene: {
      slug: "catppuccin-neu",
      alt: "A segmented control, buttons, chips and a switch",
    },
  },
  {
    name: "warg-cli",
    stack: ["Python", "uv", "Git"],
    summary:
      "The developer CLI for the WARG autonomy monorepo, which checks out a project and its dependencies with Git sparse-checkout and runs their commands.",
    links: [
      { kind: "pypi", href: "https://pypi.org/project/warg-cli/" },
      {
        kind: "github",
        href: "https://github.com/UWARG/autonomy-monorepo/tree/main/warg_cli",
        title: "github.com/UWARG/autonomy-monorepo",
      },
    ],
  },
  {
    name: "maram",
    stack: ["Rust", "Git", "Zellij"],
    summary:
      "A CLI for git worktree sets, a base branch plus variant branches side by side, each with its own Zellij tab.",
    links: [repo("maram")],
  },
  {
    name: "Linguini",
    stack: ["TypeScript", "Next.js", "tRPC", "PostgreSQL"],
    summary:
      "A timed category word game with friends, with word validation that walks a WordNet hypernym graph in PostgreSQL.",
    links: [repo("linguini")],
  },
];
