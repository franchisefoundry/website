# The website

The source for franchisefoundry.co.uk. It replaced the old hand-written pages; the `v2` in the folder names is history.

- `v2-src/pages/<route>.html`: page bodies. Each starts with a `<!--meta {...} -->` comment (title, description, active nav item, optional `layout: "app"` and `scripts`).
- `build-v2.mjs`: wraps each page in the shared head, header and footer and writes `/<route>/index.html`. Runs as part of `npm run build` on every deploy, or alone with `npm run build:v2`. The generated pages aren't committed: edit the source.
- Links in the source start with `/v2/`. The build drops it, so `/v2/about/` goes out as `/about/`. Styles and scripts are the exception: they're served from `/v2/assets/`.
- Matching and log in: every Start matching link opens the live portal matcher (`MATCH` in `build-v2.mjs`), and Log in opens the portal log in. The link can carry answers (`budget`, `area`, `start`), which is how the question boxes on Home carry over. The values are explained in `portal/app/(public)/get-matched/quiz.ts`, and must stay in step with the Home form. `/match/` and `/login/` also go there, through `_redirects`.
- Held back: the routes in `HELD` in `build-v2.mjs` (the review page and the OakBerry page) are never published. To launch one, take it off `HELD` and delete its redirect.
- The Foundry: links to `/foundry/` go to For partners while the marketplace only says "Coming soon". Set `FOUNDRY_OPEN` in `build-v2.mjs` to true when it opens.
- `v2-src/parked/`: the mock matching, results and booking, log in and brand portal pages, with their scripts. Not built or linked. To bring one back, move its page to `v2-src/pages/` and its script to `v2/assets/`, and delete its redirect.
- `v2-src/details.mjs`: company number and address, founder photos, bios and LinkedIn links, and brands happy to be named. Blanks stay off the pages, and the build lists them.
- Guides come from the CMS: every Published article in `content/articles/` becomes `/guides/<slug>/`, and the guides hub and home page list them (`<!--guides:...-->` markers in the page source). The build also rewrites the old `/articles/` addresses between the `GUIDES` markers in `_redirects`.
- The guide card on the phone home page steps through the numbered headings in `how-to-buy-a-franchise.html` (`<!--guides:steps-->`), so it follows if they change. The card's title says how many there are: change that by hand.
- Franchise jargon answers (`/guides/franchise-jargon/` and the tab in Home's FAQs) are in `v2-src/jargon.mjs`, with where the figures come from.
- Guide topics (the filter on the guides hub) are set in `v2-src/guide-topics.mjs`, not the CMS.
- The address comes from the title, so changing the title of a published article changes its link.
- Explore franchising guides (`/franchises/<slug>/`): cuisine and "how you'd run it" pages come from two templates in `build-v2.mjs`. The copy is in `v2-src/sectors.mjs`; add a page by adding an entry. `EXPLORE` in `build-v2.mjs` switches the pages and their menus on and off.
- Their cost figures are in `v2-src/sector-data.mjs`, each with its source and the date it was checked. The build works out the ranges and shows one only when two or more brands publish the figure. The `sector-data` agent rechecks them.
- Start matching links on a guide carry `from=<slug>`, so the matcher can say "You started from Coffee". The names are in `GUIDES` in `portal/app/(public)/get-matched/quiz.ts`: add a new guide there too.
- `v2/assets/`: `v2.css` (the design system), `v2.js` (header, FAQ, filters, toggles), `review.js` (the held review page).
- `sitemap.xml` is written by the build from the pages it publishes. `build-foundry.mjs` runs after it and adds The Foundry once that's live.
- `v2-src/pages/404.html` is the page people see for an address that doesn’t exist.
- Forms post to Netlify forms (`contact`, `brand-enquiry`, `partner-apply`). `submission-created.js` emails each one to connect@. All three land on `/thank-you.html`, built from `v2-src/pages/thank-you.html`.
