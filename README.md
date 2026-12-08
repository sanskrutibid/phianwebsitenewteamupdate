# Phian website (Angular)

Angular 18 version of the Phian website (all copy, styling, animations and SEO carried over from the Next.js project).

## Run
```
npm install
npm start          # http://localhost:4200   (same as: ng serve)
npm run build      # production build -> dist/phian-website/browser
```
Needs Node.js 18.19+ (20 or 22 recommended). `npm start` / `npm run build` first run `scripts/fetch-assets.mjs`
(needs internet once) to download the logo, client logos and team photos into `src/assets/images`.
If you are offline, copy your old `public/images/*` folders (`clients`, `team`, `phian-logo.png`) into `src/assets/images/`.

## Folder map (where to change what)
```
angular.json / package.json / tsconfig*.json     Angular workspace config
src/
  index.html            fonts, site-wide Organization schema
  styles.css            global design (colours, fonts, all component styling)
  robots.txt, sitemap.xml
  assets/images/        all photos, logos, team and client images
  app/
    app.component.*     shell: header + page area + footer + animation layers
    app.routes.ts       URL -> page component
    layout/header/      top bar + full-screen menu (menu links are in header.component.ts)
    layout/footer/      footer on every page
    core/               seo.service.ts, effects.service.ts (animations), site.config.ts (domain)
    pages/<page>/       ONE FOLDER PER PAGE:
        <page>.component.html   the page content (text, images, links)  <-- edit this
        <page>.component.ts     page title, meta description, schema (SEO)
        <page>.component.scss   styles for this page only
```
Pages: home, what-we-do, industries, work (+7 case studies), about, insights (+3 articles), contact, careers, method,
nagpur, kolkata, privacy, 6 pillar pages, 6 sector pages, not-found.

## Common edits
- Change a page's text/image: edit `src/app/pages/<page>/<page>.component.html`.
- Change a page's title/description: edit the `seo.set({...})` block in its `.component.ts`.
- Add a page: copy any page folder, rename the files and class, add a line in `src/app/app.routes.ts` and `prerender-routes.txt`, then run `npm run sitemap`.
- Change domain: `src/app/core/site.config.ts`, `public/robots.txt`, `scripts/generate-sitemap.mjs`, `src/index.html`.
- Inside HTML templates, write `&#123;` `&#125;` for `{` `}` and `&#64;` for `@` (Angular reserves them).

## Note on SEO
This is a normal Angular single-page app (content is rendered in the browser). For best Google indexing, add
server-side rendering / prerendering later with `ng add @angular/ssr`.

Items still to be verified with real facts (shown as highlighted `[placeholders]` on pages) are unchanged from the original README.

## V2 redesign (Schbang-style look and motion)
Content, routes and SEO are unchanged. What was added:
- `src/styles.css` (bottom section "V2 DESIGN LAYER"): bold type, buttons, hero, tickers, hover-list services, image sector cards, pinned horizontal work showcase, voices carousel, mega footer, new inner-page hero.
- `src/app/core/effects.service.ts`: preloader (once per session), count-up numbers, scroll-fill text (`.fill`), cursor image preview (`.srow[data-img]`), pinned horizontal scroller (`#hs`), drag carousels (`.drag`), generic marquees (`data-mq="left|right" data-speed="40s"`), card spotlight.
- `app.component.html` (preloader), `header` (announcement ticker), `footer` (big CTA + giant wordmark), `pages/home` (restructured home).
- Case cards now use real images (`src/assets/images/*`). Removed the stray duplicate folder `pages/Projects -clients`, and renamed `samira height .jpg` to `samira-height.jpg` (the page already linked to that name).

## V3 update (clean layout, images everywhere, no tilted strips)
- Removed the tilted yellow ticker strips on Home, Work, About and Projects & Clients (the thin announcement line above the header is unchanged).
- Headline spacing fixed (no squeezed or overlapping letters) in the "V3 LAYER" at the bottom of `src/styles.css`.
- Header and footer now use the same container width as the page, so logo, menu and footer columns line up with the content.
- Footer: giant "phian" outline wordmark removed; contact details moved into their own aligned row.
- Every card, step, stage, principle and info column has an image. Topic artwork is in `src/assets/images/art/` (`<topic>-ink|gold|vio.svg`); real photos are reused for sectors, work and office blocks.
- New motion in `effects.service.ts`: image wipe-reveal, heading word-mask reveal, 3D card tilt (on top of the existing preloader, smooth scroll, cursor, page curtain, pinned horizontal work, marquees, magnetic buttons).

