// Reads the browser and system from a user agent, using PostHog's names for
// them. The first match wins, so Edge comes before Chrome, whose name it also
// carries, and Chrome comes before Safari for the same reason.
const BROWSERS: [name: string, version: RegExp][] = [
  ["Microsoft Edge", /Edg(?:e|A|iOS)?\/(\d+)/],
  ["Opera", /OPR\/(\d+)/],
  ["Samsung Internet", /SamsungBrowser\/(\d+)/],
  ["Chrome iOS", /CriOS\/(\d+)/],
  ["Firefox iOS", /FxiOS\/(\d+)/],
  ["Chrome", /Chrome\/(\d+)/],
  ["Firefox", /Firefox\/(\d+)/],
  ["Mobile Safari", /Version\/([\d.]+).*Mobile.*Safari/],
  ["Safari", /Version\/([\d.]+).*Safari/],
];

const SYSTEMS: [name: string, pattern: RegExp][] = [
  ["iOS", /iPhone|iPad|iPod/],
  ["Android", /Android/],
  ["Windows", /Windows/],
  ["Mac OS X", /Mac OS X/],
  ["Chrome OS", /CrOS/],
  ["Linux", /Linux/],
];

function deviceType(ua: string) {
  if (/iPad/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) return "Tablet";
  return /Mobi/.test(ua) ? "Mobile" : "Desktop";
}

export function browser(ua: string) {
  const [name, version] = BROWSERS.find(([, pattern]) => pattern.test(ua)) ?? [];
  return {
    $browser: name,
    $browser_version: version && parseFloat(version.exec(ua)![1]),
    $os: SYSTEMS.find(([, pattern]) => pattern.test(ua))?.[0],
    $device_type: deviceType(ua),
  };
}

export const looksLikeBot = () =>
  navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent);
