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
 *
 * Links are classified from their href by one delegated click listener, so
 * components need no tracking code. The consultation CTA buttons navigate with
 * window.location.assign (no link to classify), so App calls
 * trackConsultationOpen() and the listener supplies where the click happened.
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

function onClick(event: MouseEvent): void {
  const target = event.target instanceof Element ? event.target : null;
  const control = target?.closest("a, button");
  if (!control) return;
  const area = areaOf(control);
  lastClick = { area, at: Date.now() };

  const href = control instanceof HTMLAnchorElement
    ? control.getAttribute("href")
    : null;
  if (!href) return;
  const journey = classifyLink(href);
  if (journey) {
    trackEvent(journey.name, { ...journey.params, cta_location: area });
  }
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
  const send = (id: string) => {
    if (!sent.has(id) && trackEvent("section_view", { section_id: id })) {
      sent.add(id);
    }
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id;
        if (!id) continue;
        if (entry.isIntersecting) {
          inBand.add(id);
          send(id);
        } else {
          inBand.delete(id);
        }
      }
    },
    { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("section[id]")
    .forEach((section) => observer.observe(section));
  const onConsent = () => inBand.forEach(send);
  window.addEventListener(CONSENT_GRANTED_EVENT, onConsent);
  return () => {
    observer.disconnect();
    window.removeEventListener(CONSENT_GRANTED_EVENT, onConsent);
  };
}