## V4
Compact thumbnails in all cards/columns (no tall images), shorter photo bands, ink page-transition curtain with the Phian mark, hero mouse parallax, magnetic header buttons, footer link underline wipe. Styles: bottom of `src/styles.css`.

## V5
- Header: all pages are in one horizontal row (dropdowns for What we do, Industries, About); the Menu button only appears on small screens.
- Removed the "[Headline result]" placeholder from every card (cards now show the client name with a small descriptor).
- Preloader no longer shows a counter. Hero numbers no longer count up on load.
- Clients: Mehfil-e-Khas and Ashper Group of Hotels removed from the client list; logo grid aligned.
- Insights: image on every card, 3 extra blog posts in `src/app/core/blog.data.ts` (drafts: please review the text).
- About: director card with Dev Ghosh's photo.
- Home: scrambled-letter "PHIAN INFOTEC" banner (`canvas.ascii`, code in `effects.service.ts` method `ascii`); columns drift up and down while scrolling.

## V6
- Client logos are full colour all the time (no grey filter, no change on hover).
- Every section that had no picture now ends with a photo banner; insight articles and blog posts have pictures inside the text too.
- Buttons roll their text on hover; image reveal is now a soft fade-and-rise.
- About page: director card + photo gallery. To add more photos of Dev Ghosh (for example from his LinkedIn profile, saved by you), copy them to `src/assets/images/team/` as `dev-2.jpg` and `dev-3.jpg`. Until the files exist those two tiles hide themselves.

## V7
- About page: removed the wide two-photo band and the "Dev Ghosh, Founder & CEO" gallery (director card in the founder section stays).
- All pages: page-enter animation for hero text, current page lifts away on navigation, hero content fades while scrolling, text-decode effect on nav links and text links.

## V8
- Removed the Ashper Group of Hotels project (card, page, route, sitemap).
- Smaller custom cursor.
- New effects: section headings glide sideways on scroll, footer headline sweeps from dark to white on hover.

## V9
- Fixed a broken photo link on Search and Intelligence (the blank band) and on Media and Performance.
- Cursor is smaller; footer photos are one straight row; card columns drift only slightly; cards have equal height with full-fit images; removed the picture from the "Your sector not listed?" box.

## V10 (home)
- Rotating "Scroll to explore" badge in the hero; photo band grows from a rounded card to full width on scroll; all marquees speed up when you scroll fast.

## V11
- Cards that had no photo (Real Estate, Web/Tech and other related-work lists) now have one; removed the "Scroll to explore" badge and the "35+ global awards" figure from Home; Method columns are aligned (no more up/down drift there) and the Home method steps animate in one by one.

## V13 changes (home page)
- Removed the "What we do" puzzle section.
- Hero is now a full-screen slider (`#sl` in `pages/home/home.component.html`): slide 1 = brand intro + H1, slides 2-7 = case studies.
  Each slide is one `<article class="sl-s" data-th="ink|gold|violet|paper">` block. Add/remove blocks to change slides.
  Transition (stepped wipe, content parallax, dim, word-mask headline) lives in `core/effects.service.ts` -> "HOME HERO SLIDER"; styles at the end of `styles.css`.
- "What defines us" restyled (white layout, drawn arrow, circle band, scrambling headline).
- Header: a discipline word keeps rotating next to the logo (desktop >= 1360px). Edit the words in `effects.service.ts` (`WORDS`).

## v32 changes (client logos)
- All 38 client logos are now drawn in code (no image files), same style for every client, one charcoal colour. Edit a client in `core/clients.data.ts`.

## v31 changes (client logos)
- 23 client logos are the real logos, cleaned (transparent background, 6x upscaled, sharp dark edges). 15 whose source image was unreadable are drawn in code instead. In `clients.data.ts` a client with `img` uses the file in `assets/images/clients`, otherwise the code-drawn mark. To replace one with an original SVG/PNG from the client, drop it in that folder and set `img`.

## v30 changes (client logos)
- All client logos are now drawn in code (`src/app/shared/brand-logo`, data in `core/clients.data.ts`): no image files, always sharp, full colour. To add or edit a client, change one line in `clients.data.ts`.

## v20 changes (home page)
- "Everything your brand needs" is now a big service list: soft-yellow highlight row, other rows dim, tilted photo follows the cursor.

