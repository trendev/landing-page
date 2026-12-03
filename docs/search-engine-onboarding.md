# Search engine onboarding: Bing Webmaster Tools

Issue #57. Operational record and runbook for getting https://trendev.fr
verified, crawled and monitored in Bing Webmaster Tools. Google Search Console
is issue #56; the shared production checks below apply to both, so #56 can
reuse them instead of repeating them.

This repo is public. Record roles, dates and outcomes here, never credentials,
personal account names or email addresses.

## Status

| Step | State | Who |
| --- | --- | --- |
| Shared production checks | Done 2026-12-03, all pass (below) | Repo |
| Bing account / existing site lookup | Done 2026-12-03: account had no site, nothing to deduplicate | Owner |
| Site verification | Done 2026-12-03 (XML file, deployed in `51ac594`) | Repo + owner |
| Sitemap submission | Submitted 2026-12-03, processing | Owner |
| URL submission | Done 2026-12-03: 6 priority URLs | Owner |
| URL Inspection, Site Scan | Pending first Bing crawl | Owner |
| Baseline, 7-day and 28-day follow-ups | Due 2026-12-03, 2026-12-10, 2026-12-31 | Monitoring owner |
| IndexNow | Decided: not now (see end) | n/a |

No search-engine verification existed anywhere on 2026-12-03: no
`msvalidate.01` or `google-site-verification` meta tag in the served HTML, no
`BingSiteAuth.xml`, and the `trendev.fr` TXT records (OVH DNS) hold only SPF.
There is nothing to reuse or to deduplicate against on the site side; check the
Bing account itself for an unverified `trendev.fr` entry before adding a new
one.

## Shared production checks (2026-12-03)

