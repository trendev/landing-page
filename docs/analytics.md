# Analytics: visitor journey on trendev.fr

How Google Analytics 4 measures the way visitors move through the landing page
and whether they go on to the offers. This repo is public: record roles,
dates and settings here, never credentials or personal account details.

## What is measured, and only with consent

Nothing reaches Google until the visitor clicks Accept in the cookie banner
(see "Cookie consent" in `CLAUDE.md`). Every event below goes through
`trackEvent()` in `src/lib/analytics.ts`, which drops it otherwise. Because of
that gate, GA only ever sees the visitors who accepted, a fraction of the real
traffic since the banner shipped on 2026-08-18: read GA numbers as trends and
ratios, not as visitor counts.

| Event | Fired when | Parameters |
| --- | --- | --- |
| `page_view` | a page loads or the SPA moves to another path (`useDocumentMeta`) | GA defaults |
| `section_view` | a landing section crosses the middle of the screen, once per section per visit of the page | `section_id`: `hero`, `why-choose`, `offers`, `how-we-deliver`, `how-we-work`, `expertise`, `services`, `technologies`, `faq`, `contact` |
| `select_offer` | a link to `/services/<offer>` is clicked | `offer_id`, `cta_location` |
| `compare_offers` | a link to `/advisory` is clicked | `cta_location` |
| `begin_checkout` | a Stripe Payment Link is clicked | `offer_id`, `cta_location` |
| `book_call` | Calendly is opened, from a link or a consultation button | `call_type` (`intro`, `advisory_session`), `cta_location` |
| `contact_email` | a mailto link is clicked | `contact_kind` (`general`, `delivery`, `other`), `cta_location` |
| `select_content` | any other click on a link or button: a card opened in Expertise or Services, a FAQ question unfolded, a project link, menu and anchor links, footer, modal buttons | `content_type` (`card`, `faq`, `project`, `anchor_link`, `internal_link`, `external_link`, `button`), `content_id` (card title, FAQ id, project name, link target or button label), `cta_location` |
| `section_time` | a landing section leaves the middle of the screen, or the tab is hidden, after holding it 2 s or more | `section_id`, `engaged_seconds` |
| `checkout_completed` | created in GA from `page_view` on `/welcome` or `/welcome/decision-review` (Stripe's redirect after payment) | GA defaults |

`cta_location` is where the click happened: the landing section id, or
`header`, `footer`, `modal`, `main` (a subpage body), `unknown`.

Not measured: clicks inside the cookie banner (`data-track="off"`), and
closing a FAQ question (only opening counts). A consultation button counts
once, as `book_call`, never also as `select_content`.

**Production only.** `analytics.ts` loads gtag.js and sends events only on
`trendev.fr`: local builds and Vercel previews keep the banner and the logic
but send nothing, so test sessions and reviewers stay out of the data. To
check events, use GA's Realtime or DebugView on production, or read
`classifyLink` / `describeContent` in `check-positioning.mjs`. One test
session from `localhost` reached GA on 2026-12-05, before this guard existed;
filter Hostname `localhost` out if it shows up.

Implementation: `src/lib/journey.ts`. One delegated click listener classifies
links by their `href` (`classifyLink`, covered by `check-positioning.mjs`), so
components carry no tracking code beyond `data-track-type` /
`data-track-id` on the cards (`ServiceCard`), FAQ questions (`FaqItem`) and
project links (`HowWeDeliver`), which give `select_content` stable names. The consultation buttons navigate with
`window.location.assign`, which no link listener can see, so
`App.openConsultation` calls `trackConsultationOpen()`. Section views use an
IntersectionObserver mounted by `LandingPage`; a section on screen when the
visitor accepts is sent at that moment, so a first visit still counts the
hero.

Enhanced measurement also sends `scroll` (90% of a page), outbound `click`,
`form_start`, `file_download` and the rest of GA's defaults.

## GA property configuration

Property `landing-page` (`526514344`), web stream `main page`
(`G-G6NP1YWXS0`), managed from the TRENDev Workspace account.

| Setting | Value | Why |
| --- | --- | --- |
| Event data retention | 14 months (was 2, changed 2026-12-05) | Explorations cannot look further back than this; matches the 14 months `/privacy` states |
| Enhanced measurement, "Page changes based on browser history events" | Off (changed 2026-12-05) | The site sends its own SPA `page_view` with the right title; GA's history listener counted each navigation a second time |
| Custom dimensions (event scope, created 2026-12-05) | Section (`section_id`), Offer (`offer_id`), CTA location (`cta_location`), Contact kind (`contact_kind`), Call type (`call_type`), Clicked content type (`content_type`), Clicked content (`content_id`) |
| Custom metric (event scope, created 2026-12-05) | Time in section (`engaged_seconds`, seconds) | Sum or average it by Section to see which blocks are read | Needed to break events down by these parameters in reports and explorations |
| Key events (created 2026-12-05) | `begin_checkout`, `book_call`, `contact_email` (once per event, no value); `checkout_completed` (created without code from `page_view` where the URL contains `trendev.fr/welcome`, once per session, no value) | The outcomes that matter commercially |
| Search Console link | `sc-domain:trendev.fr` to the `main page` stream, linked 2026-12-05 | Search queries and landing pages next to on-site behaviour (Reports, Search Console) |

A renamed event or parameter in `journey.ts` must be renamed here and in GA
the same day, or the reports silently split.

## Reading it

- **Date range:** every standard report has a date picker at the top right
  (last 7 days, last 28 days, custom). Explorations are limited by the event
  data retention above, and the data deleted under the former 2-month
  setting does not come back.
- **How far people get:** the funnel exploration "Landing journey" (below).
  A path exploration starting from `section_view` would show the order in
  which sections are reached; not built yet, because a handful of visits
  does not draw a readable path.
- **Which offer:** Reports, Engagement, Events, `select_offer` or
  `begin_checkout`, broken down by `offer_id`.
- **Which CTA works:** the same events broken down by `cta_location`.
- **Which blocks are read:** the free-form exploration "Blocks read"
  (below).
- **What people open in each block:** the free-form exploration "What
  people open" (below), for example the Expertise cards, or which FAQ
  questions are opened.
- **Outcomes:** Reports, Engagement, Key events.

Results take 24 to 48 hours to appear in standard reports; Realtime and
DebugView show events within seconds.

### Saved explorations (issue #76, built 2026-12-07)

All three are in Explore, owned by the TRENDev Workspace account and shared
read-only with every user of the property. Their date range is the
exploration default, "Last 28 days"; change it in the Variables panel.
Visitors who refuse cookies are never measured, so read ratios, not volumes.

| Exploration | Technique | Definition |
| --- | --- | --- |
| Landing journey | Funnel, open funnel, breakdown Device category | 1 "Landing page view": `page_view` where `page_location` matches `^https://trendev\.fr/([?#].*)?$` (the home page, with or without a query or hash). 2 "Offers seen": `section_view` where Section = `offers`. 3 "Offer interest": `select_offer` or `compare_offers`. 4 "Conversion intent": `begin_checkout` or `book_call`. Each step "is indirectly followed by" the next, no time limit |
| Blocks read | Free form | Rows Section, columns Event name, values Event count and Time in section, filter Event name matches `^section_(view\|time)$`. Under `section_view`, Event count is the reach of each block; under `section_time`, Event count is the number of timed reads and Time in section their total in seconds |
| What people open | Free form, nested rows | Rows Clicked content type, Clicked content, CTA location; value Event count; filter Event name exactly matches `select_content` |

Reading notes:

- **Average time in a block** is Time in section divided by the
  `section_time` Event count on the same row: GA keeps a custom metric as a
  sum only, so there is no average column to add.
- **Rows cannot follow the page order** in a free-form table (GA sorts by a
  column, here Section alphabetically). The page order is `hero`,
  `why-choose`, `offers`, `how-we-deliver`, `how-we-work`, `expertise`,
  `services`, `technologies`, `faq`, `contact`.
- The funnel's step 1 filters on `page_location` rather than the
  `page_path` the site also sends, because `page_path` is not a registered
  custom dimension and is not worth one for this.
- The "Funnel" exploration dated 2026-12-05 is GA's untouched template
  (first visit, session start, page view, purchase), not one of these.

First numbers, last 28 days to 2026-12-06 (events since #74 and #75 shipped
on 2026-12-05):

- **Landing journey:** 7 users viewed `/`, 2 of them (28.6%) reached the
  offers (desktop 1 of 4, mobile 1 of 3), none went further.
- **Blocks read:** 13 `section_view`. `hero`, `why-choose` and `offers` were
  reached twice each, every other block once. 6 `section_time`: `hero` 2
  reads for 9 s in total, `why-choose` 1 read of 14 s, `offers` 1 read of
  8 s; `expertise` and `faq` 1 read each recorded with 0 s, which the 2 s
  minimum in `journey.ts` should rule out. Recheck once there is more data;
  if new reads still show 0 s, look at how `engaged_seconds` reaches GA.
- **What people open:** no `select_content` yet, and no `select_offer`,
  `compare_offers` or `book_call` either (Admin, Events, Recent events,
  2026-12-07); one `begin_checkout` was received.
