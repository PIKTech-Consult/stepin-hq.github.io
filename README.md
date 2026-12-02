# stepin-hq.github.io

Marketing website for **STEPIN**, a B2B platform for immersive VR walkthroughs aimed at real estate, architecture and interior design. The site has two parts:

- **Main page** (`/`, `/bg/`): the product landing page.
- **Gallery** (`/gallery`, `/bg/gallery`): the physical showroom (projection walkthroughs, curated furniture, VR sessions, partner brands).

Both parts come in **English** and **Bulgarian**. Non-developers edit all copy and images through a built-in **content manager (Decap CMS)** at `/admin/`.

Live URL: `https://piktech-consult.github.io/stepin-hq.github.io/`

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
| Content editing    | [Decap CMS 3](https://decapcms.org) loaded from unpkg             |
| CMS authentication | GitHub OAuth through a Cloudflare Worker proxy                    |
| Contact forms      | [Web3Forms](https://web3forms.com) (form-to-email API)            |
| Hosting            | GitHub Pages, deployed by GitHub Actions                          |
| Fonts              | Google Fonts (Onest, Manrope, Cormorant Garamond, Antic Didone)   |

The repo has no test suite, linter or backend.

---

## Local development

Requirements: **Node 20** (the version CI uses) and npm.

```bash
npm install        # install dependencies
npm run dev        # dev server at http://localhost:4321/stepin-hq.github.io/
npm run build      # production build into dist/
npm run preview    # serve the dist/ build locally
```

> The site is served under the base path `/stepin-hq.github.io`, so `http://localhost:4321/` on its own returns 404. Use the full path.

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
    admin/index.astro          CMS admin page; holds the CMS field schema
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
  lib/headset.ts               the VR-headset outline and halo, shared by hero, 404 and others
  styles/global.css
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

- `base: '/stepin-hq.github.io'`: every internal URL must include the base path. Components do this with `getRelativeLocaleUrl()` from `astro:i18n` for links. Images handled by Astro (`<Image>`, `getImage()`) get the base path automatically.
- `prefixDefaultLocale: false`: English lives at `/`, Bulgarian at `/bg/`.
- Each locale has its own page file in `src/pages/` and `src/pages/bg/`.

### Themes

`BaseLayout` takes a `theme` prop (`dark`, `light`, `gallery`, `gray`) that sets the body colours and `data-theme`. The main page uses `gray`, the gallery uses `gallery` (cream/light).

### Images

```text
Editor uploads in the CMS
      │  commit to main: src/assets/images/<file>.jpg   (the original, kept in Git)
      │                  src/i18n/*.json → "/images/<file>.jpg"
      ▼
GitHub Actions build
      │  cmsImage("/images/<file>.jpg") → src/assets/images/<file>.jpg
      │  <Image> / getImage() → resized WebP copies with srcset
      ▼
GitHub Pages serves only the copies: /stepin-hq.github.io/_astro/<file>.<hash>.webp
```

- **Originals live in the repo**, in `src/assets/images/`. The site never serves them. Only images that the content references get WebP copies.
- **`/images/<file>` is a name, not a URL.** CMS image fields store it (Decap's `public_folder`), and [src/lib/cmsImage.ts](src/lib/cmsImage.ts) maps it to the file. Nothing is served at that address.
- **Sizes per component:** `Workflow` and the gallery services use `<Image>` with `widths`/`sizes`. Logos get 200/400 px versions. The gallery hero is desktop-only, so it is a `<picture>` whose WebP `<source>` only matches at `min-width: 1024px`, so phones don't download it. It is clipped to the headset shape with CSS `clip-path`.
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

The site loads the marketing team's Google Tag Manager container. Everything that runs through it (Google Analytics, ads tracking, the cookie banner) is configured **in their GTM dashboard**, not in this repo.

- **Container ID:** `GTM_ID` in [src/site.config.ts](src/site.config.ts). Set it to `''` to switch GTM off.
- **Where:** the snippet is the first thing in `<head>` of every page that uses `BaseLayout` (main, gallery, 404). The CMS admin page doesn't load it.
- **Built site only:** it is left out of `npm run dev`, so local testing doesn't reach their statistics. `npm run preview` does include it.
- **Events the site sends** (via `window.dataLayer`):

  | Event | When | Data |
  | ----- | ---- | ---- |
  | (GTM's own page view) | first page load | — |
  | `virtual_page_view` | every page change without a reload (View Transitions: language switch, gallery link) | `page_location`, `page_path`, `page_title` |
  | `generate_lead` | a contact form was sent successfully | `form_id` (`main-contact-modal` or the gallery modal), `project_type` (dropdown choice, main page only) |

  No names, emails or messages are sent to GTM.
- **For the marketing team:** count page views with a page-view trigger **plus** a "Custom Event = `virtual_page_view`" trigger (or GTM's "History Change" trigger), otherwise in-site navigation is missed. Use "Custom Event = `generate_lead`" for conversions. Consent (the cookie banner) is set up inside the container.

---

## Content manager (CMS)

The repo ships with **Decap CMS**, a Git-based content manager. It edits `src/i18n/main.json` and `gallery.json` and uploads images to `src/assets/images/`. English and Bulgarian are edited **side by side**. Saving creates a **draft** (a branch and pull request); **publishing** merges it into `main`, which redeploys the site in about 2 minutes.

> It is a content management system, not a customer-relationship tool. Leads from the contact forms do not go to the CMS. They are emailed through Web3Forms ([see below](#contact-forms-and-lead-capture)).

### Architecture

```text
Browser ─► /stepin-hq.github.io/admin/            (src/pages/admin/index.astro)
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
- **Drafts.** Saving keeps a draft; the **Workflow** tab lists drafts as Drafts → In review → Ready. **Publish** puts it live.
- **Preview.** The right-hand pane shows a simplified version of the page (texts and photos, not the exact design), updated as you type.
- **Is it live?** A pill in the bottom-left corner shows the latest deploy of `main` from the GitHub API: "Publishing… (about 2 min)", "Live site up to date · updated 3 min ago", or a failure. It checks once a minute (GitHub allows 60 anonymous checks per hour). **Open site** opens the live page; entries also have a **View live** link.

**Image thumbnails in the editor.** Decap uses the stored value (`/images/<file>`) as the thumbnail URL, which does not exist on this site. A small script at the top of `src/pages/admin/index.astro` rewrites those thumbnails, and the preview pane's images, to the original file: the dev server's `src/assets/images/` when running on `localhost`, otherwise `raw.githubusercontent.com` on `main`. This needs the repository to stay **public**. Images uploaded in a draft only appear once published.

Every image field shows a hint: JPG, PNG or WebP, any size.

### Using the CMS: examples

Open `https://piktech-consult.github.io/stepin-hq.github.io/admin/` and click **Login with GitHub**.

#### Example 1: Change the hero headline

1. **Main page → Main page (all sections) → Top of page (hero)**.
2. The headline has three parts: **Title: first part** ("Immersive"), **Title: highlighted part** ("VR Walkthroughs", shown in blue) and **Title: last part** ("for Real Estate & Design").
3. Edit them on the English side and the Bulgarian side; the preview updates as you type.
4. Click **Save**, then **Publish → Publish now**. The pill in the bottom-left shows when the live site is updated (about 2 minutes).

#### Example 2: Turn on the "Watch the Experience" video button

1. **Main page → Top of page (hero)**.
2. Tick **Video: show the "Watch" button** and paste the YouTube link (`youtube.com/watch?v=…`, `youtu.be/…` or a bare video ID). Both are shared by the two languages.
3. Check the button text on both sides, then Save and Publish.

#### Example 3: Replace an Industries photo

1. **Main page → Industries → Industries → Interior Designers**.
2. **Photo → Choose different image → Upload**: a JPG, PNG or WebP of any size (iPhone HEIC photos must be exported as JPG first).
3. Update **Photo description** so it describes the new photo.
4. Set the same photo on the Bulgarian side (photos in lists are per language), then Save and Publish.

#### Example 4: Add a partner brand to the Gallery

1. **Gallery page → Brands → Brands → Add brand** (on both sides).
2. Fill in **Brand name** and **Text**, and upload a **Logo** (optional; a transparent PNG about 200×100 works best).
3. Save and Publish.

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
3. Open `http://localhost:4321/stepin-hq.github.io/admin/` **on the same machine** (local mode only works on `localhost`) and click **Login**. No GitHub account is involved.
4. **Save/Publish** now writes straight to your working tree instead of committing: uploads land in `src/assets/images/`, text changes in `src/i18n/`. Decap may also reorder the keys in the JSON file it saves.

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

Both "Request a Demo" (main page) and "Request a Session" (gallery) open `ContactModal.astro`. It POSTs `name`, `email` and `message` to `https://api.web3forms.com/submit`. Web3Forms then emails the submission to the address linked to the access key.

| Form | Component | Web3Forms access key |
| ---- | --------- | -------------------- |
| Main page "Request a Demo" | [src/components/ContactCTA.astro](src/components/ContactCTA.astro) | `77915ddd-…` |
| Gallery "Request a Session" | [src/components/GalleryPage.astro](src/components/GalleryPage.astro) | `3c877b51-…` |

- Web3Forms access keys are public by design (they only allow sending to the pre-registered address), so having them in the source is expected.
- **To change where leads are emailed**, log in to the Web3Forms dashboard for that key, or create a new key there and replace the `accessKey` prop in the component.
- Submissions are **not stored** anywhere in this repo or site. The email inbox is the only record. To keep leads in a real CRM (HubSpot, Pipedrive, ...), set up forwarding or a webhook in Web3Forms, or point the `fetch` in `ContactModal.astro` at the CRM's form API.

### Opening a modal from any element

Any element with `data-open-modal="<modal id>"` opens that modal:

```astro
<button class="btn-primary" data-open-modal="main-contact-modal">Talk to us</button>
```

To add a new form, render another `<ContactModal id="..." accessKey="..." title="..." />`. Each modal wires itself up on `astro:page-load`.

---

## Deployment

[.github/workflows/deploy.yml](.github/workflows/deploy.yml) runs on every push to `main` (including CMS commits) and on manual dispatch:

1. `npm ci` on Node 20
2. `npm run build` → `dist/`
3. Upload and deploy to GitHub Pages

One-time repo setting: **Settings → Pages → Source = GitHub Actions**.

To redeploy without a code change, go to **Actions → Deploy to GitHub Pages → Run workflow**.

To roll back bad content, revert the commit (`git revert <sha>` and push). CMS edits are ordinary commits, so they show in `git log` with the editor's GitHub identity.

### Moving to another GitHub account or a custom domain

GitHub Pages works with a domain from any registrar (GoDaddy included).

1. **Transfer the repo** (Settings → General → Transfer ownership), then in the new repo set **Settings → Pages → Source = GitHub Actions**.
2. **Site URL and base path** in `astro.config.mjs`: `site: 'https://www.example.com'` and `base: '/'` for a custom domain (or `site: 'https://<account>.github.io'`, `base: '/<repo-name>'` without one). Everything else (links, images, link previews, canonical URLs, the 404 page) is derived from these.
3. **CMS:** update the repo name in `public/admin/config.yml` (`backend.repo`) and in `src/pages/admin/index.astro` (`REPO` in `fixImagePreviews`). In the Cloudflare Worker that handles CMS login, allow the new site origin, and point the GitHub OAuth app's callback to it.
4. **Custom domain:** in Settings → Pages, enter the domain and, once the certificate is issued, tick **Enforce HTTPS**. At the registrar (GoDaddy: Domain → DNS), add four `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (optionally the matching `AAAA` records `2606:50c0:8000::153` … `8003::153`), and a `CNAME` for `www` → `<account>.github.io`. Remove GoDaddy's default "Parked" record and any domain forwarding. Verify the domain under the account's Settings → Pages to stop others claiming it.
5. **Web3Forms:** the access keys keep working; if the keys belong to the old owner, create new ones and update `accessKey` in `ContactCTA.astro` and `GalleryPage.astro`.
6. After the switch, re-check link previews with LinkedIn Post Inspector (they cache the old URL).

---

## Configuration reference

| Setting | Location | Notes |
| ------- | -------- | ----- |
| Site URL / base path | `astro.config.mjs` (`site`, `base`) | Change both if moving to a custom domain (set `base: '/'` for a root domain and add `public/CNAME`) |
| Locales | `astro.config.mjs` (`i18n.locales`) | `['en', 'bg']`, default `en` |
| CMS repo / branch | `public/admin/config.yml` (`backend.repo`, `backend.branch`) | |
| CMS OAuth proxy | `public/admin/config.yml` (`backend.base_url`, `auth_endpoint`) | Cloudflare Worker, managed outside this repo |
| CMS media folder | `public/admin/config.yml` **and** `src/pages/admin/index.astro` | Files in `src/assets/images`; fields store `/images/<file>`, resolved by `src/lib/cmsImage.ts` |
| CMS fields | `src/pages/admin/index.astro` | `mainFields`, `galleryFields`, built with the `text`/`longText`/`image`/`section` helpers |
| CMS thumbnail source | `src/pages/admin/index.astro` (`fixImagePreviews`) | `REPO`, `BRANCH`, `MEDIA_FOLDER`; update if the repo is renamed or the CMS branch changes |
| Image sizes | `Workflow.astro`, `GalleryPage.astro` | `widths` / `sizes` on `<Image>` and `getImage()` |
| Decap version | `src/pages/admin/index.astro` | `decap-cms@3.18.0` from unpkg (pinned; bump deliberately and test the CMS) |
| Form keys | `ContactCTA.astro`, `GalleryPage.astro` | `accessKey` prop |
| Brand colours / fonts / breakpoints | `tailwind.config.mjs` | Custom `xs: 390px`, `xl: 1440px`, `2xl: 1920px` |
| Google Fonts | `src/layouts/BaseLayout.astro` | |
| Google Tag Manager | `src/site.config.ts` (`GTM_ID`) | Container owned by the marketing team; `''` turns it off |
| Site URL / repo move | `astro.config.mjs`, `public/admin/config.yml`, `src/pages/admin/index.astro` | See [Moving to another GitHub account or a custom domain](#moving-to-another-github-account-or-a-custom-domain) |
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
3. Add the item (via the CMS or JSON) in **both** languages, in the same order.

### Add a new CMS-editable image

1. **Schema:** add `image('My image', 'my_image')` (shared by both languages) to the right section in `mainFields` or `galleryFields`; inside a list use `listImage(...)`.
2. **Content:** add `"my_image": "/images/<file>"` to both language files, and put the file in `src/assets/images/`.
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

- **Icons are matched by position.** Adding a 7th feature (or a 4th card/step) in the CMS gives it no icon (a broken `<img>`). Reordering items in the CMS does **not** move their icons.
- **Languages are independent CMS entries.** Lists (features, audiences, brands, ...) must be kept in the same order and length by hand.
- **CMS saves drop unknown keys.** See [Adding a new editable field](#adding-a-new-editable-field-developer-workflow).
- **Render CMS images through `cmsImage()`.** CMS image values look like `/images/foo.jpg`, but no file is served at that URL. See [Images](#images) and [Add a new CMS-editable image](#add-a-new-cms-editable-image).
- **A bad upload stops the deploy.** Deleting an image that a page still uses, or uploading an unsupported format such as HEIC, fails the build. The live site stays on the previous version; fix the content (or revert the commit) to deploy again.
- **Uploads stay in Git history forever.** Replaced or deleted images still count towards the repository size. Fine for hundreds of photos; consider an external media library (Decap supports Cloudinary) if it ever grows to thousands.
- **CMS thumbnails depend on a public repo.** If the repository is made private, thumbnails in the editor break (uploads and the site keep working).
- **Decap is pinned** (`decap-cms@3.18.0` from unpkg). Upgrading is a deliberate change: bump the version and test the CMS locally first.
- **Drafts are branches.** Each CMS draft is a `cms/...` branch with a pull request. Don't merge those pull requests on GitHub by hand; publish from the CMS, which also cleans up the branch.
- **The OAuth proxy is a single point of failure for editing.** If the Cloudflare Worker or its GitHub OAuth App secret breaks, CMS login fails, but the public site is unaffected. Developers can always edit the JSON files directly.