## v19 changes (home page)
- Clients: every client from the Projects and Clients list, shown in black & white on a uniform grid (src/app/core/clients.data.ts is the single list). Missing logos are downloaded by `npm start` (scripts/fetch-assets.mjs) or loaded from phianinfotec.com; no logo -> the client name.
- Solution columns: smoother grid-based open transition with hover intent.

## v18 changes (home page)
- Removed the top hero section (intro slide, stats, buttons, slider logic). The page now opens on the solutions section; a hidden h1 stays for SEO.

## v17 changes (home page)
- Removed from home: tagline marquee, "We Ideate" section, "Moments from our work" gallery, studio photo band.
- Hero is now the brand intro only; the 6 case-study slides moved to their own slider directly above the sector cards / "Work that moved the numbers".
- Solutions: expanding columns in the site theme colours (marigold, ink, violet), aligned to the page grid.
- Clients: borderless logo grid (rows drift on scroll) + outlined client-name marquee.

## Careers: Apply form (sends resume to HR email)
The Apply button on /careers opens a form (name, phone, email, note, resume). The website posts it to `/api/apply`,
and `server/apply-server.js` emails it to hr@phianinfotec.com with the resume attached (reply goes to the applicant).
```
cd server
npm install
cp .env.example .env     # fill SMTP_USER / SMTP_PASS (the mailbox that sends the mail)
npm start                # runs on port 3000
```
- Local testing: run the server above, then `npm start` in the main folder (proxy.conf.json forwards /api to port 3000).
- On the VPS: keep the server running (pm2 start server/apply-server.js --name phian-apply) and in nginx add
  `location /api/ { proxy_pass http://127.0.0.1:3000; client_max_body_size 6m; }`
- If the server is not running, the form shows a button that opens an email to HR instead.

## v51 changes
- Home showreel: the whole video is always visible (never cropped) on laptop and phone; "Full screen" button added.
- About: Sanskruti Bidwai (Full Stack Developer) added.
- Footer: compact aligned grid (desktop, tablet, phone).
- 404 page: phone-friendly; old links (`/index.html`, `/about-us`, `/contact-us`, `/about.html` ...) redirect to the right page (list in `src/app/app.routes.ts`).
  Hosting must send every address to index.html: `src/.htaccess` (Apache/Hostinger) or `nginx.conf.example` (VPS) are included.
- Cursor: appears on first move, hides when leaving the window, normal cursor inside forms.
- Careers mail to HR: tries 1) Node server `/api/apply`, 2) `apply.php`, 3) FormSubmit, and only says "sent" when delivery is confirmed.
  Otherwise it shows an "Email HR directly" button. Check the Node server at `/api/health`. Candidates also get a receipt email.
  Node server: `cd server && npm install && cp .env.example .env` (put the hr@phianinfotec.com password) `&& npm start`.
  PHP hosting (no Node): `apply.php` is copied into the build next to index.html; nothing else to set up (set `$HR_EMAIL` in it if needed). Not tested here.

## v52 changes
- Showreel is full screen: edge to edge, as tall as the screen under the header, whole video visible (dark sides on wide screens). Phone: full width. Full screen button kept.
- Footer: top links and contact row sit on the same 5 column lines.
- v57: Home has TWO showreel videos. Laptop/desktop plays assets/video/phian-showreel.mp4 (16:9). Phones (iPhone + Android) play assets/video/phian-showreel-mobile.mp4 (9:16, 720x1280, H.264, faststart). Only the video for the device is loaded.
- v57: Client logo 'Ranglis Academy' replaced by 'The Rankers Academy' (src/app/core/clients.data.ts).
- v57: Client logo 'Rangis Academy' removed.
- v58: Home banner ("Phian Infotec") transition now uses Devanagari letters instead of Latin/symbol (ASCII) characters. Font: Noto Sans Devanagari (index.html).
- v59: Devanagari banner: bolder letters, larger and brighter gold hover glow.


## v72 changes
- Cards on every page: smaller, equal height, aligned (styles.css, block "v72").
- "Explore what we do": colour sweeps edge to edge and the photo comes up in colour, automatically one row after another, on desktop and phones; hover (mouse) or touch (phone) colours a row straight away.
- Footer banner (effects.service.ts, `ascii`): the name PHIAN INFOTEC is spelled with SEO, Graphic Designer, Web Development, Marketing, Post, Creative, Business Coordinator; Devanagari letters scramble in, resolve left to right, hold with a gold sweep, then scramble out and repeat.
- Client logos: full-colour versions added for Ashper, Somalwar Academy Education Society, NSH Critical Care Hospital and BioAllos (src/assets/images/clients/color/).

