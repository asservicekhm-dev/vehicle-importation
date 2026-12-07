# Business Context

- **Name:** Autosearch (Автопідбір)
- **Type:** LOCAL — office in Khmelnytskyi; clients are private buyers across Ukraine; inspectors travel to other cities. Not online-only.
- **Audience:** Private car buyers in Ukraine who worry about hidden costs, a hidden crash history, and wound-back mileage
- **Industry:** Car search and import (pre-purchase inspection and turnkey buying), not a dealership and not a parts catalog
- **Location:** Khmelnytskyi, Ukraine; service area is Ukraine; cars sourced from the USA, Europe, and South Korea
- **Description:** Marketing site whose job is to turn that buying worry into a callback. Main offer is turnkey car search and import from the USA, Europe, and South Korea.

# Facts

- Default language is Ukrainian (`ua`, no URL prefix); English is the second locale (`/en`). — source: specs/07-domain-and-pages.md
- Cars are sourced from the USA, Europe, and South Korea. — source: specs/07-domain-and-pages.md
- Core offer: turnkey car search and import. Former local Autosearch Service landings (inspection, expert-for-a-day, diagnostics, travel) were removed from this site. — source: specs/07-domain-and-pages.md
- Regional import fees live in the CMS `price-list` global (USA / Korea / Europe). — source: specs/07-domain-and-pages.md
- v1 routes in the spec: `/`, `/blog`, `/blog/[slug]`. About and Contacts are homepage anchors, not separate routes. Old `/services/*` paths 301 to `/`. — source: specs/07-domain-and-pages.md
- Live prices and page copy are not confirmed: https://autosearch.km.ua/ did not resolve on 2026-11-16 (domain RedemptionPeriod). — source: .seoagent/audit/evidence.md

# Writing Instructions

- Write in Ukrainian for `ua` and English for `en`. Brand name stays Autosearch.
- The site sells an inspection and a search, not a car inventory. Do not describe a catalog, a search wizard, new/used/trade-in/finance, or a parts selector.
- Prices above are the spec sheet. Do not publish a price on a page until it is confirmed in the CMS price list or on the live site.

# Reference URLs

- https://autosearch.km.ua/ — configured origin; did not resolve on 2026-11-16

# Topics to Avoid

- Car inventory, brand catalogs, and an Autosearch “search wizard”
- Dealership framing: new, used, trade-in, finance
- Claiming a live price, ranking, or index status that the crawl did not capture

# Content Tone

plain and specific — a specialist explaining the buying risk, not a slogan

# Additional Notes

Office city is Khmelnytskyi. Geo keywords for that city and for Ukraine are in scope because the business is local with a national service area. Confirm this draft before any keyword or content work. The domain must resolve first.
