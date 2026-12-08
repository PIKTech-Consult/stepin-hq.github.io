# stepin-hq.github.io

Marketing website for **STEPIN**, a B2B platform for immersive VR walkthroughs aimed at real estate, architecture and interior design. The site has two parts:

- **Main page** (`/`, `/bg/`): the product landing page.
- **Gallery** (`/gallery`, `/bg/gallery`): the physical showroom (projection walkthroughs, curated furniture, VR sessions, partner brands).

Both parts come in **English** and **Bulgarian**. Non-developers edit all copy and images through a built-in **content manager (Decap CMS)** at `/admin/`.

Live URL: `https://step-in.io/` (the old `piktech-consult.github.io/stepin-hq.github.io/` address redirects there)

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Local development](#local-development)
3. [Repository layout](#repository-layout)
4. [How the site works](#how-the-site-works)
5. [Analytics (Google Tag Manager)](#analytics-google-tag-manager)
6. [Content manager (CMS)](#content-manager-cms)
7. [Contact forms and lead capture](#contact-forms-and-lead-capture)
8. [Deployment](#deployment)
9. [Configuration reference](#configuration-reference)
10. [Maintenance recipes](#maintenance-recipes)
11. [Known issues and gotchas](#known-issues-and-gotchas)

---

## Tech stack

| Concern            | Tool                                                              |
| ------------------ | ----------------------------------------------------------------- |
| Static site        | [Astro 4](https://docs.astro.build) (static output, no SSR)       |
| Styling            | Tailwind CSS 3 (`@astrojs/tailwind`) + `src/styles/global.css`    |
| Images             | `astro:assets` + sharp (CMS uploads resized to WebP at build)     |
| i18n               | Astro built-in i18n routing + JSON translation files              |
| Page transitions   | Astro View Transitions (`<ViewTransitions />`)                    |
| Content editing    | [Decap CMS 3](https://decapcms.org) (pinned 3.18.0) from unpkg    |
| CMS authentication | GitHub OAuth through a Cloudflare Worker proxy                    |
| Contact forms      | [Web3Forms](https://web3forms.com) (form-to-email API)            |
| Hosting            | GitHub Pages, deployed by GitHub Actions                          |
| Fonts              | Google Fonts (Onest, Manrope, Cormorant Garamond, Antic Didone)   |
| Analytics          | Google Tag Manager (the marketing team's container)               |

The repo has no test suite, linter or backend.

---

## Local development

Requirements: **Node 24** (the version CI uses; Node 22 also works) and npm.

```bash
npm install        # install dependencies
npm run dev        # dev server at http://localhost:4321/
npm run build      # production build into dist/
npm run preview    # serve the dist/ build locally
```


To type-check `.astro` files (optional, not installed by default):

```bash
npx astro check    # asks to install @astrojs/check + typescript on first run
```

---

## Repository layout

```text
.github/workflows/deploy.yml   CI: build and deploy to GitHub Pages on push to main
astro.config.mjs               site URL, base path, i18n locales
tailwind.config.mjs            brand colours, fonts, breakpoints
public/
  admin/config.yml             Decap CMS backend config (GitHub repo + OAuth proxy)
  favicon*, android-chrome-*, site.webmanifest
  og/og-en.png, og/og-bg.png   link-preview images for the main pages (1200×630)
src/
  pages/
    index.astro                EN main page (thin: lists the section components)
    gallery.astro              EN gallery
    bg/index.astro             BG main page
    bg/gallery.astro           BG gallery
    404.astro                  branded "page not found" (bilingual, noindex)
    admin/index.astro          CMS admin page: field schema, preview pane, live-status pill
  i18n/
    main.json                  main page copy, { "en": {...}, "bg": {...} } (CMS-editable)
    gallery.json               gallery copy, same shape (CMS-editable)
    index.ts                   useTranslations(locale) helper
  components/                  one component per page section, plus modals
    IntroAnimation.astro       main-page intro, shared by EN and BG
    StatementBand.astro        closing statement of Industries, over a blueprint drawing (CMS: statement)
    MobileCTA.astro            phones: Request a Demo button pinned to the bottom
    CardGlow.astro             cursor-following glow on .glow-card cards (mouse only)
    ScrollReveal.astro         scroll-in motion for elements marked data-reveal
  layouts/BaseLayout.astro     <head> (meta, link previews, fonts), themes, View Transition patches
  assets/                      SVG icons bundled by Astro (not CMS-managed)
  assets/images/               CMS-managed photos and logos (uploads land here)
  lib/cmsImage.ts              maps CMS image paths to files in assets/images/
  lib/headset.ts               the VR-headset outline and halo (hero visual, 404 page)
  styles/global.css
  site.config.ts               site-wide settings: Google Tag Manager ID
```

---

## How the site works

### Content flow

```text
src/i18n/*.json  ──►  useTranslations(locale)  ──►  section components  ──►  static HTML
       ▲
       └── edited by hand, or committed by Decap CMS from /admin/
```

- Each section component (`Hero`, `Features`, `Workflow`, ...) reads `Astro.currentLocale` and calls `useTranslations()` from [src/i18n/index.ts](src/i18n/index.ts).
- `useTranslations()` returns the page copy for the locale (`main.json` → `en` or `bg`) with the gallery copy merged in under `.gallery`.
- Each file holds both languages (`{ "en": {...}, "bg": {...} }`), the shape the CMS needs to edit them side by side.
- TypeScript types are inferred from the **English** half. The Bulgarian half must have the **same shape**; a missing key renders as `undefined` without any build error.

### Routing and i18n

Configured in [astro.config.mjs](astro.config.mjs):

- `base: '/'`: the site is served from the root of `step-in.io`. Internal URLs should still go through the base path, so a future change of address stays a one-line edit. Components do this with `getRelativeLocaleUrl()` from `astro:i18n` for links. Images handled by Astro (`<Image>`, `getImage()`) get the base path automatically.
- `prefixDefaultLocale: false`: English lives at `/`, Bulgarian at `/bg/`.
- Each locale has its own page file in `src/pages/` and `src/pages/bg/`.

### Themes

`BaseLayout` takes a `theme` prop (`dark`, `light`, `gallery`, `gray`) that sets the body colours and `data-theme`. The main page uses `gray`, the gallery uses `gallery` (cream/light).

### Images

```text
Editor uploads in the CMS and publishes
      │  commit to main: src/assets/images/<file>.jpg   (the original, kept in Git)
      │                  src/i18n/*.json → "/images/<file>.jpg"
      ▼
GitHub Actions build
      │  cmsImage("/images/<file>.jpg") → src/assets/images/<file>.jpg
      │  <Image> / getImage() → resized WebP copies with srcset
      ▼
GitHub Pages serves only the copies: /_astro/<file>.<hash>.webp
```

- **Originals live in the repo**, in `src/assets/images/`. The site never serves them. Only images that the content references get WebP copies.
- **`/images/<file>` is a name, not a URL.** CMS image fields store it (Decap's `public_folder`), and [src/lib/cmsImage.ts](src/lib/cmsImage.ts) maps it to the file. Nothing is served at that address.
- **Sizes per component:** `Workflow` and the gallery services use `<Image>` with `widths`/`sizes`. Logos get 200/400 px versions. The gallery hero is desktop-only, so it is a `<picture>` whose WebP `<source>` only matches at `min-width: 1024px`, so phones don't download it. It is clipped to the headset shape with CSS `clip-path`. The gallery page files also make a 1200 px JPG of the hero photo for link previews.
- **The build fails on a bad image**, with a message that names it: a referenced file missing from `src/assets/images/`, or a format the pipeline can't convert (anything other than JPG, PNG, WebP, AVIF or GIF, for example iPhone HEIC photos). The live site keeps the previous deploy until the content is fixed.

### Intro animation

The main page plays an intro once per browser session: a perspective grid, then a VR-headset-shaped "portal" mask that expands to reveal the hero. Its moving parts:

- The intro markup, styles and script live in [src/components/IntroAnimation.astro](src/components/IntroAnimation.astro), which both `src/pages/index.astro` and `src/pages/bg/index.astro` include.
- `sessionStorage['stepin-intro-played']` records that it has played. Inline scripts check it **before paint** to avoid flashes.
- `BaseLayout`'s `astro:before-swap` handler strips the intro overlay from the incoming document during View Transition navigations (for example a language switch).
- **How the portal is drawn:** the black overlay is one SVG path, a screen-sized rectangle plus the headset outline with an even-odd fill, which leaves a headset-shaped hole. The script sizes it once, then animates only CSS `transform: scale()` and `opacity` through the Web Animations API, so browsers run it on the GPU. Avoid SVG masks or per-frame JavaScript here: they re-rasterise the whole screen every frame and stutter on iPhones.
- **Lens effects:** while the headset is small, the STEPIN wordmark sits inside the lens (`#gi-wordmark`) and a brand-blue "power-on" glow flickers around the rim (`#gi-glow`). The glow is stacked strokes of decreasing opacity rather than an SVG blur filter (filters are slow on iPhones); stroke widths are in headset units, so the halo scales with the headset on any screen. Both layers share the portal's scale animation and fade out before it expands. The before-swap handler removes them too.
- **The hero is visible from the first paint**, underneath the intro. The headset front (`#gi-headset-rim`, filled with the page colour) hides it inside the lens and fades out during the expansion, which looks the same as fading the hero in. Don't hide the hero with `opacity: 0` again: browsers then count the page as loaded only when the intro ends (LCP went from about 4.3 s to 0.2 s with this change).
- Browsers without the Web Animations API (iOS < 13.4) skip the intro and show the page directly.

To replay the intro while developing, clear session storage (DevTools → Application → Session Storage) or open a new tab.

### Scroll reveal

Main-page sections, and the photo cards under Our Services in the gallery, fade and slide in as they scroll into view. [src/components/ScrollReveal.astro](src/components/ScrollReveal.astro) (included once in `BaseLayout`) reveals any element with a `data-reveal` attribute: the default fade-up, or `zoom`, `pop` and `draw` (see the comment at the top of the file). Elements that appear together are staggered in page order, reveals wait until the intro has finished, and a lazy-loaded image fades in only once it has downloaded.

The hidden state only applies under `html.reveal-on`, which an inline script sets before paint when the browser supports IntersectionObserver and the visitor has not turned on reduced motion. Without it, everything is simply visible.

### Main-page extras

- **Hero visual (desktop only).** The glowing headset from the intro, with a blue perspective grid gliding through the lens (CSS only, no image). The main page and the gallery have separate concepts: don't reuse gallery photos or its photo-in-headset hero here.
- **Industries closing statement.** One big line at the end of the Industries section (`statement` in the content JSON), over a glowing blueprint floor plan drawn in SVG/CSS. The plan sits below the text on every screen size, and its walls draw themselves when the band scrolls into view.
- **Card hover light.** Cards with the `glow-card` class get a soft glow that follows the mouse and a lit border. Industry photos have a brand-blue halo (brighter on hover) and zoom slowly on hover (`.hover-zoom` wrapper). Touch screens get the halo only.
- **Mobile "Request a Demo" bar.** Below 1024 px, a pinned button appears once the hero has scrolled away, and hides over the contact section and the footer.
- **Contact form.** The main-page form has a "What are you working on?" dropdown, sent to Web3Forms as `project` (`contact_cta.project_label` / `project_options`, CMS-editable). The gallery form doesn't use it.
- **404 page.** [src/pages/404.astro](src/pages/404.astro) is built to `dist/404.html`, which GitHub Pages serves for any missing URL. It is bilingual and kept out of search results (`noindex`).

### Link previews and search engines

`BaseLayout` writes, for every page:

- the meta description, a canonical URL, and `hreflang` links between the English and Bulgarian versions;
- Open Graph and Twitter tags, which LinkedIn, WhatsApp, Slack, Facebook and iMessage use for link previews.

Pages pass `title`, `description` and optionally `image` to `BaseLayout`. The main pages use the branded images in `public/og/` (`og-en.png`, `og-bg.png`, 1200×630). The gallery pages use their hero photo and its CMS description, so they update when the content does. All URLs are built from `site` + `base` in `astro.config.mjs`.

To check a preview after deploying, paste the URL into [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) or [opengraph.xyz](https://www.opengraph.xyz/). LinkedIn and WhatsApp cache previews, so the inspector also refreshes them.

---

## Analytics (Google Tag Manager)

The site loads the marketing team's Google Tag Manager container. The tags that run through it (GA4, Google Ads, Meta Pixel) are configured **in their GTM dashboard**, not in this repo. The cookie banner is part of the site (see [Cookie banner](#cookie-banner-consent)) and tells GTM what each visitor allowed.

- **Container ID:** `GTM_ID` in [src/site.config.ts](src/site.config.ts). Set it to `''` to switch GTM off.
- **Where:** the snippet comes right after the consent defaults at the top of `<head>` of every page that uses `BaseLayout` (main, gallery, 404). The CMS admin page doesn't load it.
- **Built site only:** it is left out of `npm run dev`, so local testing doesn't reach their statistics. `npm run preview` does include it.
- **Events the site sends** (via `window.dataLayer`):

  | Event | When | Data |
  | ----- | ---- | ---- |
  | (GTM's own page view) | first page load | — |
  | `virtual_page_view` | every page change without a reload (View Transitions: language switch, gallery link) | `page_location`, `page_path`, `page_title` |
  | `generate_lead` | a contact form was sent successfully | `form_id` (`main-contact-modal` or the gallery modal), `project_type` (dropdown choice, main page only) |
  | `stepin_consent_update` | every full page load (saved choice, or "denied" if none) and every change in the banner | `marketing_consent`, `analytics_consent` (`granted` / `denied`) |

  No names, emails or messages are sent to GTM.
- **For the marketing team:** count page views with a page-view trigger **plus** a "Custom Event = `virtual_page_view`" trigger (or GTM's "History Change" trigger), otherwise in-site navigation is missed. Use "Custom Event = `generate_lead`" for conversions. Consent is described below.


### Cookie banner (consent)

[src/components/CookieConsent.astro](src/components/CookieConsent.astro) shows a banner on every page (main, gallery, 404, both languages) until the visitor picks **Accept all**, **Reject non-essential**, or **Settings** (separate Analytics and Marketing switches). On the main page it waits until the intro has finished. The choice is kept in the browser (`localStorage` key `stepin-consent`), so it holds across pages and visits. **Cookie settings** in both footers opens the banner again to change it. Texts: CMS → Main page → Cookie banner (`cookies` in `main.json`).

How it reaches GTM (the script at the top of `<head>` in `BaseLayout.astro`, which runs before GTM loads):

- **Google Consent Mode v2:** `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization` start as `denied`. A saved choice is sent straight away as a `consent update`; a new or changed choice is sent the moment it is saved. Analytics → `analytics_storage`; Marketing → the three `ad_*` values.
- **Meta Pixel:** the `stepin_consent_update` event (table above) with `marketing_consent: 'granted'` only when Marketing is allowed, otherwise `'denied'` (also when no choice has been made yet).
- **Withdrawing:** switching a category off also deletes the cookies those tags left on the domain (`_ga*`, `_gid` for Analytics; `_gcl_*`, `_fbp`, `_fbc` for Marketing).

**For the marketing team:** GA4 and Google Ads tags follow Consent Mode by themselves (built-in consent checks). For the Meta Pixel, add a Data Layer Variable `marketing_consent` and fire the Pixel only when it equals `granted`, using "Custom Event = `stepin_consent_update`" as the trigger for the first page view (so it also fires right after someone accepts). The existing `virtual_page_view` and `generate_lead` events stay as they are.

**When the tools change** (e.g. a new tracking service): update the category descriptions in the CMS so visitors know what they agree to. To ask everyone again (e.g. after a big change), bump `v: 1` to `v: 2` in both the `<head>` script and `window.stepinConsent.set`.

---

## Content manager (CMS)

The repo ships with **Decap CMS**, a Git-based content manager. It edits `src/i18n/main.json` and `gallery.json` and uploads images to `src/assets/images/`. English and Bulgarian are edited **side by side**. Saving creates a **draft** (a branch and pull request); once it is set to **Ready**, **publishing** merges it into `main`, which redeploys the site in about 2 minutes.

> It is a content management system, not a customer-relationship tool. Leads from the contact forms do not go to the CMS. They are emailed through Web3Forms ([see below](#contact-forms-and-lead-capture)).

### Architecture

```text
Browser ─► /admin/                               (src/pages/admin/index.astro)
              │  loads decap-cms.js from unpkg, CMS.init({ collections })
              │  merges public/admin/config.yml (backend settings)
              ▼
         "Login with GitHub"
              │
              ▼
   Cloudflare Worker OAuth proxy
   https://stepin-landing-page-decap-proxy.misty-cloud-ad25.workers.dev/auth
              │  exchanges the GitHub OAuth code for a token
              ▼
   GitHub API ─► Save: draft branch cms/<collection>/<entry> + pull request
              │   Publish: squash-merges the pull request into main
              ▼
   GitHub Actions deploy (~1–2 min) ─► live site updated
```

The configuration is split across two files:

| File | Holds |
| ---- | ----- |
| [public/admin/config.yml](public/admin/config.yml) | Backend: GitHub repo, branch, OAuth proxy URL, squash merges, media folders |
| [src/pages/admin/index.astro](src/pages/admin/index.astro) | Collections, **field schema** (`mainFields`, `galleryFields`), i18n and drafts settings, the preview pane and the live-site status pill, passed to `CMS.init()` |

The OAuth proxy (Cloudflare Worker) **is not in this repository**. It is deployed separately on the Cloudflare account `misty-cloud-ad25` and holds the GitHub OAuth App client ID/secret.

### Who can log in

Anyone with **write access** to `PIKTech-Consult/stepin-hq.github.io` on GitHub. To give an editor access, add them as a collaborator (Write role) on the GitHub repo. Nothing needs to change in the CMS itself.

### Collections

| Collection | Entry | File |
| ---------- | ----- | ---- |
| **Main page** | Main page (all sections) | `src/i18n/main.json` |
| **Gallery page** | Gallery page (all sections) | `src/i18n/gallery.json` |

Sections are listed in page order and start collapsed. **Main page:** Top menu, Top of page (hero), What is STEPIN?, Industries, Industries: closing statement, Features, How it works, Contact section and demo form, Footer. **Gallery page:** Browser tab title, Top menu, Top of page, Our services, Brands, Reserve a session, Session request form, footer link.

**How editing works**

- **Side by side.** The editor shows English on the left and Bulgarian on the right. Texts are per language. Single images and settings (the gallery hero photo, the video switch and link) are shared and only edited on the English side.
- **Lists are per language.** Decap can't share fields inside a list, so photos in lists (Industries, Our services, Brands) must be set in both languages.
- **Fixed lists.** What is STEPIN? cards, Features and How it works steps are matched to icons by position, so the CMS doesn't allow adding, removing or reordering them.
- **Drafts.** **Save** keeps a draft. To put it live: **Status → Ready**, then **Publish → Publish now** (Decap refuses to publish a draft that isn't Ready). The **Workflow** tab shows all drafts as Drafts / In review / Ready columns; you can drag a card to Ready and publish from there too.
- **Preview.** The right-hand pane shows a simplified version of the page (texts and photos, not the exact design), updated as you type.
- **Is it live?** A pill in the bottom-left corner shows the latest deploy of `main` from the GitHub API: "Publishing… (about 2 min)", "Live site up to date · updated 3 min ago", or a failure. It checks once a minute (GitHub allows 60 anonymous checks per hour). **Open site** opens the live page; entries also have a **View live** link.

**Image thumbnails in the editor.** Decap uses the stored value (`/images/<file>`) as the thumbnail URL, which does not exist on this site. A small script at the top of `src/pages/admin/index.astro` rewrites those thumbnails, and the preview pane's images, to the original file: the dev server's `src/assets/images/` when running on `localhost`, otherwise `raw.githubusercontent.com` on `main`. This needs the repository to stay **public**. Images uploaded in a draft only appear once published.

Every image field shows a hint: JPG, PNG or WebP, any size.

### Using the CMS: examples

Open `https://step-in.io/admin/` and click **Login with GitHub**.

#### Example 1: Change the hero headline

1. **Main page → Main page (all sections) → Top of page (hero)**.
2. The headline has three parts: **Title: first part** ("Immersive"), **Title: highlighted part** ("VR Walkthroughs", shown in blue) and **Title: last part** ("for Real Estate & Design").
3. Edit them on the English side and the Bulgarian side; the preview updates as you type.
4. Click **Save**, set **Status → Ready**, then **Publish → Publish now** and confirm. The pill in the bottom-left shows when the live site is updated (about 2 minutes).

#### Example 2: Turn on the "Watch the Experience" video button

1. **Main page → Top of page (hero)**.
2. Tick **Video: show the "Watch" button** and paste the YouTube link (`youtube.com/watch?v=…`, `youtu.be/…` or a bare video ID). Both are shared by the two languages.
3. Check the button text on both sides, then Save, set to Ready and Publish.

#### Example 3: Replace an Industries photo

1. **Main page → Industries → Industries → Interior Designers**.
2. **Photo → Choose different image → Upload**: a JPG, PNG or WebP of any size (iPhone HEIC photos must be exported as JPG first).
3. Update **Photo description** so it describes the new photo.
4. Set the same photo on the Bulgarian side (photos in lists are per language), then Save, set to Ready and Publish.

#### Example 4: Add a partner brand to the Gallery

1. **Gallery page → Brands → Brands → Add brand** (on both sides).
2. Fill in **Brand name** and **Text**, and upload a **Logo** (optional; a transparent PNG about 200×100 works best).
3. Save, set to Ready and Publish.

#### Example 5: Mark a feature as "Coming soon"

1. **Main page → Features → Features → (feature)**.
2. Enter `(Coming Soon)` / `(Очаквайте скоро)` in **"Coming soon" note**. Leave it empty to hide it.

#### Example 6: Edit contact form wording

- Main page form: **Main page → Contact section and demo form** (fields starting with "Form:").
- Gallery form: **Gallery page → Session request form**.

#### What the CMS cannot change

These things live in code and need a developer:

- **Section icons** in Features, What is STEPIN? and How it Works. These are SVGs in `src/assets/`, matched to items **by position**. See [gotchas](#known-issues-and-gotchas).
- Page `<title>` of the main page (set in `src/pages/index.astro` / `bg/index.astro`).
- Colours, layout, fonts, and the intro animation.
- Contact form destination emails (configured in Web3Forms).

### Running the CMS locally (optional)

By default the CMS always commits to GitHub, even from `localhost`. To try schema changes without touching `main`, use Decap's local backend:

1. Temporarily add `local_backend: true` at the top level of `public/admin/config.yml` (do not commit it).
2. In one terminal, at the repo root: `npx decap-server` (listens on port 8081). In another: `npm run dev`.
3. Open `http://localhost:4321/admin/` **on the same machine** (local mode only works on `localhost`) and click **Login**. No GitHub account is involved.
4. **Publish** now writes straight to your working tree instead of committing: uploads land in `src/assets/images/`, text changes in `src/i18n/`. Drafts (and the Workflow tab) are not available in local mode, and Decap may reorder the keys in the JSON file it saves.

To throw a test away afterwards:

```bash
git checkout -- public/admin/config.yml src/i18n/
git clean -n src/assets/images/   # list untracked test uploads
git clean -f src/assets/images/   # delete them
```

### Adding a new editable field (developer workflow)

Example: add an optional `note` line under the Contact CTA subtitle.

1. **Content.** Add the key under **both** languages in `src/i18n/main.json`:
   ```json
   { "en": { "contact_cta": { "note": "Replies within one business day." } },
     "bg": { "contact_cta": { "note": "Отговаряме до един работен ден." } } }
   ```
2. **Schema.** In [src/pages/admin/index.astro](src/pages/admin/index.astro), add the field to the `contact_cta` section in `mainFields` with the helpers there (`text`, `longText`, `optionalText`, `image`, …), which set the side-by-side translation flags:
   ```js
   optionalText('Small note under the text', 'note'),
   ```
   Use `galleryFields` for gallery content. Text fields need `i18n: true` (the helpers add it); a value both languages share uses `i18n: 'duplicate'`.
3. **Render.** Use it in the component (`src/components/ContactCTA.astro`):
   ```astro
   {t.contact_cta.note && <p class="font-onest text-sm text-[#CDD4E4]">{t.contact_cta.note}</p>}
   ```
4. Run `npm run dev`, check both `/` and `/bg/`, then commit.

> Decap rewrites the JSON file on save and **drops keys that are not in the schema**. A key added to the JSON but not to `mainFields`/`galleryFields` disappears the next time someone saves that entry in the CMS.

---

## Contact forms and lead capture

Both "Request a Demo" (main page) and "Request a Session" (gallery) open `ContactModal.astro`. It POSTs `name`, `email`, `message`, the email `subject` (e.g. "New demo request (EN) – step-in.io"), the sender name "STEPIN website" and, on the main page, `project` (the "What are you working on?" choice) to `https://api.web3forms.com/submit`, and on success sends a `generate_lead` event to Google Tag Manager. Web3Forms then emails the submission to the address linked to the access key.

Both access keys live in [src/site.config.ts](src/site.config.ts) as `FORM_KEYS`. Currently both forms use the same key, created for **contact@step-in.io**, so every lead lands there (the subject tells demo and gallery requests apart):

| Form | Key in `FORM_KEYS` | Email subject set in |
| ---- | ------------------ | -------------------- |
| Main page "Request a Demo" | `demo` | [src/components/ContactCTA.astro](src/components/ContactCTA.astro) |
| Gallery "Request a Session" | `gallery` | [src/components/GalleryPage.astro](src/components/GalleryPage.astro) |

- Web3Forms access keys are public by design (they only allow sending to the pre-registered address), so having them in the source is expected.
- **Each key is tied to one inbox.** The code can't name a recipient; it only picks the key. **To change where leads are emailed**, create a key for the new address at [web3forms.com](https://web3forms.com) (the key arrives in that inbox) and replace it in `FORM_KEYS`. Create keys with a shared company address you control (like `contact@step-in.io`), and decide who receives them with that mailbox's forwarding rules. Keys are managed at app.web3forms.com by the inbox's owner (domain restriction, spam settings).
- A hidden honeypot field (`botcheck`) is ticked only by bots; Web3Forms drops those submissions.
- Submissions are **not stored** anywhere in this repo or site. The email inbox is the only record. To keep leads in a real CRM (HubSpot, Pipedrive, ...), set up forwarding or a webhook in Web3Forms, or point the `fetch` in `ContactModal.astro` at the CRM's form API.

### Opening a modal from any element

Any element with `data-open-modal="<modal id>"` opens that modal:

```astro
<button class="btn-primary" data-open-modal="main-contact-modal">Talk to us</button>
```

To add a new form, add a key to `FORM_KEYS` and render another `<ContactModal id="..." accessKey={FORM_KEYS.x} emailSubject="..." title="..." />`. Each modal wires itself up on `astro:page-load`.

---

## Deployment

[.github/workflows/deploy.yml](.github/workflows/deploy.yml) runs on every push to `main` (including CMS commits) and on manual dispatch:

1. `npm ci` on Node 24
2. `npm run build` → `dist/`
3. Upload and deploy to GitHub Pages

One-time repo setting: **Settings → Pages → Source = GitHub Actions**.

To redeploy without a code change, go to **Actions → Deploy to GitHub Pages → Run workflow**.

To roll back bad content, revert the commit (`git revert <sha>` and push). Each published CMS draft lands on `main` as one squashed commit, so it shows in `git log` like any other change.

### Using a custom domain (e.g. one bought at GoDaddy)

The live site uses **`step-in.io`** (apex as the main address, `www` redirects to it). The steps below are how it was set up, and what to repeat for another domain.

GitHub Pages can serve the site on your own domain from any registrar, GoDaddy included. The repository stays where it is; only DNS, one GitHub setting and two lines of config change. Below, `example.com` stands for your domain.

**1. DNS at GoDaddy** (My Products → the domain → **DNS**):

| Type | Name | Value |
| ---- | ---- | ----- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `piktech-consult.github.io` (the account's Pages address, without the repo name) |

Optionally add the IPv6 `AAAA` records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`. **Delete** GoDaddy's default "Parked" `A` record and any domain forwarding, or they will conflict. With both `example.com` and `www` set up, GitHub redirects one to the other automatically.

**2. Verify the domain (recommended).** In the **PIKTech-Consult organisation** settings → **Pages** → **Add a domain**, GitHub shows a `TXT` record; add it at GoDaddy and click Verify. This stops anyone else from using your domain on their own GitHub Pages site.

**3. Point the site at the domain.** These two go together, because the site's internal links depend on the address:

- **Repo → Settings → Pages → Custom domain:** enter `example.com` (or `www.example.com`, whichever should be the main address) and Save. GitHub checks DNS; that can take from minutes to a few hours.
- **Merge a change to `astro.config.mjs`** right after:
  ```js
  site: 'https://example.com',
  base: '/',
  ```
  Everything else (links, images, link previews, canonical URLs, the 404 page, the CMS) follows from these two values. Until this is deployed, the site on the new domain looks broken (it still asks for files under `/stepin-hq.github.io/`), so keep the gap short.

No `CNAME` file is needed in the repo: the site is published by GitHub Actions, and GitHub ignores that file in that case.

**4. HTTPS.** Once GitHub has issued the certificate (usually within an hour), tick **Enforce HTTPS** in Settings → Pages.

**5. After the switch**

- **Old address:** `piktech-consult.github.io/stepin-hq.github.io/…` redirects to the new domain automatically.
- **CMS:** it moves to `https://example.com/admin/`. The repo name is unchanged, so `public/admin/config.yml` and `REPO` in the admin page stay as they are. If the Cloudflare Worker that handles CMS login only allows certain sites, add the new domain there (the Worker is outside this repo). The GitHub OAuth app's callback points to the Worker, so it doesn't change.
- **Web3Forms:** if a domain restriction is set for the access keys in the Web3Forms dashboard, add the new domain.
- **Google Tag Manager:** nothing to change in the code; tell the marketing team the new address (their analytics settings may list the site URL).
- **Link previews:** LinkedIn and WhatsApp cache them; re-check with LinkedIn Post Inspector.

### If the repository ever moves to another account

Transfer it (Settings → General → Transfer ownership), set **Settings → Pages → Source = GitHub Actions** in the new place, and update the repo name in `public/admin/config.yml` (`backend.repo`) and `src/pages/admin/index.astro` (`REPO`). Without a custom domain, also change `site`/`base` to the new `https://<account>.github.io` and `/<repo-name>`. If the Web3Forms keys belong to the old owner, create new ones and update `FORM_KEYS` in `src/site.config.ts`.

---

## Configuration reference

| Setting | Location | Notes |
| ------- | -------- | ----- |
| Site URL / base path | `astro.config.mjs` (`site`, `base`) | For a custom domain: `site: 'https://example.com'`, `base: '/'`. See [Using a custom domain](#using-a-custom-domain-eg-one-bought-at-godaddy) |
| Locales | `astro.config.mjs` (`i18n.locales`) | `['en', 'bg']`, default `en` |
| CMS repo / branch | `public/admin/config.yml` (`backend.repo`, `backend.branch`) | |
| CMS OAuth proxy | `public/admin/config.yml` (`backend.base_url`, `auth_endpoint`) | Cloudflare Worker, managed outside this repo |
| CMS media folder | `public/admin/config.yml` **and** `src/pages/admin/index.astro` | Files in `src/assets/images`; fields store `/images/<file>`, resolved by `src/lib/cmsImage.ts` |
| CMS fields | `src/pages/admin/index.astro` | `mainFields`, `galleryFields`, built with the `text`/`longText`/`image`/`section` helpers |
| CMS repo constants | `src/pages/admin/index.astro` (`REPO`, `BRANCH`, `MEDIA_FOLDER` at the top of the script) | Used for image thumbnails, the preview pane and the live-status pill; update if the repo is renamed or the CMS branch changes |
| CMS languages and drafts | `src/pages/admin/index.astro` (`i18n`, `publish_mode`) and `public/admin/config.yml` (`squash_merges`) | Side-by-side `en`/`bg`; drafts via the editorial workflow |
| Image sizes | `Workflow.astro`, `GalleryPage.astro` | `widths` / `sizes` on `<Image>` and `getImage()` |
| Decap version | `src/pages/admin/index.astro` | `decap-cms@3.18.0` from unpkg (pinned; bump deliberately and test the CMS) |
| Form keys | `src/site.config.ts` | `FORM_KEYS` (one key per destination inbox) |
| Brand colours / fonts / breakpoints | `tailwind.config.mjs` | Custom `xs: 390px`, `xl: 1440px`, `2xl: 1920px` |
| Google Fonts | `src/layouts/BaseLayout.astro` | |
| Google Tag Manager | `src/site.config.ts` (`GTM_ID`) | Container owned by the marketing team; `''` turns it off |
| Repo name (only if the repo moves) | `public/admin/config.yml`, `src/pages/admin/index.astro` | See [If the repository ever moves](#if-the-repository-ever-moves-to-another-account) |
| Page descriptions, link-preview images | page files (`description`, `image` props); defaults in `src/layouts/BaseLayout.astro` | Main-page preview images in `public/og/` |

---

## Maintenance recipes

### Add a feature, card or step that needs an icon

`Features`, `WhatIsStepin` and `HowItWorks` pair each content item with an icon **by array index**:

```ts
const icons = [vrWalkthroughsSrc, linkSharingSrc, /* ... */];
const features = t.features.items.map((item, i) => ({ ...item, icon: icons[i] }));
```

1. Add the SVG to `src/assets/`.
2. Import it in the component and append it to `icons` at the position matching the new item.
3. Add the item to **both** halves of the JSON, in the same order. The CMS locks these lists (no add/remove/reorder), so this is a developer change.

### Add a new CMS-editable image

1. **Schema:** add `image('My image', 'my_image')` (shared by both languages) to the right section in `mainFields` or `galleryFields`; inside a list use `listImage(...)`.
2. **Content:** add `"my_image": "/images/<file>"` to both halves (`en` and `bg`) of `main.json` or `gallery.json`, and put the file in `src/assets/images/`.
3. **Render:** never use the value as a URL. Resolve it and let Astro size it:

   ```astro
   ---
   import { Image } from 'astro:assets';
   import { cmsImage } from '../lib/cmsImage';
   ---
   <Image src={cmsImage(t.my_section.my_image)} alt="..." widths={[480, 800, 1200]} sizes="(min-width: 1024px) 33vw, 100vw" format="webp" />
   ```

### Add a new language (e.g. German)

1. `astro.config.mjs`: add `'de'` to `i18n.locales`.
2. Add a `"de": {...}` half to `src/i18n/main.json` and `gallery.json` (copy the `en` half and translate).
3. `src/i18n/index.ts`: extend the locale selection.
4. Create `src/pages/de/index.astro` and `src/pages/de/gallery.astro` (copy from `bg/`).
5. `Header.astro` / `GalleryHeader.astro`: add the language switcher entry (flag, label, link).
6. `src/pages/admin/index.astro`: add `'de'` to `i18n.locales`.
7. `src/layouts/BaseLayout.astro`: the `hreflang` links, `og:locale` and default description/preview image only know `en` and `bg`; extend them (and add `public/og/og-de.png`).

### Add a new page section

1. Create `src/components/MySection.astro` that uses `useTranslations(Astro.currentLocale ?? 'en')`.
2. Add a `my_section` object to both halves of `main.json`.
3. Add a matching `section(...)` to `mainFields` in the admin page.
4. Include `<MySection />` in **both** `src/pages/index.astro` and `src/pages/bg/index.astro`.

### Dependency updates

```bash
npm outdated
npm update            # stays within the ^ ranges in package.json
npm run build && npm run preview
```

Moving to Astro 5 is a major upgrade. Read the Astro migration guide first; `ViewTransitions` was renamed `ClientRouter` there.

---

## Known issues and gotchas

- **Icons are matched by position.** The CMS therefore locks the Features, What is STEPIN? and How it works lists. When editing the JSON by hand, a 7th feature (or a 4th card/step) gets no icon (a broken `<img>`), and reordering items does **not** move their icons.
- **Lists are per language.** The CMS shows both languages side by side, but each list (industries, services, brands, ...) is stored separately for `en` and `bg`: keep them in the same order and length, and set list photos in both.
- **CMS saves drop unknown keys.** See [Adding a new editable field](#adding-a-new-editable-field-developer-workflow).
- **Render CMS images through `cmsImage()`.** CMS image values look like `/images/foo.jpg`, but no file is served at that URL. See [Images](#images) and [Add a new CMS-editable image](#add-a-new-cms-editable-image).
- **A bad upload stops the deploy.** Deleting an image that a page still uses, or uploading an unsupported format such as HEIC, fails the build. The live site stays on the previous version; fix the content (or revert the commit) to deploy again.
- **Uploads stay in Git history forever.** Replaced or deleted images still count towards the repository size. Fine for hundreds of photos; consider an external media library (Decap supports Cloudinary) if it ever grows to thousands.
- **CMS thumbnails depend on a public repo.** If the repository is made private, thumbnails in the editor break (uploads and the site keep working).
- **Decap is pinned** (`decap-cms@3.18.0` from unpkg). Upgrading is a deliberate change: bump the version and test the CMS locally first.
- **Drafts are branches.** Each CMS draft is a `cms/...` branch with a pull request. Don't merge those pull requests on GitHub by hand; publish from the CMS, which also cleans up the branch.
- **The OAuth proxy is a single point of failure for editing.** If the Cloudflare Worker or its GitHub OAuth App secret breaks, CMS login fails, but the public site is unaffected. Developers can always edit the JSON files directly.
