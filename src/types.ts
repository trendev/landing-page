import type { LucideIcon } from "lucide-react";

export interface ServiceItem {
  icon: LucideIcon;
  title: string;
  description: string;
  detailedContent: {
    overview: string;
    benefits: string[];
    technologies?: string[];
  };
}

export interface WhyChooseItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

/**
 * A current project, shown beside the proof cases in `HowWeDeliver`. Written
 * for founders and investors: outcomes and stakes, never a technology list.
 */
export interface Project {
  name: string;
  /** What the project is, shown after the name in the accent line. */
  context: string;
  /** The card heading: the value TRENDev brings, readable on its own. */
  title: string;
  /** One short sentence: what the project is, or how the value is produced. */
  summary: string;
  /** Up to three short outcomes, without technology names. */
  highlights: string[];
  url: string;
  linkLabel: string;
  hidden?: boolean;
}

export interface MethodologyStep {
  icon: LucideIcon;
  /** Display order label, e.g. "01". */
  step: string;
  title: string;
  summary: string;
  points: string[];
}

/* ── Engagement modes & delivery model (issue #47) ─────────────────────── */

export interface EngagementMode {
  /** The client's need, phrased from their side. */
  need: string;
  /** Engagement name; must match the tier names in `pricing.ts` where one exists. */
  engagement: string;
  /** Who owns what, and what the client gets. */
  responsibility: string;
  /** Tangible outputs, not activities. */
  deliverables: string[];
  /** The offer's service page (`/services/...`). */
  href: string;
  cta: string;
  /** The offer this row presents; shows its product icon (issue #61). */
  tierId: TierId;
  /** Typical scoped missions run within this offer (Fractional CTO only). */
  missions?: string[];
}

export interface DeliveryPrinciple {
  icon: LucideIcon;
  title: string;
  description: string;
}

/**
 * An anonymised engagement. Never name the client, never add an outcome
 * metric that is not documented, and keep company size, engineering headcount
 * and squad count distinct: they are different facts.
 */
export interface ProofCase {
  /** Neutral context label, e.g. "Organisation of ~90 engineers". */
  context: string;
  problem: string;
  work: string[];
}

/* ── Knowledge base (/faq) ─────────────────────────────────────────────── */

export type FaqTopicId =
  | "cto-role"
  | "working-together"
  | "technology"
  | "plans-billing"
  | "getting-started";

export interface FaqTopic {
  id: FaqTopicId;
  label: string;
}

export interface FaqEntry {
  /**
   * URL slug AND DOM id, so /faq#do-we-need-kubernetes deep-links to this
   * answer. PERMANENT: once published it is a shareable link, so it must never
   * be renamed or reused, even if the question wording changes.
   */
  id: string;
  topic: FaqTopicId;
  question: string;
  /**
   * Answer paragraphs. May contain `**bold**` and `[text](/path)` only; see
   * `@/lib/inlineMarkup` for the grammar. Deliberately not Markdown: the whole
   * site ships without a Markdown dependency.
   */
  answer: string[];
  bullets?: string[];
  /** Synonyms and acronyms absent from the visible copy, folded into search. */
  keywords?: string[];
  /** Other entry ids, rendered as /faq#id links under the answer. */
  related?: string[];
  /** Mirrored into the landing-page teaser. Keep this to 4 entries. */
  featured?: boolean;
}

/* ── Premium CTO offers (epic #12) ─────────────────────────────────────── */

export type TierId =
  | "cto-decision-review"
  | "cto-advisor"
  | "cto-advisor-plus"
  | "fractional-cto";

/**
 * How an offer is paid for. Explicit on purpose (issue #59): recurring
 * behaviour must never be inferred from a price label, and the JSON-LD, the
 * card copy and the checkout mode all branch on it.
 */
export type BillingMode = "one-time" | "monthly" | "tailored";

