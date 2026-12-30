// Sends PostHog events without its SDK, which was bigger than the rest of the
// page put together. The names and values match what the SDK sent, so old and
// new events chart together. Autocapture and web vitals went with the SDK;
// heatmap.ts sends the heatmaps.
import { browser, looksLikeBot } from "./user-agent";

const ENDPOINT = "https://us.i.posthog.com/e/";
const TOKEN = "phc_zSX6drBG3mEQYboqHpWNu9L7AW3ZzRPhFGoS68asCHQz";

type Properties = Record<string, unknown>;

const referrer = document.referrer;
const pageviewId = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

/** The campaign a visit came from, such as ?utm_source=newsletter. */
const campaign = Object.fromEntries(
  [...new URLSearchParams(location.search)].filter(([name]) => /^utm_|clid$/.test(name)),
);

const visit = {
  // PostHog's cookieless mode. Its servers swap this ID for a daily hash made
  // from the host, IP address and user agent.
  distinct_id: "$posthog_cookieless",
  $cookieless_mode: true,
  $device_id: null,
  $lib: "web",
  $pageview_id: pageviewId,
  $raw_user_agent: navigator.userAgent,
  ...browser(navigator.userAgent),
  $browser_language: navigator.language,
  $timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  $host: location.host,
  $pathname: location.pathname,
  $referrer: referrer || "$direct",
  $referring_domain: referrer ? new URL(referrer).host : "$direct",
  $screen_width: screen.width,
  $screen_height: screen.height,
  title: document.title,
  ...campaign,
};

export function capture(event: string, properties?: Properties) {
  if (looksLikeBot()) return;
  const body = {
    token: TOKEN,
    event,
    timestamp: new Date().toISOString(),
    properties: {
      ...visit,
      $current_url: location.href,
      $viewport_width: innerWidth,
      $viewport_height: innerHeight,
      ...properties,
    },
  };
  // A beacon outlives the page, so a click that leaves still counts.
  navigator.sendBeacon(ENDPOINT, JSON.stringify(body));
}

// The pageview waits for the visitor's region (functions/where.ts), so that it
// carries it. Leaving first sends the pageview without one.
let pageviewSent = false;
function capturePageview() {
  if (pageviewSent) return;
  pageviewSent = true;
  capture("$pageview");
}

async function start() {
  if (looksLikeBot()) return;
  try {
    const response = await fetch("/where", { signal: AbortSignal.timeout(3000) });
    Object.assign(visit, await response.json());
  } catch {
    // `astro dev` has no /where, and a slow answer isn't worth waiting for.
  }
  capturePageview();
}
if (document.readyState === "complete") start();
else addEventListener("load", start);

let deepestScroll = scrollY;
addEventListener("scroll", () => (deepestScroll = Math.max(deepestScroll, scrollY)), {
  passive: true,
});

// PostHog works out bounces, time on page and scroll depth from this.
addEventListener("pagehide", () => {
  capturePageview();
  // "Scroll" is how far the top of the window got, "content" the bottom.
  const { scrollHeight } = document.documentElement;
  const share = (part: number, whole: number) => (whole <= 1 ? 1 : Math.min(1, part / whole));
  const depth = (name: string, y: number) => ({
    [`$prev_pageview_${name}_scroll`]: Math.ceil(y),
    [`$prev_pageview_${name}_scroll_percentage`]: share(y, scrollHeight - innerHeight),
    [`$prev_pageview_${name}_content`]: Math.ceil(y + innerHeight),
    [`$prev_pageview_${name}_content_percentage`]: share(y + innerHeight, scrollHeight),
  });
  capture("$pageleave", {
    $prev_pageview_id: pageviewId,
    $prev_pageview_pathname: location.pathname,
    $prev_pageview_duration: performance.now() / 1000,
    ...depth("last", scrollY),
    ...depth("max", deepestScroll),
  });
});

function trackLink(e: MouseEvent) {
  const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
  if (!link) return;

  if (link.hasAttribute("download")) {
    capture("download_resume");
  } else if (link.closest(".hero-actions")) {
    capture("outbound_link", {
      destination: link.getAttribute("aria-label")!.toLowerCase(),
      location: "hero",
    });
  } else if (link.dataset.track) {
    capture("open_project", {
      project: link.closest<HTMLElement>("[data-project]")!.dataset.project!,
      link: link.dataset.track,
    });
  }
}

document.addEventListener("click", trackLink);
// Middle clicks fire auxclick, not click.
document.addEventListener("auxclick", (e) => {
  if (e.button === 1) trackLink(e);
});
