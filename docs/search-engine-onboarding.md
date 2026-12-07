# Search engine onboarding: Bing Webmaster Tools and Google Search Console

Operational record and runbook for getting https://trendev.fr verified,
crawled and monitored in Bing Webmaster Tools (issue #57) and Google Search
Console (issue #56). The shared production checks apply to both; each engine
then has its own status, verification record, runbook and monitoring. Google
is in [its own section](#google-search-console-issue-56) further down.

This repo is public. Record roles, dates and outcomes here, never credentials,
personal account names or email addresses.

## Bing status

| Step | State | Who |
| --- | --- | --- |
| Shared production checks | Done 2026-12-03, all pass (below) | Repo |
| Bing account / existing site lookup | Done 2026-12-03: account had no site, nothing to deduplicate | Owner |
| Site verification | Done 2026-12-03 (XML file, deployed in `51ac594`) | Repo + owner |
| Sitemap submission | Done: Success, read 2026-12-03, 11 URLs discovered (checked 2026-12-05) | Owner |
| URL submission | Done 2026-12-03: 6 priority URLs | Owner |
| URL Inspection | Done 2026-12-05: `/` indexed successfully (Monitoring table) | Owner |
| Baseline | Done 2026-12-03 (Monitoring table) | Monitoring owner |
| Closing check | Done 2026-12-05; scheduled follow-ups cancelled, setup closed (Monitoring table) | Owner |
| IndexNow | Decided: not now (see end) | n/a |

No search-engine verification existed anywhere on 2026-12-03: no
`msvalidate.01` or `google-site-verification` meta tag in the served HTML, no
`BingSiteAuth.xml`, and the `trendev.fr` TXT records (OVH DNS) hold only SPF.
There is nothing to reuse or to deduplicate against on the site side; check the
Bing account itself for an unverified `trendev.fr` entry before adding a new
one. (Since then, Google's verification TXT record has joined SPF at the apex:
see the Google section.)

## Shared production checks (2026-12-03)

Deployed commit: `e832c7c` (#66), deploy run `44176057801`, success. That run
includes `node scripts/check-seo.mjs`, so the build-side checks (one H1, title
uniqueness, canonical, parseable JSON-LD, sitemap contents) passed on exactly
what is live.

*Re-run for #56, 2026-12-03:* on `57e4f9f` (#67, deploy run `47170805165`,
success), every route below returned the same status, canonical and robots
directive, robots.txt and the sitemap (same 11 URLs) were unchanged, and no
production URL sent an `X-Robots-Tag` header.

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

## Bing verification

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
| Accountable owner (role) | TRENDev company director (owner of the business), signed in with the TRENDev Workspace account |
| Other users with access (roles) | None added at onboarding (2026-12-03) |

## After verification

1. **Sitemap.** Submit `https://trendev.fr/sitemap.xml` (Sitemaps). Record
   status, last read and discovered URL count; expect 11, matching the table
   above. A different count means the deployed sitemap changed: reconcile
   against `src/app/staticRoutes.ts` rather than resubmitting.
   *2026-12-03:* submitted; status "Processing", 0 errors, 0 warnings, URLs
   discovered not yet reported. *2026-12-05:* Success, last read 2026-12-03,
   11 URLs discovered, 0 errors, 0 warnings.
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

## Bing runbook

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

## Bing monitoring

| Check | Due | Result |
| --- | --- | --- |
| Baseline | 2026-12-03 | Site added and verified the same day. Sitemap Processing, URLs discovered not yet reported. Impressions, clicks, discovered and indexed URLs, crawl errors: not yet available (first Bing crawl pending) |
| Closing check | 2026-12-05 | Sitemap Success, 11 URLs discovered. URL Inspection: `/` "Indexed successfully", 2 markup types found, 1 notice "Alt attribute for images is missing" (expected: the four offer icons carry `alt=""` on purpose, being decorative beside the offer name; not a defect). Site Explorer: no indexed-URL data yet. Search Performance: "check back in 48 hours". Bing's welcome email (2026-12-03) carried only generic template text, nothing specific to trendev.fr |
| Indexing alert | 2026-12-07 | Google emailed the owner (2026-12-07) about two new reasons in Page indexing (last update 2026-12-04; 5 indexed, 5 not indexed). "Page with redirect", 3 URLs: `https://www.trendev.fr/`, `http://trendev.fr/`, `http://www.trendev.fr/`, each a single 301 to `https://trendev.fr/` (200). "Not found (404)", 1 URL: `https://www.trendev.fr/VCs-by-Industry-Deep-Tech-VCs-1261ee3b16d781a0aa14ebe3812bd98a?pvs=21`, last crawled 2026-07-13, referred by `https://www.trendev.fr/f6b057bd93a2454a82f13212901c6f05?pvs=21`, itself the one "Crawled, currently not indexed" URL (last crawled 2025-11-13). Both are pages of the former Notion site; nothing in the current site or repo links to them, and they return 404 with `noindex`. All three reasons are expected, none is a defect: no code change, no validation requested (runbook updated) |
| 7-day and 28-day follow-ups | 2026-12-10, 2026-12-31 | Cancelled 2026-12-05 by owner decision: verification, sitemap and indexing are confirmed working, and the remaining indexing is Bing processing, not configuration. The scheduled reminder was disabled |

Monitoring owner (role): TRENDev company director (owner of the business), signed in with the TRENDev Workspace account. From here on, monitoring is
ad hoc: open the dashboard when a page is added or changed, and follow the
runbook above. Dashboard:
https://www.bing.com/webmasters (site `https://trendev.fr/`).

## Google Search Console (issue #56)

### Google status

| Step | State | Who |
| --- | --- | --- |
| Shared production checks | Reused from above, re-run 2026-12-03 on `57e4f9f`: unchanged | Repo |
| Existing account / property lookup | Done 2026-12-03: the TRENDev Workspace account had no Search Console property, nothing to reuse or deduplicate | Owner |
| Domain property verification | Done 2026-12-03 under the TRENDev Workspace account (DNS TXT at OVH) | Owner |
| Sitemap submission | Done 2026-12-03: Success, 11 discovered pages | Owner |
| URL Inspection live tests | Done 2026-12-03 (table below) | Owner |
| Indexing requests | Done 2026-12-03: 6 priority URLs (see the history note) | Owner |
| Manual actions, security issues | None detected, 2026-12-03 | Owner |
| Page indexing, Performance, structured-data reports | Performance live 2026-12-05; Page indexing still "Processing data" (Monitoring table) | Monitoring owner |
| Closing check | Done 2026-12-05; scheduled follow-ups cancelled, setup closed (Monitoring table) | Owner |

### Property record

| Field | Value |
| --- | --- |
| Property | Domain property `sc-domain:trendev.fr`: every protocol and subdomain, so `http://`, `www.` and the apex all report into it |
| Method | DNS TXT record at the apex of the `trendev.fr` zone (OVH): `google-site-verification=1oEvw-up0jwsdKrx5uMQBvyr3McCSOoY92X_yiRxE5I` (OVH record id `5453556090`) |
| Added and verified on | 2026-12-03 (verified on the first attempt, once the record was on the OVH nameservers and on public resolvers) |
| Users | 1 verified owner: the TRENDev Workspace account. No other users, no unused ownership tokens |
| Accountable owner (role) | TRENDev company director (owner of the business), signed in with the TRENDev Workspace account |
| Other users with access (roles) | None |

The token is not a secret: anyone can read it with `dig`, and it proves
control of the domain only for the Google account that was issued it. It is
recorded here so it can be restored byte for byte. Nothing in the repo
verifies Google (no meta tag, no HTML file), so no deploy can break it; the
only way to lose it is to delete that TXT record.

**Always use the TRENDev Workspace account** for this property, never a
personal Google account. Further maintainers are added from that account
(Settings, Users and permissions, Add user): Full or Restricted, Owner only
for a second TRENDev account. A delegated owner needs no DNS change.

**History (2026-12-03).** The property was first created by mistake under a
personal Google account. It was cleaned up the same day: its TXT record was
deleted at OVH, the property removed from that account, and its leftover
token removed under "Unused ownership tokens". The property was then
recreated and verified under the TRENDev Workspace account with the token
above. Sitemap submissions and indexing requests belong to the site, not to
an account, so the earlier ones carried over: the sitemap row kept its
Success status (resubmitted from the Workspace account), and the daily
indexing quota, counted per property, ran out after about ten requests. Four
priority URLs were re-requested from the Workspace account; `/advisory` was
already indexed by then. `/services/fractional-cto` stayed queued from its
first request and was re-requested from the Workspace account on 2026-12-04.

Bing was verified on its own (XML file) before this property existed, so its
"Import from Google Search Console" option was not used and is not needed.

### Evidence (2026-12-03)

Sitemap: `https://trendev.fr/sitemap.xml` submitted, status **Success**, last
read 2026-12-03, **11 discovered pages**, matching the 11 sitemap URLs in the
shared route table.

URL Inspection, "Google index" view first, then "Test live URL":

| URL | Google index before | Live test | Action |
| --- | --- | --- | --- |
| `/` | Indexed. Last crawl 2026-12-01 (Googlebot smartphone), crawl and indexing allowed, user-declared and Google-selected canonical both `https://trendev.fr/` | Available, can be indexed | Indexing requested (the crawl predates the #67 hero) |
| `/advisory` | Unknown to Google; **indexed** about an hour after the first request | Available, can be indexed; Breadcrumbs: 1 valid item | Indexing requested |
| `/services/cto-decision-review` | Discovered, currently not indexed (from the sitemap) | Available, can be indexed; Breadcrumbs: 1 valid item | Indexing requested |
| `/services/cto-advisor` | Discovered, currently not indexed | Available, can be indexed; Breadcrumbs: 1 valid item | Indexing requested |
| `/services/cto-advisor-plus` | Discovered, currently not indexed | Available, can be indexed; Breadcrumbs: 1 valid item | Indexing requested |
| `/services/fractional-cto` | Unknown to Google | Available, can be indexed; Breadcrumbs: 1 valid item | Indexing requested |
| `/faq` | Discovered, currently not indexed | Available, can be indexed; Breadcrumbs: 1 valid item. The tested HTML carries the FAQ's own description and canonical | None, left to the sitemap |
| `/terms/2026-11-10` | Unknown to Google | Available; user-declared canonical `https://trendev.fr/terms` | None (intended duplicate) |
| `/welcome` | Unknown to Google | Not available: "Excluded by 'noindex' tag"; crawl allowed, fetch successful | None (intended exclusion) |

A live test proves the page can be fetched and indexed, not that it is
indexed: on the evening of 2026-12-03 only `/` and `/advisory` were.

Observations:

- The home page's Discovery block read "Sitemaps: Temporary processing error"
  when inspected a few minutes after the sitemap was submitted. The Sitemaps
  report itself read Success. Recheck at the 7-day follow-up; open a ticket
  only if it persists.
- No FAQ enhancement appears for `/faq`, only Breadcrumbs. Google limits FAQ
  rich results to well-known, authoritative government and health sites, so
  none is expected here. The `FAQPage` JSON-LD stays: it is valid and other
  consumers read it.
- Manual actions: no issues detected. Security issues: no issues detected.

### Google runbook

- **Verification lost.** `dig +short TXT trendev.fr` must list the
  `google-site-verification=` value above. When editing other apex TXT
  records at OVH (SPF lives there too), never replace or delete it. If it is
  gone, recreate it with the exact value, refresh the zone, then re-verify in
  Settings, Ownership verification.
- **Access recovery.** A remaining owner adds or restores users in Settings,
  Users and permissions. If every owner is lost, whoever controls the OVH zone
  can verify a new Google account: it gets its own token, added as a second
  TXT record beside the existing one. Never share a Google account password.
- **Sitemap resubmission.** Same rule as Bing: `npm run build` regenerates the
  sitemap on every deploy and Google re-reads it. Resubmit in the Sitemaps
  report only after a URL is added, renamed or removed, or after a fetch or
  parse error.
- **New or changed priority page.** Deploy, then URL Inspection, "Test live
  URL", and "Request indexing" if it is one of the priority pages. Requesting
  again does not move a URL up the queue, and the daily quota is per property
  (about ten requests), so keep requests for the pages that matter.
- **Incident triage (Page indexing report).** Expected, not defects:
  `/welcome` and `/welcome/decision-review` as "Excluded by 'noindex' tag",
  `/terms/2026-11-10` as "Alternate page with proper canonical tag", unknown
  paths as "Not found (404)", and pages sitting in "Discovered" or "Crawled,
  currently not indexed" while Google processes them. Also expected, because
  the Domain property reports every protocol and host: `http://trendev.fr/`,
  `http://www.trendev.fr/` and `https://www.trendev.fr/` as "Page with
  redirect" (each 301s to the HTTPS apex, which is the indexed canonical), and
  legacy URLs from the Notion site that used to answer on `www.trendev.fr`
  (a 32-hex page id at the end of the path, often `?pvs=21`) as "Not found
  (404)" or "Crawled, currently not indexed". That content no longer exists,
  so a 404 is the right answer: GitHub Pages cannot send a 301 or a 410, and a
  script redirect in `404.html` would still return 404. Do not click
  "Validate fix" on these rows; validation re-crawls the URLs and fails, since
  nothing about them is meant to change. Google drops them on its own. Defects to reproduce
  with `curl -sI` and the HTML head, as in the Bing runbook: a sitemap URL that
  is "Blocked by robots.txt", "Soft 404", "Excluded by 'noindex' tag", or
  "Duplicate, Google chose different canonical than user".
- Never inspect or submit a Vercel preview URL.

### Google monitoring

| Check | Due | Result |
| --- | --- | --- |
| Baseline | 2026-12-03 | Property verified the same day. Indexed: `/` and `/advisory` (URL Inspection). Sitemap: 11 discovered. Page indexing report, clicks, impressions, CTR, average position, pages and queries: not yet available ("processing data") |
| Closing check | 2026-12-05 | Google emailed the owner on 2026-12-05 that it started collecting Search impressions for trendev.fr on 2026-12-03. Performance (2026-12-02 to 2026-12-03): 2 clicks, 10 impressions, CTR 20%, average position 2.9; top query "trendev" (1 click, 4 impressions); pages `/` (2 clicks, 10 impressions), `/privacy` (3 impressions), `/advisory/` reached through a Medium campaign link (2 impressions), and `gms.trendev.fr` (1 impression, a subdomain the Domain property also covers). Indexed: `/` and `/advisory`. Not yet indexed, pending Google processing: `/services/cto-decision-review`, `/services/cto-advisor-plus` and `/services/fractional-cto` ("Discovered, currently not indexed", from the sitemap), `/services/cto-advisor` ("URL is unknown to Google" despite the sitemap). Page indexing report: still "processing data" |
| 7-day and 28-day follow-ups | 2026-12-10, 2026-12-31 | Cancelled 2026-12-05 by owner decision: verification, sitemap, Performance and first indexing are confirmed, and the remaining service pages are Google processing, not configuration (issue #56 states that full indexing is not a prerequisite for closing). Both scheduled reminders were disabled |

Monitoring owner (role): TRENDev company director (owner of the business), signed in with the TRENDev Workspace account.

Reminders:

- 2026-12-04: re-request indexing of `/services/fractional-cto` (the daily
  quota was used up on 2026-12-03). *Done 2026-12-04* from the TRENDev
  Workspace account: the page was still "URL is unknown to Google", the live
  test passed (can be indexed, Breadcrumbs valid) and indexing was requested.
  An earlier attempt the same afternoon still hit "Quota Exceeded", so the
  quota does not reset at a fixed hour: retry later rather than in a loop.
- 2026-12-10 and 2026-12-31: the scheduled follow-ups were cancelled on
  2026-12-05 (see the table). From here on, monitoring is ad hoc: when a page
  is added or changed, or to see whether the four service pages are indexed,
  open URL Inspection from the TRENDev Workspace account and follow the
  runbook above.

Dashboard:
https://search.google.com/search-console?resource_id=sc-domain%3Atrendev.fr

## IndexNow: not now

Decision 2026-12-03: not adopted. The site has 11 canonical URLs that change a
few times a month at most, all listed in a sitemap regenerated on every deploy,
so IndexNow would add a key file in `public/`, a post-deploy ping step and
retry handling for little gain. Revisit if content starts changing often (for
example a blog under this domain); that would be its own issue covering key
hosting, filtering to canonical URLs only, the deploy hook and retries.
