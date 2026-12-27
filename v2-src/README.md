# Website v2 (preview)

Built from the "Franchise Foundry: Website v2" design canvas. Lives at `/v2/` alongside the current site, which is untouched.

- `v2-src/pages/<route>.html`: page bodies. Each starts with a `<!--meta {...} -->` comment (title, description, active nav item, optional `layout: "app"` and `scripts`).
- `build-v2.mjs`: wraps each page in the shared head, header and footer and writes `v2/<route>/index.html`. Runs as part of `npm run build` on every deploy, or alone with `npm run build:v2`. Edit the source, not the generated `index.html`.
- Guides come from the CMS: every Published article in `content/articles/` becomes `/v2/guides/<slug>/`, and the guides hub and home page list them (`<!--guides:...-->` markers in the page source). The current blog keeps building from the same files. `v2-src/guide-redirects.txt` lists each old `/articles/` address and its new guide, ready for `_redirects` at launch.
- Explore franchising guides (`/v2/franchises/<slug>/`): cuisines and "how you'd run it" pages come from two templates in `build-v2.mjs`, with all the content in `v2-src/sectors.mjs`. Edit the copy there; add a page by adding an entry. `/v2/franchises/` lists both.
- `v2/assets/`: `v2.css` (the design system), `v2.js` (header, FAQ, filters, toggles), `review.js` (the review page).
- Matching and log in: every Start matching link opens the live portal matcher (`MATCH` in `build-v2.mjs`), and Log in opens the portal log in. It can take answers in the link (`budget`, `area`, `start`), which is how the question boxes on Home carry over. The values are explained in `portal/app/(public)/get-matched/quiz.ts`, and must stay in step with the Home form.
- `v2-src/parked/`: the mock matching, results and booking, log in and brand portal pages, with their scripts. Not built or linked. To bring one back, move its page to `v2-src/pages/` and its script to `v2/assets/`.
- Every page is `noindex`, and `/v2/` is disallowed in `robots.txt`. A dark strip on every page says it's a preview.
- Forms post to the existing Netlify forms (`contact`, `brand-enquiry`) so the notification emails keep working. `partner-apply` and `v2-feedback` are new; `submission-created.js` emails both to connect@.

Index of every page: `/v2/preview/`.

## Going live

1. Fill in `v2-src/details.mjs` (company number and address, founder photos, bios and LinkedIn links, brands happy to be named). Blanks stay off the pages, and the build lists them. The sector guides, brand pages and prototypes still have `[bracketed]` content.
2. Move routes to their launch URLs (drop the `/v2` prefix in `build-v2.mjs` and page links), add 301s from the old `.html` pages in `_redirects` (the guide ones are in `v2-src/guide-redirects.txt`).
3. Remove `noindex`, the preview strip and the `robots.txt` lines, and add the pages to `sitemap.xml` with canonicals.
