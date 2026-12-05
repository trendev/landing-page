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
- **How far people get:** a funnel exploration (Explore, Funnel exploration),
  to build once the journey events have reached GA: page view on `/`, then
  `section_view` for `offers`, then `select_offer` or `compare_offers`, then
  `begin_checkout` or `book_call`. A path exploration starting from
  `section_view` shows the order in which sections are reached.
- **Which offer:** Reports, Engagement, Events, `select_offer` or
  `begin_checkout`, broken down by `offer_id`.
- **Which CTA works:** the same events broken down by `cta_location`.
- **Which blocks are read:** Explore, free form: rows Section, values Event
  count (filtered on `section_view`) and Time in section (filtered on
  `section_time`).
- **What people open in each block:** `select_content` broken down by
  Clicked content type, Clicked content and CTA location (for example the
  Expertise cards, or which FAQ questions are opened).
- **Outcomes:** Reports, Engagement, Key events.

Results take 24 to 48 hours to appear in standard reports; Realtime and
DebugView show events within seconds.
