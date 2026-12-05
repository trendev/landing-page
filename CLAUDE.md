# CLAUDE.md

Guidance for working in this repo.

## Introductory booking update (7 November 2026)

Consultation CTAs now navigate directly to `CALENDLY_URL`; the consultation modal has been removed. The free introductory call is 20 minutes, for fit and next-step clarification, with no required preparation and no free audit promise. This supersedes modal-specific guidance below. Paid Advisor/Advisor+ working sessions use `ADVISORY_BOOKING_URL` from the welcome page: a dedicated 60-minute calendar, counted within subscription capacity, with no additional checkout. The public introductory event was verified at 20 minutes. The welcome page and Calendly link do not verify subscription status; identify the client by their checkout email. Prices and contractual service definitions are unchanged.

## What this is

Single-page marketing landing page for **TRENDev Consulting** (Fractional CTO,
AI, Cloud, DevOps, Web3). Static site, no backend.

## Commands

```bash
npm run dev        # dev server at http://localhost:3000 (opens a browser)
npm run typecheck  # tsc --noEmit — run before considering work done
npm run build      # production build to ./build, every route prerendered
```

`node scripts/check-seo.mjs` (after a build; deploy.yml runs it too) checks the
prerendered output: per-route canonical/title/robots, one H1, parseable
JSON-LD, sitemap contents. `node scripts/check-positioning.mjs` runs dependency-free content/render smoke
checks through Vite and React SSR (with test checkout). It does not replace
responsive browser QA. `node scripts/check-offers.mjs` (issue #59) guards the
commercial and contractual invariants: frozen prices, a keyed comparison whose
existing columns match a snapshot, a one-off offer never described as monthly
(copy and JSON-LD), the Decision Review checkout as the landing page's only
checkout with the recommended call beside it, Annex parity (A/B/C against
`serviceDescriptions.ts`, A/B against v1.0), drafts never current, and every published FAQ id still present. `npm test` runs both
content scripts; deploy.yml runs it before the build. No linter is configured.

## Architecture

- `src/main.tsx` — React entry; mounts `App`, imports `styles/index.css`.
- `src/app/App.tsx` — **composition root only**: route switch (`useRoute`) +
  the consultation-modal state shared by Header and all pages + the
  cookie-consent banner state (Footer reopens it), plus
  WeaveBackground/Header/Footer chrome. Keep it thin; don't add markup here.
- `src/app/router.tsx` — hand-rolled client router (**do not add
  react-router**): `useRoute()`, `navigate()`, `Link`, flat route table
  (`/`, `/advisory`, `/services/:slug`, `/terms`, `/terms/:date`, `/legal`,
  `/privacy`, `/welcome`, `/faq`).
  It also exports `useHash()`, a **separate** store from `useRoute()`: the route
  snapshot is `pathname` only, so a hash change notifies nothing (`navigate()`
  skips `notify()` on a same-path move, and on `popstate` the pathname snapshot
  is unchanged). `/faq` needs the hash to expand and scroll to a deep-linked
  answer. Don't fold the hash into the pathname snapshot instead — that
  re-renders the whole landing tree on every `/#section` click.
  Handles `/#section` hash links from subpages, scroll-to-top, and GA SPA
  pageviews (via `useDocumentMeta`). Deep links resolve because every route
  is prerendered to its own HTML file (see **Prerendering** below);
  `src/app/staticRoutes.ts` lists them — **keep its static part in sync with
  `matchRoute`** (service slugs and Terms dates are derived from the data).
- `src/pages/` — one component per route: `LandingPage` (owns the
  landing-only modal state: DetailModal), `AdvisoryPage` (the
  offers page: 4 cards + `ComparisonTable`), `ServicePage`
  (data-driven by slug), `TermsPage` (versioned), `LegalPage`, `PrivacyPage`,
  `WelcomePage` (post-purchase onboarding, issue #18), `FaqPage` (the
  knowledge base: search + topic pills + accordion, and the only emitter of the
  site's `FAQPage` JSON-LD), `NotFoundPage`;
  `legalLayout.tsx` is the shared legal-page shell.
- `src/components/` — one component per page section (Header, Hero,
  WhyChoose, Offers, HowWeDeliver, Methodology, Expertise, Services,
  Technologies, Faq, Cta, Footer). `ServiceCard` is the shared card for the Expertise + Services grids.
  `Methodology` is the `Understand → Prioritize → Execute → Scale` step
  indicator + qualitative outcomes. `Offers` (`#offers`, placed right after
  WhyChoose) is the landing page's **single offers section: the 4 public
  offers and nothing else**: the featured CTO Decision Review card (price,
  checkout) then one card each for CTO Advisor, CTO Advisor+ and Fractional
  CTO (no prices, linking to `/services/*`), plus "Compare all four offers"
  (`/advisory`). It also carries the legacy `#engagements` anchor. The old
  "separately scoped assessments" (CTO Audit, AI Readiness, Scale Blueprint,
  90-Day Plan) and the "Technical assessment & due diligence" row were
  orphans not tied to any offer; they are now the Fractional CTO card's
  "Typical scoped missions" (`missions`). Don't add a fifth card, an
  assessment block or a delivery card back.
  `EngagementModels` was removed when issue #19 decided its fate: it was
  generic, unlinked filler duplicating messaging already covered by Hero,
  Offers, WhyChoose and Services, and it did not fit the premium boutique
  positioning `/advisory` was built for.
  `EngagementModes` (a 6-row need → engagement table) was removed when the
  offers were consolidated: it duplicated `Offers` and listed assessment and
  delivery rows as if they were offers. `HowWeDeliver` (senior leadership + trusted repeat partners, the
  advice-to-delivery safeguards, and anonymised `proofCases`) carry the
  firm-level positioning of issue #47. `ScopeBoundaryNote` is site chrome shown
  on `/advisory` and the two Advisor `/services/*` pages, **beside** the frozen
  Annex exclusions, saying they bound the subscription, not the firm.
  `ConsentBanner` is the cookie banner (see the consent section below).
  `BackLink` is the return path every subpage must render (see below).
  `FaqItem` (one disclosure) and `FaqSearch` (input + topic pills + result
  count) build `/faq`; `Faq.tsx` is now only the landing-page **teaser**,
  rendering `featuredFaqs` through the same `FaqItem` so the two surfaces
  cannot drift. `MediumStoriesLink` (issue #52) is the one outbound link to the
  Medium publication shared by both FAQ surfaces (the footer links it too). It
  is a **plain link on purpose**: an embed or a client-side RSS fetch is a
  third-party request, which would fall under the cookie-consent rules and
  `/privacy`.
  `TierCta` is the shared purchase CTA, and `ComparisonTable` the 4-offer
  comparison (cards below `lg`, table from `lg`); both are used by
  `/advisory` and `/services/*` only. **The landing page has no
  pricing/subscription section**; its one price is the CTO Decision Review card
  in `Offers` (the other three offer cards there carry no price); see the
  commercial guardrails below.
- `src/components/modals/` — `Modal` is the shared backdrop wrapper;
  `DetailModal` / `ConsultationModal` build on it.
- `src/components/icons/GithubIcon.tsx` / `MediumIcon.tsx` — inline brand marks
  (lucide v1 dropped brand icons; do not re-add an icon dependency for them).
- **All page copy lives under `src/data/`**, not in components:
  - `content.ts` — landing sections (expertise, services, whyChoose, projects,
    methodologySteps, outcomes, engagementModes (the 3 offer cards beside
    the Decision Review, by need; Fractional CTO carries `missions`),
    deliveryPrinciples, adviceSafeguards, proofCases) plus `navLinks`,
    `legalLinks`, `CALENDLY_URL`, `DELIVERY_ENQUIRY_EMAIL`,
    `GENERAL_ENQUIRY_EMAIL` (the written first contact, issue #65),
    `DELIVERY_CTA_LABEL`, `GITHUB_URL`, `MEDIUM_URL` (the "Tales of a CTO"
    publication, issue #52).
    **`proofCases` are anonymised and source-grounded only**: never name a
    client, never add an undocumented metric or sector label, never merge
    unrelated assignments, and keep company size / engineering headcount /
    squad count distinct.
  - `positioning.ts` — buyer-facing hero, section introductions and advisory
    page chrome. Address founders, growing startups and investors with simple
    service categories, then substantiate them with anonymised proof.
    Present TRENDev as the consultancy, not an individual’s personal brand.
    Do not name the founder, describe founder-led delivery, or make a single
    person the selling point in marketing, FAQ or onboarding copy. Keep
    required legal identification intact. Proof describes experience brought
    to engagements, not invented company history. No invented permanent team.
    **Never mention "MVP"** (or "minimum viable product") in public copy:
    the audience is investors, private equity, family offices and founders,
    and to them it reads as unserious (owner, 2026-12-03). Describe a launch,
    a platform or a first release instead. `check-positioning.mjs` enforces it.
  - `faq.ts` — the knowledge base (~44 entries across 5 topics) behind `/faq`
    and the landing teaser. **Single source of truth**: the teaser renders
    `featuredFaqs` (the `featured` flag) from this same array, so there is no
    second copy of any question. Each `id` is a **published, permanent URL**
    (`/faq#do-we-need-kubernetes`) — reword a question freely, never rename its
    id. Answers carry `**bold**` and `[text](/path)` only, parsed by
    `@/lib/inlineMarkup` (~35 lines); **do not add a Markdown dependency** for
    this. The cancellation/refund/capacity/tax answers restate the Terms
    closely and link to `/terms#...` on purpose: that wording already exists in
    four places and this must not become a fifth that contradicts a contract.
    Keep the module free of React/lucide imports so it stays Node-importable.
  - `pricing.ts`: the 4 frozen offers (each with an explicit `billing` mode),
    the comparison (`values` keyed by `TierId`, so a column cannot shift),
    `PRIMARY_CTA_LABEL`, `PREREQUISITE_NOTE`, and the `DECISION_REVIEW_*`
    copy (summary, "recommended" call note, call button label, boundary note).
  - `productVisuals.ts`: the product icon of each offer (issue #61), keyed by
    `TierId`, the same artwork as its Stripe Product image (documented in
    `docs/product-icon-family.md`). `ProductIcon` renders it, always beside the
    product name (`alt=""`), on the four named offers only: never on the
    separately scoped assessments or generic categories. Pages load the small
    WebP derivatives (`node scripts/generate-product-icons.mjs`, needs `cwebp`),
    never the 1254px masters (`check-offers.mjs` guards both). A new artwork gets a new `-v2` file, not an
    overwrite.
  - `stripe.ts` — `STRIPE_PAYMENT_LINKS`, **selected by environment**: test
    links under `vite` (dev), live links under `vite build`, overridable with
    `VITE_STRIPE_MODE=test|live`. Use the override when previewing a production
    build locally, which would otherwise point at real checkout.
    **Live links are filled in** (created 2026-08-23, issue #16, mirroring the
    test links field-for-field) and the temporary `deploy.yml` test-mode pin
    was removed in the same change, so a deploy from `main` is live checkout —
    merge timing is the go-live switch. An empty link ⇒ that purchase CTA falls
    back to the consultation modal. All four links complete at `/welcome` via
    `after_completion.redirect`. `STRIPE_PORTAL_LOGIN_URL` (issue #17) is the
    per-mode Customer Portal login page, empty until the owner activates the
    portal's no-code link in the matching Dashboard mode; while empty,
    `/welcome` hides its "Manage billing" block. Payment Links and the portal
    login page are public URLs, **not secrets** — do not move them into `.env`
    (it is gitignored, so CI would need secrets for values that aren't secret,
    and the deployed link set would stop being reviewable in the diff).
  - `serviceDescriptions.ts` — versioned service definitions (issue #14),
    v1.0 (2026-09-01). The Advisor/Advisor+ text must stay word for word
    identical to Annex A/B of the current Terms version; a parity check is
    cheap to re-derive, a silent divergence is a contractual problem.
  - `terms/` — dated, **immutable** Terms of Service versions + registry
    (issue #15; see `docs/legal-versioning.md` before touching anything here).
    The registry is **lazy**: each version's text is a separate `import()`
    chunk, so the ~14 kB of legal prose per version never lands in the main
    bundle. Only `termsVersionSummaries` (date/version/status, used by the
    history nav and the dated-route 404 check) is eager, and it has to be kept
    in sync with its module by hand. Each version ends with **Annex A/B**, a
    frozen copy of the CTO Advisor and CTO Advisor+ service descriptions, which
    is how the accepted scope stays immutable without a dated `/services`
    route. Never replace those copies with an import from
    `serviceDescriptions.ts`: live data inside an immutable contract defeats
    the point.
  - `legalPages.ts` — legal notice + privacy content.
  - `welcome.ts` — `/welcome` onboarding copy (issue #18). Stripe redirects
    here after checkout, but the page is **static and unauthenticated**: it
    reads no Stripe data, holds no customer state and sends no email. Billing
    communication stays with Stripe. Onboarding is a prefilled `mailto`, not a
    form tool, so no third-party processor is added that `/privacy` would have
    to disclose. The **"Manage billing" block renders only when
    `STRIPE_PORTAL_LOGIN_URL` is filled** for the current mode (issue #17): the
    portal login page has the buyer authenticate with their checkout email, so
    a public static URL resolves each buyer to their own subscription — but a
    dead or generic URL is worse than none, hence the empty-string gate.
- `src/types.ts` — shared types. `src/hooks/` — `useBodyScrollLock` (scroll
  lock), `useDocumentMeta` (per-route title/description/canonical/robots +
  the og/twitter tags mirroring them + GA SPA pageview). It is the **single
  source of a page's meta**: at build time the same call is recorded and
  written into that route's static HTML. The landing head lives in
  `src/data/siteMeta.ts`, which fills `index.html`'s `%SITE_*%` placeholders
  (plugin in `vite.config.ts`) and is what the hook restores on `/` — never
  read the defaults back out of the DOM, since a prerendered subpage's head
  is no longer the landing one. Every route is a real crawlable page, so a
  route that should stay out of search (`/welcome`) must pass `robots:
  "noindex"`, which also keeps it out of the sitemap.
- `src/lib/analytics.ts` — consent-gated Google Analytics loading. See
  **Cookie consent** below before touching anything analytics-related.
  `src/lib/journey.ts` adds the visitor-journey events (`section_view`,
  `section_time`, `select_offer`, `compare_offers`, `begin_checkout`,
  `book_call`, `contact_email`, and `select_content` for every other click),
  all through the same consent gate, and only on `trendev.fr` (local builds
  and previews send nothing): one delegated click listener classifies links
  by `href`, so components carry no tracking code beyond `data-track-type` /
  `data-track-id` on cards, FAQ questions and project links.
  Event and parameter names are mirrored in GA (custom dimensions, key
  events): rename both together. GA property settings and how to read the
  journey: `docs/analytics.md`.

## Conventions

- Import from `src` via the `@/` alias (e.g. `@/data/content`). The alias is
  defined in **both** `vite.config.ts` and `tsconfig.json` — keep them in sync.
- Styling is Tailwind utility classes inline; theme tokens (colors, radius) are
  CSS variables in `src/styles/theme.css`. `tailwind.css` uses
  `source(none)` + an explicit `@source` glob, so new files under `src/` are
  picked up automatically.
- The `projects` array renders **inline** at the **top** of `HowWeDeliver`,
  before the anonymised proof cases: named work a visitor can check right
  away. It is **one** card: the eyebrow "Recent projects", then a headline
  that **sells the value the projects prove**, at section-heading scale
  ("Speed and rigour, proven in the field."), and one line saying how. Never
  a headline that merely describes the list ("Named projects you can check
  for yourself" was rejected as flat, 2026-12-03) and never "our own"
  projects. Then one compact sub-block per project, divided side by side
  from `md`. Keep it
  synthetic: the page is long. There is no projects modal any more: it hid
  the work behind a click. **Each sub-block's heading (`title`) states the value TRENDev brings**,
  readable on its own. Above it, the project name reads as a name (bold
  accent, larger than the body copy, one step under the heading: it is
  checkable proof, not a footnote) with `context` as a quiet muted label
  beside it; then one short sentence, at most three highlights and a link.
  **Write for investors, private equity, family offices and founders, not
  engineers**: outcomes and stakes (strategy, advanced security, speed),
  never a technology list (no OAuth/OIDC, REST, Rust, React…);
  `check-positioning.mjs` rejects that jargon and long copy. Two are public:
  Aurion (`https://aurion.network`, a platform for auction houses covering
  any item auctioneers sell, from art to vehicles: never "the art market"
  only), whose heading is "Specified, structured
  and built in under three months": past tense on purpose, the speed is
  credited to detailed specifications structured fast, and no "launch"
  wording that reads as a future deadline. "Under three months" is the
  owner's figure (2026-12-03). And the NFR Management Framework, "our
  improved, proven delivery method", whose heading is that it puts entire
  projects back on track across every team: TRENDev uses it to reframe whole
  multi-team projects and transformations, not only before a launch. Between
  Agile and the V-model, AI-assisted, matching its two Notion introduction
  pages.
  `hidden: true` entries (WIP: UnleakTrade, PoLN) stay filtered out; keep
  the data, flip the flag to publish. Prose writes "V‑model" with a
  non-breaking hyphen so it never wraps as "V-/model".

## Commercial & legal guardrails (epic #12)

- Exactly **4 public offers**: CTO Decision Review €1,500 **one-time**, up to
  4 hours **in total** (issue #59, approved 2026-11-10) · CTO Advisor
  €1,500/mo · CTO Advisor+ €2,500/mo (recommended) · Fractional CTO from
  €6,000/mo (contact-only, never self-service). Names and prices are frozen
  (issues #13, #59). Never present the review as monthly, as eight hours, or as
  a cheaper audit; `billing`, not the price label, decides how it is described.
- **CTO Decision Review can be bought directly; the call is recommended, not
  required** (owner decision, 2026-11-10, reversing the call-first rule of the
  first #59 draft), and it is actively sold: a "Best way to start" badge
  (`badge`, shaped like Advisor+'s "Recommended", which Advisor+ keeps, but in
  the amber `--highlight` token so the two read differently) and an
  accent CTA "Get your Decision Review" (`cta.kind:
  "checkout"`, `STRIPE_PAYMENT_LINKS["cto-decision-review"]`, payment mode,
  quantity 1, live and test), always with "Book a free 20-minute call first"
  beside it. Terms v1.1 §15 then has the question agreed in writing before any
  work starts, with a full refund if TRENDev declines it before work starts.
  It completes at `/welcome/decision-review`, which has no paid-session
  calendar and no billing portal.
- Every displayed price carries **"excluding applicable taxes"** — never
  present 20% French VAT as universal.
- **Stripe Tax is registration-gated, and registrations are per-mode.**
  `automatic_tax[enabled]=true` only runs the calculator; with no active
  `tax.registration` for the customer's jurisdiction it returns 0% and
  `taxability_reason: not_collecting`, and `tax.settings.status: "active"`
  still reads healthy. Test-mode registrations never apply to live mode, so a
  passing test purchase is not evidence about live. Before touching anything
  tax-related, check `GET /v1/tax/registrations` in **both** modes. Full
  verified state: `docs/stripe-acceptance-evidence.md`.
- The internal maximum day rate is deliberately **not published anywhere in
  this repo** — do not add it.
- The prerequisite note (`PREREQUISITE_NOTE`, "before starting an
  engagement") must stay adjacent to the subscription purchase CTAs, and
  `DECISION_REVIEW_PREREQUISITE_NOTE` ("Recommended: … before purchase. You
  can also buy directly …") beside every Decision Review purchase CTA.
- **Every subpage renders a `BackLink`.** The site is a single-page app with
  deep-linkable routes, so a visitor can land on `/advisory`, `/services/*`,
  `/terms`, `/legal`, `/privacy` or `/welcome` straight from search or a
  shared link with no history to go back to. The header logo goes home too, but it is not an
  obvious affordance. `/services/*` points back at its parent `/advisory`;
  everything else points at `/`. `BackLink` is `print:hidden`, so it never
  reaches the Terms PDF.
- **The Hero's two CTAs come first** (issue #67). It speaks to an investor
  preparing a funding decision: the paragraph says TRENDev assesses whether a
  launch or transformation plan is credible, then that a portfolio company can
  engage it to build, lead the team or take over a migration. Two buttons
  carry it, with **hero-scoped labels** in `positioning.hero`:
  "Discuss an investment decision or a project" (the same free
  introductory call; it names both audiences, since a founder or project
  sponsor is not making an investment decision) and
  "Explore our delivery work" (`/#how-we-deliver`, the hero's only link
  there). The written-contact link (issue #65) is a subdued text link
  underneath and must not be promoted to a third button. The hero no longer
  links `/advisory`; the nav, `#offers` and the closing `Cta` still do. The
  current projects render inline in `HowWeDeliver` (see `projects` under Conventions).
- **Two funnels, two buttons — never merge them.** Booking a consultation and
  subscribing are different intents:
  - "Book a free CTO consultation" / "Schedule Free Consultation"
    (`PRIMARY_CTA_LABEL`) opens `ConsultationModal`, which must stay purely
    about booking the call. **Do not put offers, prices or subscribe links in
    it** — that was tried and it made the funnel ambiguous.
  - "See CTO advisory plans" (`SECONDARY_CTA_LABEL` → `ADVISORY_PATH`) is the
    separate, visually distinct CTA for a visitor who already knows what they
    want. It lives in the closing `Cta` section and the nav (the Hero swapped
    it for the delivery button in issue #67), and lands on `/advisory`.
- **A third intent: delivery.** "Discuss a delivery project"
  (`DELIVERY_CTA_LABEL` → `DELIVERY_ENQUIRY_EMAIL`, a prefilled mailto) is for
  tailored implementation work. It is not a tier, has no price and must never
  route to Stripe checkout; advisory is never a prerequisite for it.
- **A fourth path: written first contact, no meeting required** (issue #65).
  "Prefer to start in writing? Tell us what you're deciding." (hero) and
  "Prefer email? Write to contact@trendev.fr" (`#contact`, showing the bare
  address as the fallback) both use `GENERAL_ENQUIRY_EMAIL`: a general subject,
  never the delivery one, and a prompt that asks for no documents. They stay
  text links, never a form, backend or CRM (the future intake app is a
  separate issue). An email does not replace the free call required before an
  Advisor/Advisor+ subscription. `check-positioning.mjs` guards all of this.
- **Technology Oversight is positioning, not an offer.** It is how the existing
  offers are explained to investors (independent CTO judgment on evidence,
  risks and decisions). Never add a fifth card, a portfolio retainer, an
  "AI-powered audit", continuous monitoring or a promised speed gain. The hero
  leads with decisions ("Make technology decisions you can defend.") and keeps
  founders and software teams as explicitly welcome as investors.
  Team maturity (investor card) is described through observable capabilities:
  role coverage, reliance on key people, review practices. Never individual
  ratings, a verdict from commit counts, or a judgement on the incumbent CTO.
- **TRENDev advises, leads and delivers.** The Advisor exclusions ("TRENDev
  advises, your team decides and executes", no hands-on implementation) are
  the subscriptions' scope, frozen in the Terms annexes — not a firm-wide
  limit. Don't write absolute "we never implement" or "no commercial interest"
  claims anywhere; use the disclosed-relationship safeguards instead. Present
  delivery as senior technical leadership with trusted repeat partners — no invented team size,
  partner names or availability commitments.
- **Do not put a pricing/subscription section on the landing page.** The
  landing page stays Fractional-CTO-oriented end to end; a subscription block
  mid-page confuses the narrative. The offers live on `/advisory` (all four
  cards + `ComparisonTable`) and `/services/*` (full descriptions). This was
  tried the other way and reverted twice — the landing page links out, it does
  not host the plans. The **one exception** is the CTO Decision Review card at
  the top of `#offers` (issue #59): a single one-off entry offer with its price,
  above the three unpriced offer cards.
  `check-positioning.mjs` allows exactly that price above the FAQ and no
  monthly one.
- Terms versions are immutable once their PDF is committed: publishing a
  change means a new dated module under `src/data/terms/`, a new PDF
  (`node scripts/generate-terms-pdf.mjs <date>`); the dated route is
  prerendered from the registry automatically — never edit an accepted version. Full workflow: `docs/legal-versioning.md`.
- **Terms v1.1 (2026-11-10) is the current version**, approved by the owner on
  2026-11-10 (issue #59): v1.0 plus a one-off §15 and Annex C for CTO Decision
  Review, Annexes A/B byte-identical. It is served at `/terms` and takes
  effect the day it was approved, so the pre-effective note stays dormant (the
  draft's proposed 2026-12-01 date was dropped). Its text is frozen like
  v1.0's. The registry
  serves the newest **non-draft** version, so a future draft never displaces
  it; see `docs/legal-versioning.md`.
- **Terms v1.0 (2026-09-01) is superseded** (status only, 2026-11-10) and keeps
  governing the subscriptions accepted under it (§14). It was frozen on 2026-08-19, then rewritten **in place** on 2026-08-21
  after the deep legal review of 2026-08-19 and the owner's decisions on it:
  same version, same date, same route, same PDF filename. That was legitimate
  only because, on 2026-08-21, the version had not yet reached its effective
  date and had never been accepted: `LIVE_PAYMENT_LINKS` was still empty, so no
  purchase was possible. **That window is closed**, twice over: live checkout
  has been reachable since the 2026-08-25 deploy, so the version is purchasable
  whether or not anyone has bought yet, and its effective date passed on
  2026-09-01, so it is in force.
  **Do not do it again.** From now on the text is frozen absolutely:
  `status` is the only field that may change, only to `"superseded"`, and any
  correction means a new dated module with this one left online. A version that
  is not yet approved ships as `status: "draft"`, which renders a
  pending-legal-review banner that must stay until approval. An `effective`
  version whose date is still in the future renders a third, self-expiring note
  saying it is the version accepted at checkout today and governs from the date
  of purchase. That note is **currently dormant**: it existed for the
  2026-08-25 → 2026-09-01 window, when checkout went live a week ahead of
  v1.0's date and `/terms` was the only surface not already saying so (Terms
  Sections 3 and 14 and the Stripe consent message all did), and it stopped
  rendering on its own when the date arrived. Keep it — it is generic over any
  effective version published ahead of its date. All three banners are site
  chrome, never contract text, and the pre-effective one is `print:hidden` so a
  regenerated PDF stays byte-identical.
- **Publishing a new Terms version does not require recreating the Stripe
  Payment Links.** Only `consent_collection` is create-only; `metadata`,
  `subscription_data.metadata` and `custom_text` are all accepted by
  `POST /v1/payment_links/{id}`, so the recorded URL and the consent message
  repoint in place and the `buy.stripe.com` URLs survive.
- **The online Terms cover the self-service offers only**: the Advisor tiers
  (v1.0) and, from v1.1, CTO Decision Review (Annex C). Per §1, Fractional
  CTO is out of scope: it is contact-only and contracted per engagement. Don't
  reintroduce Fractional CTO clauses or an annex for it into the Terms.
- The owner's standing steer on legal scope, from the 2026-08-19 review: keep
  it simple and proportionate to a small consultancy selling advice. Approved
  changes were the ones above; expressly declined were lawyer/accountant
  registers, per-purchase evidence schedules beyond what Stripe already stores,
  approved-country and multi-country tax policy, arbitration, rewording the
  Meaux jurisdiction clause, extending confidentiality past 5 years, and extra
  boilerplate (force majeure, order of precedence). Don't re-propose them.
- What Stripe checkout must record (issue #16 input):
  `docs/stripe-acceptance-evidence.md`.

## Cookie consent (CNIL / GDPR)

Analytics is **opt-in**, and the implementation has to stay that way:

- `index.html` defines only `dataLayer` + the `gtag` stub and calls
  `gtag('consent','default', …)` with everything **denied**. It must not load
  `gtag.js` and must not call `gtag('config', …)`.
- `src/lib/analytics.ts` is the only place that injects the Google script, and
  only after an explicit accept. Consent Mode alone is not enough: with
  `analytics_storage: denied` gtag.js still loads and still pings Google, and
  GA4 is not a CNIL-exempt audience-measurement tool. Refusing must mean **no
  request to Google at all**.
- Refusing must be as easy as accepting: keep the two `ConsentBanner` buttons
  the same size, side by side, one click each. No pre-ticked state, no
  dismiss-as-consent (the banner only offers Cancel once a choice exists).
- Withdrawal must stay reachable: the footer "Cookie settings" button reopens
  the banner, and choosing Refuse deletes the `_ga*` cookies.
- The choice lives in `localStorage` under `trendev.analytics-consent`.
- `/privacy` (`src/data/legalPages.ts`) describes all of the above. **Change
  the gating and you must change that copy in the same commit.**

## Design direction (2026 dark rebrand)

The site uses a **dark, navy, glassmorphic** look over an animated woven-wave
background. Visual reference
(Figma): https://www.figma.com/design/tPzPmXtsgZpjji318sUPUU

- **Brand accent is the single source of truth.** Keep `--accent` in
  `theme.css` as the brand cyan (currently `#25D8EC`, matching the Figma comp). Components must reference the `accent` token
  (`bg-accent`, `text-accent`, `border-accent/30`) — never hardcode cyan hexes.
- **One secondary colour: `--highlight`** (amber `#FFB547`, issue #59). It
  marks the CTO Decision Review's "Best way to start" badge and card border
  only, so that badge never reads as Advisor+'s cyan "Recommended". It is not
  a second brand colour: CTAs, links and focus stay on `accent`.
- **Dark palette** (add as tokens, don't sprinkle literals): background layers
  `#0A1430` -> `#070C1C` -> `#04060D`; text `#F1F4FF` (primary) / `#9DAFD8`
  (secondary) / `#6F7EA6` (muted).
- **Glass recipe** for panels/cards/nav: use the shared `.glass` utility
  (`theme.css`) — a translucent dark fill (`bg-card/55`), `border-white/12`, soft
  dark shadow. Its 60px blur is a latent cost (a box-shadow rasterises over its
  whole blur area, ~38 times on this page); if raster savings are ever needed,
  ~32px is nearly free visually. Left at 60px because the saving could not be
  demonstrated — don't trade the look for an unmeasured win. **No `backdrop-filter` in `.glass`.** `backdrop-blur` over the
  animated `WeaveBackground` re-rasterizes every frame; with ~30 cards on the
  page that pins the GPU and stalls the canvas. Only persistent/transient chrome
  that overlaps *scrolling* content (Header, modal panels, the consent banner
  strip — a handful of small elements at most) may add `backdrop-blur-md`
  locally.
- **Colour changes go through the tokens** in `src/styles/theme.css`; don't
  restyle per-component with literals. The `App.tsx` root stays transparent so
  the `WeaveBackground` canvas shows through.
- **Visual changes don't touch copy.** Restyling is visual only — don't rewrite
  marketing copy as part of it; positioning copy changes are their own,
  deliberate change.
- **Section rhythm.** Sections own their vertical spacing via `py-12 sm:py-16`
  (bottom-only intro sections use `pb-12 sm:pb-16`); the background runs
  continuously, so there are **no** per-section `bg-*` bands — the glass cards
  separate content. Keep this scale when adding sections; adjacent sections
  already stack their padding, so don't pile on more.

## Background: `WeaveBackground`

- `src/components/WeaveBackground.tsx` — a self-contained **WebGL** component
  rendering an animated draped woven-fabric surface (per-pixel lighting, a
  satin highlight that rolls across the folds, cyan catching the crests). It is
  the hero of the dark look; it is **not** a static gradient.
- Mount it once in `App.tsx` as the first child of the root, fixed behind all
  content: `className="fixed inset-0 -z-10"`. The root must be dark (or
  transparent) so the canvas shows through.
- It is responsive (fills the viewport, DPR-aware), dependency-free, and
  degrades gracefully: a static gradient when WebGL is unavailable, and a single
  still frame when the user prefers reduced motion.
- Tunables live in the `CONFIG` object at the top of the component (`speed`,
  `twill`, `drapeScale`, `sheen`, `mouse`, `knee`, `highlight`, `quality`). It
  reads `--accent` from the document so it stays in sync with the brand token.
  (There used to be a `density` knob; it was always dead — the uniform was
  uploaded but never read, and the thread cell size is hardcoded in the shader.)
- **`CONFIG.highlight` is a readability setting, not a look setting.** The
  shader ends with a proportional rolloff that caps how bright the satin crests
  may get: brightness is compressed and fed back into the colour, so the crests
  keep their cyan hue and the weave keeps its structure, but the whole canvas
  stays under a relative luminance of ~0.053. That ceiling is what lets
  `text-muted-foreground` (`#9DAFD8`) survive on the bare background at 4.7:1.
  Without it the crests reach L 0.80 — brighter than pure cyan — and body text
  over them measures **1.0:1, i.e. invisible**; that was the bug this cap fixed.
  The shader's other two darkeners cannot stand in for it: the thread gaps and
  the vignette are *spatial*, and the vignette is at its brightest dead centre,
  exactly where the centred hero copy sits. **Raising `highlight` re-breaks
  every unglassed paragraph on the site** (the hero subhead and each section
  intro). If you change it, re-measure the worst case rather than eyeballing it.
- **Performance (a full-screen shader is the page's heaviest cost):** it renders
  the canvas at **0.6x** internal resolution (soft weave hides the upscale),
  caps the animation to **~30fps**, uploads static uniforms once, and **pauses
  on `visibilitychange`** when the tab is hidden. Keep these. The other half of
  the budget is the glass rule above — never reintroduce `backdrop-blur` on the
  content cards that sit over this canvas.
- **Never freeze the weave while the user scrolls.** This was tried as a perf
  win and reverted on sight: the background stopping the moment you touch the
  page reads as jank, not as smoothness, whatever the frame numbers say. The
  animation runs continuously whenever the tab is visible. The shader
  is driven by an accumulated `clock` rather than wall-clock time, so returning
  to a hidden tab resumes where it stopped instead of jumping forward.
- **Adaptive resolution.** 0.6x is the *starting* quality, not a fixed one.
  A full-screen fragment shader costs exactly what it covers in pixels, so the
  component measures the real interval between drawn frames and steps down
  `CONFIG.quality` (`0.6 → 0.5 → 0.42 → 0.34`) when a device cannot hold the
  frame budget; at the bottom step it shades ~3x fewer pixels. It is
  **downgrade-only by design** — stepping back up on a device sitting right at
  the threshold oscillates, and a canvas resizing back and forth is far more
  distracting than a slightly softer weave. The first 30 frames are ignored so
  page-load layout is not blamed on the shader, and `pause()` resets the window
  so a hidden-tab gap never counts as a slow frame. A device that can hold 30fps
  never leaves 0.6x.
- **Every buffer reallocation repaints synchronously.** Assigning
  `canvas.width/height` clears the drawing buffer to transparent; if the redraw
  waits for the next throttled rAF, the browser composites an empty canvas and
  the whole background flashes black. That was the "black flash on the first
  scroll" bug: the governor's first downgrade lands ~2s after load, exactly
  when the visitor starts scrolling. `resize()` therefore calls `paint()`
  itself, and skips reallocating when the size is unchanged. The canvas is
  sized to `100lvh`, not `innerHeight`, so the mobile address bar collapsing
  on scroll never reallocates (or rescales) it.
- **Uniform-only work belongs on the CPU.** The light direction, half vector,
  `cos/sin(twill)` and the thread-cell reciprocal are computed once per frame
  (or per resize) and passed in as uniforms. They used to be recomputed in every
  fragment — two `normalize()`s and a `sin`/`cos` pair on every pixel of a
  full-screen quad. Don't move them back into the shader for readability.

## PR previews (Vercel)

`vercel.json` makes Vercel a **preview-only** host: each PR branch gets a
preview URL so changes can be reviewed visually before merge. Production stays
on GitHub Pages (`deploy.yml`) — do not move it.

- `git.deploymentEnabled.main: false` — Vercel never builds `main`, so there is
  no Vercel production deploy. Don't remove it or attach `trendev.fr` there.
- `buildCommand` pins `VITE_STRIPE_MODE=test`: a `vite build` otherwise selects
  the **live** Payment Links, and a preview must never lead to real checkout.
- Previews run the same `npm run build`, so they are prerendered too; Vercel
  serves the real route files first and the catch-all rewrite to `/index.html`
  only catches unknown paths (`main.tsx` then renders client-side instead of
  hydrating, since the prerendered path does not match).
- Vercel marks preview URLs `X-Robots-Tag: noindex` itself.
- The project is `landing-page-31rm` (team `umbratrade`). The *other*
  `landing-page` project in that team deploys `unleaktrade/landing-page`, a
  different repo. Leave it alone. The dashboard also sets Output Directory
  `build` and "Only build Preview deployments", so a branch without
  `vercel.json` cannot produce a production build either.

## Prerendering (SEO)

Every route ships as fully rendered static HTML with its own head, then
hydrates. Before this, all routes served one empty `#root` with the landing
title and `canonical=/`, so non-JS crawlers and link previews saw every
subpage as a blank duplicate of the home page.

- `npm run build` = client build, then `vite build --ssr src/entry-server.tsx`
  (to `build-ssr/`, deleted afterwards), then `scripts/prerender.mjs`, which
  renders each path in `src/app/staticRoutes.ts` into `build/<route>.html`
  **and** `build/<route>/index.html` (GH Pages answers `/faq` from `faq.html`
  with a 200; a directory alone 301s to `/faq/`, and canonicals are
  slash-less), plus `404.html` (NotFound, `noindex`, no canonical),
  `sitemap.xml` (indexable, self-canonical routes only) and `robots.txt`.
  `deploy.yml` has no route list any more.
- **The render must be hydration-safe.** No `window`, `localStorage`, dates or
  other visitor-specific values during render: read them in an effect (the
  consent banner opens after mount; the Terms pre-effective note reads today's
  date after mount). Hooks over browser stores need a `getServerSnapshot`
  (`useRoute`, `useHash` in `router.tsx`). React logs any mismatch to the
  console — check a built page in a browser after changing render logic.
- **Async data is preloaded, not fetched in an effect, for first render.**
  `src/app/preloadRoute.ts` loads the lazy Terms chunk before the prerender
  and before `main.tsx` hydrates, and `TermsPage` starts from the registry's
  sync cache, so the legal text is in the HTML with no loading flash.
- `main.tsx` hydrates only when `#root[data-prerendered-path]` matches the
  current path; otherwise (404 fallback, dev server) it renders client-side.
- The current Terms version's dated URL canonicalises to `/terms` (same page);
  a superseded version keeps its own canonical.
- `public/og-image.jpg` (1200×630) is a capture of the real hero:
  `node scripts/og-image.mjs` against a running build. Re-run after a hero or
  brand change.
- **Icons:** `public/logo.svg` is the source mark (the original 32px favicon
  redrawn as a vector). `node scripts/generate-icons.mjs` renders
  `logo-512.png` (the Organization `logo`: Google ignores logos under 112px
  and shows them on white), `apple-touch-icon.png` (180, opaque) and
  `icon-192.png`; re-run it after changing the SVG. `public/favicon.png` stays
  as the legacy 32px icon.
- **Home title, description and keywords** live in `src/data/siteMeta.ts`.
  The title leads with "Fractional CTO" (the most-searched name for the
  offer; `check-seo.mjs` asserts it). Keywords only list services the site
  names; Google ignores the tag, so ranking work belongs in titles,
  descriptions and page copy.
- **Search engine verification** (Bing #57, Google #56): the record, the
  dated production evidence and the runbook are in
  `docs/search-engine-onboarding.md`. A verification artifact (a
  `public/BingSiteAuth.xml`, a verification meta tag in `index.html`) must
  never be removed or regenerated: dropping it unverifies the site. Google
  verifies the `sc-domain:trendev.fr` Domain property through a
  `google-site-verification` TXT record at the apex of the OVH zone, beside
  SPF: nothing in the repo, so keep that record when editing DNS. Don't
  block a `noindex` page in `robots.txt` either; crawlers have to fetch it to
  see the directive.

## Gotchas

- This repo was originally generated by Figma Make and later refactored into the
  structure above. If you find a giant inline file or a Figma artifact, it's
  drift — prefer the decomposed pattern.
- `index.html` is the head **template** for every route: it carries the
  site-wide OG tags and the `Organization` + `WebSite` JSON-LD; landing
  title/description/OG copy come from `src/data/siteMeta.ts`. **Page-level
  JSON-LD is emitted by the page through `<JsonLd>`** (`FAQPage` + breadcrumb
  on `/faq`, `Service`/`Offer` + breadcrumb on `/advisory` and `/services/*`,
  built in `src/lib/structuredData.ts` from the rendered data), so the
  prerender puts it in that route's HTML only. A static FAQPage block in
  `index.html` would claim `/privacy`, `/terms` and `/welcome` are FAQ pages
  too (the removed hand-written block did exactly that, and had already
  drifted from the copy it described). Don't move it back. Offer prices are
  parsed from `pricingTiers` and always `valueAddedTaxIncluded: false`.
  Subpages set title/description/canonical via `useDocumentMeta` (which also
  fires GA SPA pageviews). `index.html` holds only the gtag **stub** and a
  denied Consent Mode default; `gtag.js` itself is loaded from
  `src/lib/analytics.ts` after consent — do not re-add the `<script async
  src="…googletagmanager…">` tag there.
- **Every FAQ answer must stay in the DOM at all times.** `FaqItem` toggles
  its panel with `inert` + a `grid-template-rows` transition, never by
  unmounting and never with `hidden` (which cannot be animated). The prerendered
  `/faq` HTML is the initial render, all panels collapsed, so a collapsed
  answer that is absent from the DOM is simply invisible to crawlers. This
  rules out virtualising the list.
