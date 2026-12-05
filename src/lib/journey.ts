/**
 * Visitor-journey events for Google Analytics: how far people get down the
 * landing page and whether they go on to the offers.
 *
 * Every event goes through trackEvent(), which drops it unless the visitor
 * accepted analytics cookies (src/lib/analytics.ts). Nothing here loads a
 * script or talks to Google by itself.
 *
 * Events (their parameters are registered as custom dimensions in GA, so a
 * rename here must be mirrored there; see docs/analytics.md):
 * - section_view    {section_id}            a landing section reached
 * - select_offer    {offer_id, cta_location} a link to /services/<offer>
 * - compare_offers  {cta_location}          a link to /advisory
 * - begin_checkout  {offer_id, cta_location} a link to a Stripe Payment Link
 * - book_call       {call_type, cta_location} Calendly (link or CTA button)
 * - contact_email   {contact_kind, cta_location} a mailto link
 * - select_content  {content_type, content_id, cta_location} any other click
 *                   on a link or button (cards, FAQ, projects, menu, footer…)
 * - section_time    {section_id, engaged_seconds} time a section held the
 *                   middle of the screen, sent when it leaves (2 s minimum)
 *
 * Links are classified from their href by one delegated click listener, so
 * components need no tracking code. The consultation CTA buttons navigate with
 * window.location.assign (no link to classify), so App calls
 * trackConsultationOpen() and the listener supplies where the click happened.
 *
 * select_content takes its type and id from data-track-type / data-track-id
 * when a component sets them (cards, FAQ questions, project links), else from
 * the link target or the button's label. data-track="off" on an ancestor
 * excludes a region (the cookie banner: consent clicks are not measured).
 */
import { CONSENT_GRANTED_EVENT, trackEvent } from "@/lib/analytics";
import {
  ADVISORY_BOOKING_URL,
  CALENDLY_URL,
  DELIVERY_ENQUIRY_EMAIL,
  GENERAL_ENQUIRY_EMAIL,
} from "@/data/content";
import { STRIPE_PAYMENT_LINKS } from "@/data/stripe";

export interface JourneyEvent {
  name: string;
  params: Record<string, string>;
}

const SITE_ORIGIN = "https://trendev.fr";

