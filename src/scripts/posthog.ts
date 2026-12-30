// The slim SDK plus the analytics features this project has on: pageviews,
// autocapture and web vitals. Replay, surveys, flags and error tracking are
// off in PostHog, so their code stays out. Turning one on there also means
// adding its extension here.
import { AnalyticsExtensions } from "posthog-js/dist/extension-bundles";
import posthog from "posthog-js/dist/module.slim";

posthog.init("phc_zSX6drBG3mEQYboqHpWNu9L7AW3ZzRPhFGoS68asCHQz", {
  api_host: "https://us.i.posthog.com",
  defaults: "2026-05-30",
  cookieless_mode: "always",
  __extensionClasses: AnalyticsExtensions,
});

export default posthog;
