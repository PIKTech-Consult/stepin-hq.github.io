// Site-wide settings that may change when the site moves to another account or domain.

/**
 * Google Tag Manager container (owned by the marketing team). The tags in it (GA4,
 * Google Ads, Meta Pixel) are configured in their GTM dashboard; the cookie banner is
 * ours (CookieConsent.astro) and passes the visitor's choice to GTM.
 * Set to '' to switch GTM off. It only loads on the built site, never on `npm run dev`.
 */
export const GTM_ID = 'GTM-KQDPHJZX';