/** Maps a link's href to the journey event it stands for, or null. Pure. */
export function classifyLink(href: string): JourneyEvent | null {
  if (href.startsWith(ADVISORY_BOOKING_URL)) {
    return { name: "book_call", params: { call_type: "advisory_session" } };
  }
  if (href.startsWith(CALENDLY_URL)) {
    return { name: "book_call", params: { call_type: "intro" } };
  }
  if (href.startsWith("mailto:")) {
    const contactKind =
      href === DELIVERY_ENQUIRY_EMAIL
        ? "delivery"
        : href === GENERAL_ENQUIRY_EMAIL
          ? "general"
          : "other";
    return { name: "contact_email", params: { contact_kind: contactKind } };
  }
  const checkout = Object.entries(STRIPE_PAYMENT_LINKS).find(
    ([, url]) => url && href === url,
  );
  if (checkout) {
    return { name: "begin_checkout", params: { offer_id: checkout[0] } };
  }
  if (/^https:\/\/buy\.stripe\.com\//.test(href)) {
    return { name: "begin_checkout", params: { offer_id: "unknown" } };
  }

  let url: URL;
  try {
    url = new URL(href, SITE_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== SITE_ORIGIN) return null;
  const service = /^\/services\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (service) {
    return { name: "select_offer", params: { offer_id: service[1] } };
  }
  if (/^\/advisory\/?$/.test(url.pathname)) {
    return { name: "compare_offers", params: {} };
  }
  return null;
}

/** Where on the page an element sits: a section id, the header, a modal… */
function areaOf(element: Element): string {
  if (element.closest('[role="dialog"]')) return "modal";
  if (element.closest("header")) return "header";
  if (element.closest("footer")) return "footer";
  const section = element.closest("section[id]");
  return section?.id ?? "main";
}

let lastClick: { area: string; at: number } | null = null;
let clickTrackingInstalled = false;
/** A button's select_content, held until its own click handlers have run. */
let pendingButton: Record<string, string> | null = null;

const MAX_LABEL = 60;

function labelOf(control: Element): string {
  const label =
    control.getAttribute("aria-label") ??
    control.textContent?.replace(/\s+/g, " ").trim() ??
    "";
  return label.slice(0, MAX_LABEL) || "unlabelled";
}

/** content_type / content_id for a click no specific event covers. */
export function describeContent(
  href: string | null,
  label: string,
): { content_type: string; content_id: string } {
  if (!href) return { content_type: "button", content_id: label };
  let url: URL;
  try {
    url = new URL(href, SITE_ORIGIN);
  } catch {
    return { content_type: "link", content_id: href.slice(0, MAX_LABEL) };
  }
  if (url.origin !== SITE_ORIGIN) {
    return {
      content_type: "external_link",
      content_id: (url.host + url.pathname).replace(/\/$/, ""),
    };
  }
  if (url.hash && (url.pathname === "/" || href.startsWith("#"))) {
    return { content_type: "anchor_link", content_id: url.hash };
  }
  return { content_type: "internal_link", content_id: url.pathname + url.hash };
}

function onClick(event: MouseEvent): void {
  const target = event.target instanceof Element ? event.target : null;
  const control = target?.closest("a, button");
  if (!control || control.closest('[data-track="off"]')) return;
  const area = areaOf(control);
  lastClick = { area, at: Date.now() };

  const href = control instanceof HTMLAnchorElement
    ? control.getAttribute("href")
    : null;
  const journey = href ? classifyLink(href) : null;
  if (journey) {
    trackEvent(journey.name, { ...journey.params, cta_location: area });
    return;
  }

  const type = control.getAttribute("data-track-type");
  // A FAQ question counts when it opens, not when it closes.
  if (type === "faq" && control.getAttribute("aria-expanded") === "true") {
    return;
  }
  const content = type
    ? {
        content_type: type,
        content_id: control.getAttribute("data-track-id") ?? labelOf(control),
      }
    : describeContent(href, labelOf(control));
  const params = { ...content, cta_location: area };

  if (href) {
    trackEvent("select_content", params);
    return;
  }
  // Buttons are sent after their handlers run: one that opens Calendly is
  // reported as book_call by trackConsultationOpen(), which claims it here.
  pendingButton = params;
  window.setTimeout(() => {
    if (pendingButton === params) {
      pendingButton = null;
      trackEvent("select_content", params);
    }
  }, 0);
}

/**
 * Installs the delegated click listener once, in the capture phase so it runs
 * before React handlers that navigate away. Called from main.tsx.
 */
export function installClickTracking(): void {
  if (clickTrackingInstalled || typeof document === "undefined") return;
  clickTrackingInstalled = true;
  document.addEventListener("click", onClick, { capture: true });
}

/** The free introductory call opened from a CTA button (App.openConsultation). */
export function trackConsultationOpen(): void {
  pendingButton = null;
  const area =
    lastClick && Date.now() - lastClick.at < 1000 ? lastClick.area : "unknown";
  trackEvent("book_call", { call_type: "intro", cta_location: area });
}

/**
 * Sends section_view once per landing section per visit of the page, when the
 * section crosses the middle of the viewport. A middle band rather than a
 * visibility ratio, so a section taller than the screen still counts.
 *
 * A section only counts as sent once consent allowed it: on a first visit the
 * hero is on screen before the banner is answered, so the sections still in
 * the band when the visitor accepts are sent at that moment.
 * Returns the cleanup for the calling effect.
 */
export function observeSectionViews(): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const sent = new Set<string>();
  const inBand = new Set<string>();
  const enteredAt = new Map<string, number>();
  const send = (id: string) => {
    if (!sent.has(id) && trackEvent("section_view", { section_id: id })) {
      sent.add(id);
    }
  };
  // section_time: seconds the section held the middle of the screen while the
  // tab was visible; under 2 s it was only scrolled past.
  const flushTime = (id: string) => {
    const start = enteredAt.get(id);
    enteredAt.delete(id);
    if (start === undefined) return;
    const seconds = Math.round((Date.now() - start) / 1000);
    if (seconds >= 2) {
      trackEvent("section_time", { section_id: id, engaged_seconds: seconds });
    }
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id;
        if (!id) continue;
        if (entry.isIntersecting) {
          inBand.add(id);
          if (document.visibilityState === "visible") {
            enteredAt.set(id, Date.now());
          }
          send(id);
        } else {
          inBand.delete(id);
          flushTime(id);
        }
      }
    },
    // A 1% band at mid-height: wide enough to fire reliably, thin enough that
    // two adjacent sections rarely share it (section_time would count both).
    { rootMargin: "-49.5% 0px -49.5% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("section[id]")
    .forEach((section) => observer.observe(section));
  const onConsent = () => inBand.forEach(send);
  // Leaving the tab (or closing it) ends the timing; coming back restarts it.
  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      inBand.forEach(flushTime);
    } else {
      inBand.forEach((id) => enteredAt.set(id, Date.now()));
    }
  };
  window.addEventListener(CONSENT_GRANTED_EVENT, onConsent);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    inBand.forEach(flushTime);
    observer.disconnect();
    window.removeEventListener(CONSENT_GRANTED_EVENT, onConsent);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