export interface PricingTier {
  id: TierId;
  name: string;
  /** Display price, e.g. "€1,500" or "From €6,000". */
  price: string;
  /** e.g. "/month" or " one-time". */
  priceSuffix: string;
  billing: BillingMode;
  /** Always "excluding applicable taxes" — never present French VAT as universal. */
  taxNote: string;
  /** Outcome-first value proposition; capacity is never the headline. */
  tagline: string;
  /** Includes the capacity boundary as one bullet among the features. */
  features: string[];
  /**
   * Short bullet list for the compact landing CTA card (the landing page
   * stays Fractional-CTO-oriented; full detail lives on the service pages).
   */
  highlights?: string[];
  /** Billing/cancellation small print shown on the card. */
  billingNotes: string[];
  recommended?: boolean;
  /**
   * A selling badge above the card, shaped like "Recommended" but in the
   * `highlight` colour so the two never read as the same signal. Advisor+ stays
   * the recommended plan; CTO Decision Review uses this to be the obvious
   * entry point (owner request, 2026-11-10). Its CTA is accent-coloured too.
   */
  badge?: string;
  cta: {
    label: string;
    /**
     * "checkout" → Stripe link (consultation fallback while unset);
     * "contact" → consultation.
     */
    kind: "checkout" | "contact";
  };
  /** Route of the full service description, e.g. "/services/cto-advisor". */
  servicePath: string;
}

export interface ComparisonRow {
  label: string;
  /**
   * One value per tier, keyed by id so a new column can never shift values
   * onto the wrong offer. Booleans render as ✓/—.
   */
  values: Record<TierId, string | boolean>;
}

/* ── Long-form page content (service descriptions, legal pages) ────────── */

export interface ContentSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface ServiceDescription {
  slug: string;
  tierId: TierId;
  title: string;
  /** e.g. "1.0" — referenced as acceptance evidence at purchase (issue #16). */
  version: string;
  /** ISO date the version takes (or took) effect. */
  effectiveDate: string;
  /**
   * ISO date this version's text last changed. It stops moving at approval:
   * an effective version is frozen, so this stays the date the approved
   * wording was settled, and /services/<slug> keeps showing it for as long
   * as the version stands.
   */
  lastUpdated: string;
  metaDescription: string;
  sections: ContentSection[];
}

/* ── Post-purchase onboarding (/welcome, issue #18) ────────────────────── */

export interface WelcomeStep {
  id: string;
  icon: LucideIcon;
  /** Step ordinal shown beside the heading, e.g. "01". */
  step: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Cautionary line rendered under the bullets, e.g. do not send secrets. */
  note?: string;
  /**
   * Renders the guided context form in place of bullets and a CTA. The form
   * derives its fields from `contextFields`, so the step carries no copy of
   * its own; see @/data/welcome.
   */
  contextForm?: boolean;
  cta?: {
    label: string;
    href: string;
    /** Accent styling; at most one step should claim it. */
    primary?: boolean;
  };
}

/**
 * One topic the client is asked about before the first working session.
 *
 * Single source of truth for three surfaces that used to be maintained by
 * hand and had already drifted apart: the label shown on /welcome, and the
 * heading used in the composed onboarding email.
 */
export interface WelcomeContextField {
  id: string;
  /** Shown as the form label, e.g. "Current architecture and stack". */
  label: string;
  /** Heading in the email body, e.g. "Architecture and stack:". */
  emailHeading: string;
  /**
   * Guidance line under the label, saying what is being asked for. Stays
   * visible while the client types, unlike the placeholder.
   */
  hint: string;
  /**
   * A worked example shown inside the empty box, rendered with an "e.g. "
   * prefix. Shows what a real answer reads like.
   *
   * Required, like `hint`, on purpose: a bare label over an empty box is the
   * problem both of these exist to solve, so a new topic cannot ship without
   * them.
   */
  placeholder: string;
}

/* ── Terms of Service versioning (issue #15) ───────────────────────────── */

export interface TermsSection {
  id: string;
  number: number;
  /**
   * Rendered in place of "{number}." when set, for sections that are numbered
   * differently from the body of the contract (e.g. "Annex A").
   */
  label?: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  /**
   * Nested headed blocks, rendered below the section's own paragraphs/bullets.
   * Annexes reproduce a service description, which is itself a list of headed
   * blocks, so this reuses ContentSection rather than inventing a second shape.
   */
  subsections?: ContentSection[];
}

export interface TermsVersion {
  /** e.g. "1.0". */
  version: string;
  /** Draft versions carry a visible pending-legal-review banner. */
  status: "draft" | "effective" | "superseded";
  /** ISO date; also the dated route segment (/terms/2026-09-01). */
  effectiveDate: string;
  /**
   * ISO date this version's text last changed, frozen at approval. It can sit
   * before `effectiveDate` — v1.0 was approved 2026-08-21 for a 2026-09-01
   * start — and it never moves again once the version is in force, because the
   * text cannot. /terms renders it beside the effective date.
   */
  lastUpdated: string;
  /** Committed PDF matching this version, e.g. "/terms/trendev-terms-of-service-2026-09-01.pdf". */
  pdfPath: string;
  sections: TermsSection[];
}
