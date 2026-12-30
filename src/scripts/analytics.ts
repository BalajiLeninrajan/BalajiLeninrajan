// PostHog autocaptures clicks already; these three events name the links
// worth charting. The SDK is bigger than the rest of the page put together,
// so it loads once the page is idle, or at the first tracked click.
type PostHog = typeof import("./posthog").default;

let sdk: Promise<PostHog | undefined> | undefined;
const loadSdk = () =>
  (sdk ??= import("./posthog").then(
    (module) => module.default,
    () => undefined, // an ad blocker stopped it
  ));

const loadWhenIdle = () => {
  if ("requestIdleCallback" in window) requestIdleCallback(loadSdk, { timeout: 2000 });
  else setTimeout(loadSdk, 200); // Safari
};
if (document.readyState === "complete") loadWhenIdle();
else addEventListener("load", loadWhenIdle);

const capture = async (event: string, properties?: Record<string, string>) =>
  (await loadSdk())?.capture(event, properties);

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
