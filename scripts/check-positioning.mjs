/** Content/render smoke checks; not a substitute for responsive browser QA. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

process.env.VITE_STRIPE_MODE = 'test';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { LandingPage } = await server.ssrLoadModule('/src/pages/LandingPage.tsx');
  const { AdvisoryPage } = await server.ssrLoadModule('/src/pages/AdvisoryPage.tsx');
  const { positioning } = await server.ssrLoadModule('/src/data/positioning.ts');
  const { engagementModes, DELIVERY_ENQUIRY_EMAIL, GENERAL_ENQUIRY_EMAIL, CONTACT_ADDRESS, MEDIUM_URL, proofCases } = await server.ssrLoadModule('/src/data/content.ts');
  const landing = renderToStaticMarkup(createElement(LandingPage, { onOpenConsultation() {} }));
  const advisory = renderToStaticMarkup(createElement(AdvisoryPage, { onOpenConsultation() {} }));

  assert.equal((landing.match(/<h1\b/g) || []).length, 1);
  assert.ok(landing.includes(positioning.hero.title));
  for (const path of ['src/data/positioning.ts', 'src/data/content.ts', 'src/data/faq.ts', 'src/data/welcome.ts']) {
    assert.ok(!/Julien|Sié|our founder|TRENDev[’']s founder/i.test(readFileSync(path, 'utf8')), `Personal branding reintroduced in ${path}`);
  }
  assert.ok(landing.includes('href="/#how-we-deliver"'));
  assert.ok(landing.includes('href="/advisory"'));
  for (const id of ['why-choose', 'how-we-deliver', 'engagements', 'how-we-work', 'offers', 'expertise', 'services', 'contact']) {
    assert.ok(landing.includes(`id="${id}"`), `Missing published anchor: ${id}`);
  }
  for (const audience of ['For founders', 'For growing startups', 'For investors']) {
    assert.ok(landing.includes(audience), `Missing audience: ${audience}`);
  }
  // Team maturity is described through observable capabilities, never as
  // individual ratings (Technology Oversight framing, Notion 2026-11-15).
  const { whyChoose } = await server.ssrLoadModule('/src/data/content.ts');
  const investorCard = whyChoose.find(item => item.title === 'For investors').description;
  assert.match(investorCard, /team.s maturity/, 'Investor card must mention team maturity');
  assert.ok(!/rating|score|ranking/i.test(investorCard), 'No individual scoring in the investor card');
  assert.equal(proofCases.length, 3);
  assert.ok(landing.includes('Approximately 90 engineers'));
  assert.ok(landing.includes('100+ EC2 instances'));
  // The FAQ teaser can mention prices, and the one-off CTO Decision Review card
  // shows its own (issue #59). Nothing else above the FAQ may: no subscription
  // plans, no monthly price, no pricing section.
  const beforeFaq = landing.slice(0, landing.indexOf('id="faq"'));
  const prices = beforeFaq.match(/€[\d,]+/g) ?? [];
  assert.deepEqual(prices, ['€1,500'], `Only the Decision Review price may precede the FAQ, found ${prices}`);
  assert.ok(!/\/month|per month|2,500|6,000/.test(beforeFaq), 'Do not add a landing-page subscription section');
  const offersSection = beforeFaq.slice(beforeFaq.indexOf('id="offers"'));
  assert.ok(offersSection.includes('€1,500') && offersSection.includes('one-time'), 'The review price belongs to the offers section, as one-time');
  // The Decision Review card is the landing page's one checkout (owner decision,
  // 2026-11-10); nothing else there, delivery included, may route to Stripe.
  const landingCheckouts = [...new Set(landing.match(/https:\/\/buy\.stripe\.com\/[^"]+/g) ?? [])];
  assert.equal(landingCheckouts.length, 1, `One landing checkout expected, found ${landingCheckouts}`);
  assert.ok(offersSection.includes(landingCheckouts[0]), 'The landing checkout belongs to the Decision Review card');
  assert.ok(landing.includes(`href="${MEDIUM_URL}"`), 'FAQ teaser must link the Medium publication');
  assert.ok(DELIVERY_ENQUIRY_EMAIL.startsWith('mailto:'));
  assert.ok(landing.includes(DELIVERY_ENQUIRY_EMAIL));
  assert.ok(advisory.includes(DELIVERY_ENQUIRY_EMAIL));
  // Written first contact without a meeting (issue #65): a general subject,
  // never the delivery one, offered as a text link in the hero and in #contact,
  // with the bare address visible as the fallback.
  assert.ok(GENERAL_ENQUIRY_EMAIL.startsWith(`mailto:${CONTACT_ADDRESS}?`));
  assert.notEqual(GENERAL_ENQUIRY_EMAIL, DELIVERY_ENQUIRY_EMAIL);
  assert.ok(!/delivery/i.test(decodeURIComponent(GENERAL_ENQUIRY_EMAIL.split('subject=')[1].split('&')[0])), 'The general enquiry must not become a delivery enquiry');
  const generalHref = `href="${GENERAL_ENQUIRY_EMAIL.replace(/&/g, '&amp;')}"`;
  const hero = landing.slice(0, landing.indexOf('id="why-choose"'));
  const contact = landing.slice(landing.indexOf('id="contact"'));
  assert.ok(hero.includes(generalHref), 'Hero must offer the written first contact');
  assert.ok(contact.includes(generalHref), '#contact must offer the written first contact');
  assert.ok(contact.includes(CONTACT_ADDRESS), '#contact must show the address as a fallback');
  // The hero keeps exactly two buttons; the written contact stays a text link.
  assert.equal((hero.match(/class="[^"]*px-5 sm:px-6/g) || []).length, 2, 'Hero must keep exactly two CTA buttons');
  // Investor hero (issue #67): the fund's decision first, then the work TRENDev
  // can lead for a portfolio company, with hero-scoped CTA labels.
  assert.equal(positioning.hero.description, 'Before you fund a product launch or a transformation, TRENDev assesses whether the budget, timetable and team can deliver the plan. When a portfolio company needs support, we can build and launch its application, lead its engineering team or take over a stalled platform migration.');
  assert.ok(hero.includes(`>${positioning.hero.description}</p>`), 'Hero must render the investor paragraph');
  assert.match(hero, /<button[^>]*>(?:<span[^>]*>)?Discuss an investment decision or a project/, 'Primary hero CTA opens the introductory call and speaks to investors and founders alike');
  assert.equal((hero.match(/href="\/#how-we-deliver"/g) || []).length, 1, 'Hero must link #how-we-deliver exactly once');
  assert.match(hero, /href="\/#how-we-deliver"[^>]*class="[^"]*px-5 sm:px-6[^"]*"[^>]*>(?:<svg[\s\S]*?<\/svg>)?Explore our delivery work<\/a>/, 'Secondary hero button leads to the delivery work');
  assert.ok(landing.slice(hero.length).includes('href="/advisory"'), '/advisory must stay reachable elsewhere on the homepage');
  for (const price of ['1,500', '2,500', '6,000']) assert.ok(advisory.includes(price));
  assert.ok(advisory.includes('excluding applicable taxes'));
  assert.ok(advisory.includes('before starting an engagement'));
  assert.ok(advisory.includes('Recommended: a free 20-minute introductory call before purchase'), 'Decision Review keeps its own call note');
  assert.ok(advisory.includes('buy.stripe.com/test_'), 'Smoke checks must use test checkout');
  assert.ok(landing.includes('free 20-minute call'));
  assert.ok(landing.includes('calendly.com'));
  const appSource = readFileSync('src/app/App.tsx', 'utf8');
  assert.ok(!appSource.includes('ConsultationModal'));
  const { welcomeSteps } = await server.ssrLoadModule('/src/data/welcome.ts');
  const { CALENDLY_URL, ADVISORY_BOOKING_URL } = await server.ssrLoadModule('/src/data/content.ts');
  const { WelcomePage } = await server.ssrLoadModule('/src/pages/WelcomePage.tsx');
  const welcome = renderToStaticMarkup(createElement(WelcomePage));
  assert.notEqual(ADVISORY_BOOKING_URL, CALENDLY_URL, 'Paid sessions need a separate event');
  assert.equal(welcomeSteps.find(step => step.id === 'schedule-session').cta.href, ADVISORY_BOOKING_URL);
  assert.ok(welcome.includes(`href="${ADVISORY_BOOKING_URL}"`), 'Onboarding must render the paid-session link');
  assert.ok(!landing.includes(ADVISORY_BOOKING_URL), 'The paid calendar is not a prospect CTA');
  // Four public offers on the landing page, nothing else: the Decision Review
  // card plus exactly these three. Assessments are Fractional CTO missions, and
  // delivery is a separate CTA, never an offer card.
  assert.deepEqual(engagementModes.map(mode => mode.tierId), ['cto-advisor', 'cto-advisor-plus', 'fractional-cto']);
  assert.match(engagementModes.find(mode => mode.engagement === 'CTO Advisor').need, /recurring/i);
  assert.ok(engagementModes.find(mode => mode.tierId === 'fractional-cto').missions?.some(m => /due diligence/i.test(m)), 'Due diligence is a Fractional CTO mission');
  const offersOnly = offersSection.slice(0, offersSection.indexOf('</section>'));
  for (const orphan of ['Separately scoped assessments', 'Tailored delivery engagement', 'CTO Audit', 'Technical assessment &amp; due diligence']) {
    assert.ok(!offersOnly.includes(orphan), `Orphaned offer back in #offers: ${orphan}`);
  }
  for (const slug of ['cto-decision-review', 'cto-advisor', 'cto-advisor-plus', 'fractional-cto']) {
    assert.ok(offersOnly.includes(`href="/services/${slug}"`), `#offers must link /services/${slug}`);
  }
  assert.ok(!landing.includes('CTO as a Service'), 'One name per offer: Fractional CTO');
  assert.ok(landing.includes('href="/services/cto-decision-review"'), 'Homepage must link the Decision Review page');
  for (const unsupported of ['Deployments from days to minutes', 'Production AI delivered in weeks', 'measurable returns']) {
    assert.ok(!landing.includes(unsupported), `Unverified claim: ${unsupported}`);
  }
  const captureRoutes = JSON.parse(readFileSync('scripts/figma-sync/routes.json', 'utf8'));
  assert.ok(!captureRoutes.some(r => r.slug === 'overlay-projects'), 'The projects modal is gone; projects render inline');
  // Current projects (issue #67 follow-up): rendered inline right after the
  // proof cases, no modal, each linking to its own site, in buyer language.
  const { projects } = await server.ssrLoadModule('/src/data/content.ts');
  const delivery = landing.slice(landing.indexOf('id="how-we-deliver"'));
  const visible = projects.filter(p => !p.hidden);
  assert.deepEqual(visible.map(p => p.name), ['Aurion', 'NFR Management Framework']);
  assert.ok(delivery.indexOf(positioning.delivery.projectsTitle) < delivery.indexOf(proofCases[0].context), 'Recent projects open the section, before the anonymised cases');
  assert.doesNotMatch(positioning.delivery.projectsTitle, /named projects|check for yourself|our own/i, 'The projects headline sells value, not a description of the list');
  assert.match(positioning.delivery.projectsTitle, /speed/i, 'The projects headline names the speed the projects prove');
  assert.ok(delivery.includes(`>${positioning.delivery.projectsDescription}</p>`), 'The projects headline is explained by one line under it');
  for (const p of projects) assert.equal(delivery.includes(`href="${p.url}"`), !p.hidden, `Inline link for ${p.name}`);
  const aurion = projects.find(p => p.name === 'Aurion');
  assert.equal(aurion.url, 'https://aurion.network');
  assert.match(aurion.title, /built in under three months/i, 'Aurion: the past-tense delivery figure leads the card');
  assert.ok(!/launch\b/i.test(aurion.title + aurion.context), 'Aurion: no "launch" wording that reads as a future deadline');
  assert.ok(aurion.highlights.some(h => /specifications/i.test(h)), 'Aurion: the speed is credited to fast, structured specifications');
  for (const p of visible) assert.ok(delivery.includes(`>${p.title}</h4>`), `${p.name}: the value statement is the card heading`);
  const nfr = projects.find(p => p.name === 'NFR Management Framework');
  assert.equal(nfr.title, 'Getting complex projects and transformations back on track');
  assert.equal(nfr.summary, 'We bring engineering teams and business leads together to agree on what needs fixing, who owns it and how to verify it works.');
  assert.ok(delivery.includes(`>${nfr.summary}</p>`), 'NFR: render the approved summary');
  assert.ok(nfr.highlights.some(h => /V\u2011model/.test(h) && /Agile/.test(h)), 'NFR: V-model and Agile, non-breaking hyphen');
  assert.ok(nfr.highlights.some(h => /^AI/.test(h)), 'NFR: AI-assisted');
  assert.match(nfr.context, /improved, proven/, 'NFR: an improved, proven delivery method');
  assert.ok(nfr.highlights.some(h => /reframe/.test(h)), 'NFR: used to reframe whole multi-team projects, not only before launch');
  assert.ok(!/art market/i.test(aurion.context + aurion.summary) && /vehicles/.test(aurion.summary), 'Aurion covers any item auctioneers sell, not only art');
  for (const p of visible) {
    const copy = [p.context, p.title, p.summary, ...p.highlights].join(' ');
    assert.ok(!/OAuth|OpenID|OIDC|REST|API\b|Rust|React|multi-tenant|Kubernetes/i.test(copy), `Technology jargon in ${p.name}: write for founders and investors`);
    assert.ok(p.highlights.length <= 3 && p.title.length <= 70, `${p.name} must stay short`);
    if (p !== nfr) assert.ok(p.summary.length <= 120, `${p.name} summary must stay short`);
  }
  // Owner rule (2026-12-03): the audience is investors, private equity,
  // family offices and founders. "MVP" reads as unserious to them: never in
  // public copy, on any page.
  for (const [name, html] of [['landing', landing], ['advisory', advisory], ['welcome', welcome]]) {
    assert.ok(!/\bMVPs?\b|minimum viable/i.test(html), `No MVP wording on ${name}`);
  }
  for (const path of ['src/data/positioning.ts', 'src/data/content.ts', 'src/data/faq.ts', 'src/data/pricing.ts', 'src/data/siteMeta.ts', 'src/data/welcome.ts']) {
    assert.ok(!/\bMVPs?\b|minimum viable/i.test(readFileSync(path, 'utf8')), `No MVP wording in ${path}`);
  }
  // Journey analytics (docs/analytics.md): every CTA the landing page renders
  // must map to its GA event, and the section ids GA reports on must exist.
  const { classifyLink } = await server.ssrLoadModule('/src/lib/journey.ts');
  const { STRIPE_PAYMENT_LINKS } = await server.ssrLoadModule('/src/data/stripe.ts');
  const ev = href => classifyLink(href);
  assert.deepEqual(ev(CALENDLY_URL), { name: 'book_call', params: { call_type: 'intro' } });
  assert.deepEqual(ev(ADVISORY_BOOKING_URL), { name: 'book_call', params: { call_type: 'advisory_session' } });
  assert.deepEqual(ev(GENERAL_ENQUIRY_EMAIL), { name: 'contact_email', params: { contact_kind: 'general' } });
  assert.deepEqual(ev(DELIVERY_ENQUIRY_EMAIL), { name: 'contact_email', params: { contact_kind: 'delivery' } });
  assert.deepEqual(ev(STRIPE_PAYMENT_LINKS['cto-decision-review']), { name: 'begin_checkout', params: { offer_id: 'cto-decision-review' } });
  assert.deepEqual(ev('/services/fractional-cto'), { name: 'select_offer', params: { offer_id: 'fractional-cto' } });
  assert.deepEqual(ev('/advisory'), { name: 'compare_offers', params: {} });
  assert.equal(ev('/#how-we-deliver'), null);
  assert.equal(ev(MEDIUM_URL), null);
  for (const href of landing.match(/href="\/services\/[^"]+"/g) || []) {
    assert.equal(ev(href.slice(6, -1))?.name, 'select_offer', `Untracked offer link ${href}`);
  }
  for (const id of ['hero', 'why-choose', 'offers', 'how-we-deliver', 'how-we-work', 'expertise', 'services', 'technologies', 'faq', 'contact']) {
    assert.ok(landing.includes(`id="${id}"`), `Missing section id GA reports on: ${id}`);
  }
  // select_content: every other click gets a readable type and id.
  const { describeContent } = await server.ssrLoadModule('/src/lib/journey.ts');
  assert.deepEqual(describeContent('/#how-we-deliver', 'x'), { content_type: 'anchor_link', content_id: '#how-we-deliver' });
  assert.deepEqual(describeContent('/faq', 'x'), { content_type: 'internal_link', content_id: '/faq' });
  assert.deepEqual(describeContent('https://aurion.network/', 'x'), { content_type: 'external_link', content_id: 'aurion.network' });
  assert.deepEqual(describeContent(null, 'Cookie settings'), { content_type: 'button', content_id: 'Cookie settings' });
  const { expertise, services } = await server.ssrLoadModule('/src/data/content.ts');
  assert.equal((landing.match(/data-track-type="card"/g) || []).length, expertise.length + services.length, 'Every expertise and service card carries a tracking id');
  assert.ok(landing.includes('data-track-type="faq"'), 'FAQ questions carry their permanent id');
  for (const p of projects.filter(project => !project.hidden)) {
    assert.ok(landing.includes(`data-track-id="${p.name}"`), `Project link ${p.name} carries a tracking id`);
  }
  console.log('Positioning smoke checks passed: hero, audiences, anchors, four offers, advisory, delivery, written contact, booking, capture selector and journey analytics.');
} finally {
  await server.close();
}