## v73 changes
- Footer banner: no Devanagari anymore. Silver letters spell PHIAN INFOTEC from the role words (SEO, Graphic Designer, Web Development, Marketing, Post, Creative, Business Coordinator); finer grid so the name reads clearly; letters under the mouse / finger turn gold.
- Mobile alignment pass for all pages (styles.css, block "v73").
- JM Monogram (Mehfil-e-Khas) full-colour logo added (clients/color/jm-monogram.webp).

## v75 (v74 fixed: daily-creative template)
- Daily Creativity: the three creatives (Mukunda Keshavam, Mukunda Progress, Mediskin Beauty Strategy) removed; The City Dhhaba stays.
- Case study cards: now show only the headline ("When Everyday Concerns Needed Clearer Answers", "Turning Local Development into Investor Understanding").
- Phone showreel: edge to edge, no side bars or hairlines.
- Explore what we do: the row under the mouse / finger stays coloured after you move away; colour fills exactly the page width on phones; text stays aligned.

## V98
- One-line results added for Mediskin, Mukunda, Vaultstone, IIT-Home and NSH Hospital: on each case-study page, and on the `/case-study` cards (the homepage slider keeps its original 7 slides).
- Mobile showreel re-encoded (5.3 MB to 2.5 MB).
- Not done: Stage 2 prerender (needs `@angular/ssr`, code guards and a staging test; see `docs/seo-fix-pack/README.md`) and the owner-only tasks (bot-access checks, off-site clean-up).
- V101: Stage 2 prerender wired in (angular.json, main.server.ts, app.config.server.ts, hydration, /404 route, browser-code guards, `prerender-routes.txt` in the project root). Steps: `docs/seo-fix-pack/PRERENDER-STEPS.md`.

## Phian AI chatbot (v112)

A floating penguin button (bottom right) opens the **Phian AI** chat window on every page. Files: `src/app/shared/chatbot/`
(`phian-chatbot.component.*` window, `penguin-mascot.component.ts` penguin, `chat.knowledge.ts` all text/knowledge, `chat.service.ts` server calls).

How it answers, in order: 1) Node server `/api/chat` (Gemini, streams), 2) `chat.php` (PHP hosting), 3) built-in answers from `chat.knowledge.ts` (works with no server at all).

