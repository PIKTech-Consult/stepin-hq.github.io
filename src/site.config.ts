// Site-wide settings that may change when the site moves to another account or domain.

/**
 * Google Tag Manager container (owned by the marketing team). The tags in it (GA4,
 * Google Ads, Meta Pixel) are configured in their GTM dashboard; the cookie banner is
 * ours (CookieConsent.astro) and passes the visitor's choice to GTM.
 * Set to '' to switch GTM off. It only loads on the built site, never on `npm run dev`.
 */
export const GTM_ID = 'GTM-KQDPHJZX';

/**
 * Web3Forms access keys for the contact forms. Each key is tied to ONE inbox: whatever
 * is sent with it goes to the email address the key was created for (at web3forms.com,
 * managed at app.web3forms.com by that inbox's owner). To send a form somewhere else,
 * create a key for the new address and replace it here. Keys are public by design.
 */
export const FORM_KEYS = {
  // Both go to contact@step-in.io (key created for that inbox, 2026-12-08).
  /** Main page "Request a demo" form */
  demo: 'a6e51244-fbb4-41a1-9e52-5c5d27dcb831',
  /** STEP IN Gallery "Request a Session" form */
  gallery: 'a6e51244-fbb4-41a1-9e52-5c5d27dcb831',
};
