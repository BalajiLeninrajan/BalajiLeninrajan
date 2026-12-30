// GET /where: the visitor's country and region, which Cloudflare works out from
// the IP address. PostHog can't, because cookieless events lose their IP before
// its own lookup runs. The names are the ones PostHog's lookup would use.
interface Place {
  country?: string;
  region?: string;
  regionCode?: string;
  continent?: string;
}

const countries = new Intl.DisplayNames("en", { type: "region" });

export function onRequestGet({ request }: { request: Request & { cf?: Place } }) {
  const { country, region, regionCode, continent } = request.cf ?? {};
  // Cloudflare says T1 for Tor and XX when it doesn't know.
  const known = country && !["T1", "XX"].includes(country);
  const place = known
    ? {
        $geoip_country_code: country,
        $geoip_country_name: countries.of(country),
        $geoip_continent_code: continent,
        $geoip_subdivision_1_code: regionCode,
        $geoip_subdivision_1_name: region,
      }
    : {};
  return Response.json(place, { headers: { "Cache-Control": "no-store" } });
}