**Turn on the AI**
- Node/VPS: in `server/.env` add `GEMINI_API_KEY=...` (free key from https://aistudio.google.com/apikey), restart `pm2 restart phian-apply`. Check `https://YOUR-SITE/api/health` shows `chat: ready`. Needs Node 18+.
- PHP hosting: open `src/chat.php` and paste the key in `$API_KEY` (or set the `GEMINI_API_KEY` environment variable). Check `https://YOUR-SITE/chat.php?health=1`.
- Never put the key in the Angular code.

**Edit the chatbot text/knowledge:** change `src/app/shared/chatbot/chat.knowledge.ts`, then run `npm run chat:sync` (updates `src/chat-knowledge.json` and `server/chat-knowledge.json`).
**WhatsApp number:** `WHATSAPP_NUMBER` at the top of `chat.knowledge.ts` (digits only, with country code).
**Consultation / Callback form:** emailed to `info@phianinfotec.com` by `/api/leads` (Node, `LEADS_TO` in `.env`) or `lead.php` (PHP).
Not tested here: a live `ng build` and a live Gemini call (no internet in my workspace). Run `npm install && npm start` and try the chat.


## v113: 500 Q&A + "unanswered question goes to support@phianinfotec.com"
**What changed**
- The 500 questions and answers from `phian_infotec_500_qa.txt` are now inside the bot: `server/qa-bank.json` (Node) and `src/qa-bank.json` (PHP hosting, copied to the site root by the build). Both files are the same; the bot reads them on start.
- Phian AI answers from these 500 Q&A first (Hinglish and "also asked as" wording included), then from the older knowledge and FAQ.
- **If the bot has no answer** (not in the Q&A or knowledge), the question is **emailed to `support@phianinfotec.com`** (subject "Chatbot unanswered query: ..."; body has the question, the last messages of the chat, page, time) and the customer sees:
  "Thank you for your question! ... **Our team will connect with you soon.** (Hamari team aapse jaldi sampark karegi.)"
- The customer is asked to use **Book a Consultation / Request a Callback** to leave a phone or email. That form is pre-filled with the question and its mail goes to `support@phianinfotec.com` (see v114).
- If the AI service (Gemini) is down or has no key, the bot still works: a close match from the 500 Q&A is answered, anything else goes to support.
- Greetings, thanks, general marketing advice and off-topic messages are NOT mailed (no spam to support). The same question is mailed only once per hour; max 8 mails per hour per visitor.
- If the mail itself cannot be sent, the customer is NOT told "team will connect"; they are asked to call/WhatsApp instead.

**Set up (Node / VPS)**: `server/.env` already supports `UNANSWERED_TO=support@phianinfotec.com` (this is the default, so you can leave it out). The SMTP login in `.env` sends the mail. Restart `pm2 restart phian-apply`, open `/api/health`: it must show `qa-bank: 500 questions loaded` and `unanswered queries go to: support@phianinfotec.com`.
**Set up (PHP hosting)**: upload `chat.php`, `lead.php`, `chat-knowledge.json`, `qa-bank.json` together. Top of `chat.php`: `$UNANSWERED_TO` and `$FROM_MAIL` (must be a mailbox on your domain). Check `/chat.php?health=1`: `qa_bank: found`, `mail: mail() available`.
**Change an answer or add questions**: edit `phian_infotec_500_qa.txt`-style data in `src/qa-bank.json`, copy the same file to `server/qa-bank.json`. Each entry: `{"id":501,"section":"...","q":"question","alt":["other wording"],"a":"answer"}`.
**Change the customer message**: `escalationMessage` in `chat.knowledge.ts`, then `npm run chat:sync`.

Tested here: Node server with a simulated Gemini and simulated mail (normal answer, unknown question, duplicate question, Gemini down) and a full Angular development build. NOT tested here: real Gemini, real SMTP/`mail()` delivery, and `chat.php` on a PHP server (no PHP available in my workspace). After upload, ask the bot something unrelated to Phian's data, for example "Do you give refunds on Diwali offers?", and check that support@'s inbox receives the mail (also look in Spam the first time).


## v114: global answer, email-only contact, scrolling and bigger form (chatbot)
- **Same answer for every place (v115: checked first, in the browser, Node server and chat.php, so the wording never changes; Bangalore no longer named in it).** Any question about a city, state or country (Bangalore, any Indian state, USA, UK, UAE, Canada, Australia ...) gets the same answer: services are provided globally, all over India and in foreign countries, online. Wording: `globalServiceMessage` in `chat.knowledge.ts` (then `npm run chat:sync`). The 500 Q&A were aligned with it (Q2, 3, 45, 47, 71, 75) and 6 new entries (Q501-506) cover USA / worldwide / states / Dubai / UK-Canada-Australia / Indian metros. It also works when Gemini is down.
- **No WhatsApp in the bot.** The WhatsApp button is removed; every bot answer and error message now sends people to the Book a Consultation form or `info@phianinfotec.com`. In the Q&A only the contact answers were changed; WhatsApp as a *service* we sell (WhatsApp marketing, WhatsApp chatbots) is unchanged. Other website pages still have their own WhatsApp links (not touched).
- **Forms go to `support@phianinfotec.com`.** "Book a Consultation" and "Get a Reply by Email" (was "Request a Callback") are mailed to support@ (`LEADS_TO` in `server/.env`, `$TO_EMAIL` in `src/lead.php`). Phone number is now optional, email is required.
- **Scrolling.** When the visitor sends a message, the window scrolls so that the question sits at the top and the answer is written right under it (no jump to the bottom while it types). When a form opens, the view stops at the start of the form.
- **Scrollbars.** The message area and the form have a clearly visible scrollbar. The form scrolls inside itself with its title kept on top.
- **Bigger form.** Larger window (440 x 720), larger fields, labels and button.


## v115 changes
- Mouse wheel now scrolls inside the Phian AI chat window (the site smooth-scroll no longer blocks it) and still smooth-scrolls the page itself; the yellow cursor ring stays active everywhere. See `innerScroller` in `src/app/core/effects.service.ts`.
- Any city / state / country question gets the one fixed global-service answer (`globalServiceAnswer` in `chat.utils.ts`, `global_answer` in `chat.php`, `globalAnswer` in `server/apply-server.js`).