Deployed commit: `e832c7c` (#66), deploy run `44176057801`, success. That run
includes `node scripts/check-seo.mjs`, so the build-side checks (one H1, title
uniqueness, canonical, parseable JSON-LD, sitemap contents) passed on exactly
what is live.

- `https://trendev.fr/robots.txt`: 200, `text/plain`, `Allow: /` for every
  user agent, advertises `Sitemap: https://trendev.fr/sitemap.xml`. Nothing is
  disallowed, so every `noindex` page can still be fetched and its directive
  seen.
- `https://trendev.fr/sitemap.xml`: 200, `application/xml`, valid XML
  (`xmllint`), 11 URLs, all HTTPS, apex host, self-canonical, indexable.
- Host and protocol variants all 301 to the HTTPS apex
  (`http://trendev.fr/`, `https://www.trendev.fr/`,
  `http://www.trendev.fr/advisory`).
- No `X-Robots-Tag` header on any production URL (GitHub Pages sets none);
  `noindex` only ever comes from the page's own `<meta name="robots">`.
- Every route's initial HTML is the prerendered page: content, title,
  description, canonical and JSON-LD are present without JavaScript or cookie
  consent (analytics is consent-gated and is not needed for any of it).

| Route | HTTP | Canonical | Robots | In sitemap |
| --- | --- | --- | --- | --- |
| `/` | 200 | self | index, follow | yes |
| `/advisory` | 200 | self | index, follow | yes |
| `/faq` | 200 | self | index, follow | yes |
| `/services/cto-decision-review` | 200 | self | index, follow | yes |
| `/services/cto-advisor` | 200 | self | index, follow | yes |
| `/services/cto-advisor-plus` | 200 | self | index, follow | yes |
| `/services/fractional-cto` | 200 | self | index, follow | yes |
| `/terms` | 200 | self | index, follow | yes |
| `/terms/2026-09-01` | 200 | self | index, follow | yes |
| `/terms/2026-11-10` | 200 | `/terms` | index, follow | no |
| `/legal` | 200 | self | index, follow | yes |
| `/privacy` | 200 | self | index, follow | yes |
| `/welcome` | 200 | self | noindex, follow | no |
| `/welcome/decision-review` | 200 | self | noindex, follow | no |
| `/does-not-exist-57` | 404 | none | noindex | no |

Aliases agree with the canonical: `/advisory/` and `/faq.html` both serve 200
with the slash-less canonical, so they consolidate instead of competing.

JSON-LD served: `Organization` + `WebSite` on every page, plus
`FAQPage` + `BreadcrumbList` on `/faq` and `Service` + `BreadcrumbList` on
`/advisory` and `/services/*`.

**Differences from the issue's expected table, both intended:**

- The issue was written when Terms v1.0 (2026-09-01) was current. Terms v1.1
  (2026-11-10) is current since 2026-11-10, so `/terms/2026-09-01` is now a
  superseded version with its own canonical, indexed and in the sitemap, and
  the duplicate that canonicalises to `/terms` is `/terms/2026-11-10`. See
  `docs/legal-versioning.md`. Do not point v1.0 at `/terms`: it is a different
  document that still governs subscriptions accepted under it.
- There are four service pages, not three: `/services/cto-decision-review`
  was added with issue #59.

Vercel PR previews are not part of production: Vercel sends
`X-Robots-Tag: noindex` on preview URLs, and `vercel.json` never builds
`main`. Never submit a preview URL to Bing.

## Verification

Pick one method and keep it in place for as long as the site is in Bing;
removing it can unverify the site.

**Recommended: XML file in `public/`.**

1. In Bing Webmaster Tools, add `https://trendev.fr/` and choose
   "XML file". Download `BingSiteAuth.xml` without editing it.
2. Commit it as `public/BingSiteAuth.xml`. Vite copies `public/` into `build/`
   unchanged, and `scripts/prerender.mjs` never touches it.
3. `check-seo.mjs` asserts that `build/BingSiteAuth.xml` exists and is
   byte-identical to `public/BingSiteAuth.xml` and still holds a Bing user id,
   so the deploy fails before the site can silently lose verification.
4. After the deploy, confirm `https://trendev.fr/BingSiteAuth.xml` returns 200
   with the same content, then click Verify.

Why this one: it is reviewable in the diff, guarded by the deploy check, and
needs neither DNS access nor #56.

**Alternatives**, if the owner prefers:

- **DNS CNAME** at OVH (zone `trendev.fr`). Nothing changes in the repo, and
  it survives any future change of host. The record is invisible from the
  code, so note it here once added.
- **HTML meta tag** (`msvalidate.01`). It would go in `index.html`, the head
  template of every route; `prerender.mjs` only rewrites title, description,
  canonical, robots and og/twitter tags, so it would survive. Works, but adds
  the tag to every page for a check that only reads the home page.
- **Import from Google Search Console**, once #56 has verified the property.
  This grants Bing access to the Google account; confirm the imported site is
  `https://trendev.fr/` and that the sitemap came across.

Record once done:

| Field | Value |
| --- | --- |
| Site | `https://trendev.fr/` |
| Method | XML file, `public/BingSiteAuth.xml` |
| Added on | 2026-12-03 (added manually, not imported from Google Search Console) |
| Verified on | 2026-12-03, after deploy run `47113836862` served the file (200, byte-identical) |
| Accountable owner (role) | _to fill_ |
| Other users with access (roles) | _to fill_ |

## After verification

1. **Sitemap.** Submit `https://trendev.fr/sitemap.xml` (Sitemaps). Record
   status, last read and discovered URL count; expect 11, matching the table
   above. A different count means the deployed sitemap changed: reconcile
   against `src/app/staticRoutes.ts` rather than resubmitting.
   *2026-12-03:* submitted; status "Processing", 0 errors, 0 warnings, URLs
   discovered not yet reported. Last read and count: _to fill_.
2. **URL Inspection**, including the Live URL view, on every "yes" route in the
   table plus `/terms/2026-11-10` and `/welcome` (to confirm Bing sees the
   canonical and the `noindex`). Record fetch result, indexing details and
   markup findings.
3. **URL submission**, within the account's daily quota: `/`, `/advisory` and
   the four `/services/*` pages. Leave the rest to the sitemap. Never submit
   `/welcome*`, `/terms/2026-11-10`, the 404 or a preview.
   *2026-12-03:* submitted `/`, `/advisory`, `/services/cto-decision-review`,
   `/services/cto-advisor`, `/services/cto-advisor-plus` and
   `/services/fractional-cto`; all accepted (6 of the 100-URL daily quota).
4. **Site Scan**, bounded to the sitemap. Triage crawl errors, duplicate
   titles/descriptions, broken links and markup findings; open a focused issue
   for each actionable one and link it from #57.
5. **Baseline.** Record the date, impressions, clicks, discovered and indexed
   URL counts and crawl errors; write "not yet available" rather than leaving a
   field empty.

## Runbook

- **Verification lost.** Check the chosen mechanism first:
  `curl -s https://trendev.fr/BingSiteAuth.xml` (file),
  `dig +short CNAME <token>.trendev.fr` (DNS), or the home page head (meta).
  Restore it from git or the dashboard, deploy, then re-verify. Account access
  recovery goes through the accountable owner, never a shared password.
- **Sitemap updates.** None to do by hand: `npm run build` regenerates
  `sitemap.xml` from the route registry on every deploy, and Bing re-reads it.
  Resubmit only after a URL is added, renamed or removed, or if Bing reports a
  fetch or parse error.
- **New or changed page.** Deploy, run URL Inspection's Live URL view on it,
  then submit it if it is a priority page.
- **Crawl errors.** Reproduce with `curl -sI` and the HTML head first. A 404 on
  a URL that should exist is a missing route in `src/app/staticRoutes.ts`; an
  unexpected `noindex` comes from that page's `useDocumentMeta` call; a
  canonical mismatch is the same call. Errors on `/welcome*` or on the dated
  current Terms URL being "excluded" are expected.
- **Pending is not broken.** Submission does not guarantee indexing or ranking.
  Record "discovered, not yet indexed" as pending crawler processing, separate
  from configuration defects.

## Monitoring

| Check | Due | Result |
| --- | --- | --- |
| Baseline | 2026-12-03 | _to fill_ |
| 7-day follow-up | 2026-12-10 | _to fill_ |
| 28-day follow-up | 2026-12-31 | _to fill_ |

Monitoring owner (role): _to fill_. Dashboard:
https://www.bing.com/webmasters (site `https://trendev.fr/`).

## IndexNow: not now

Decision 2026-12-03: not adopted. The site has 11 canonical URLs that change a
few times a month at most, all listed in a sitemap regenerated on every deploy,
so IndexNow would add a key file in `public/`, a post-deploy ping step and
retry handling for little gain. Revisit if content starts changing often (for
example a blog under this domain); that would be its own issue covering key
hosting, filtering to canonical URLs only, the deploy hook and retries.
