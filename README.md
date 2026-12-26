# The Localpart website

A static site for localpart.email: plain HTML, one CSS file and one JavaScript file. There is no build step,
no framework and no server code. Every `.html` file in this folder is a page, and what you see in the file is
what goes online.

The app itself lives in a separate, private repository.

## Preview

Open `index.html` in a browser. All links are relative, so the site also works straight from the folder.
For a closer match with the live site, run `python3 -m http.server` in this folder (optional).

## Put it online

The site is hosted on GitHub Pages, straight from the `main` branch of this repository. Every push to `main`
goes live within a minute or so. There is no workflow to maintain.

- `CNAME` holds the domain, `localpart.email`. GitHub Pages reads it.
- `.nojekyll` tells GitHub Pages to serve the files as they are.
- GitHub Pages serves `404.html` for unknown addresses by itself.

## Change something

- **Text:** edit the `.html` file of that page.
- **Look:** `assets/style.css`.
- **The generators on the strategy pages:** `assets/localpart.js`.
- **Header, navigation and footer** are repeated in every page. To change a link or add a page, search the
  folder for the old text (for example `grep -l "Support" *.html`) and change it in each file. Ask Claude
  to do it for you, it is a five-second job.
- **A new page:** copy an existing page that looks like it, change the text, and also add the page to
  `sitemap.xml` and `llms.txt`.

Page files sit next to each other: `plus-addressing.html`, `guide-set-up-a-catch-all.html`, and so on.
Each page has its own title, description, canonical address (`<link rel="canonical">`) and structured
data (`<script type="application/ld+json">`). Keep the canonical address equal to the file name.

## Before launch

The site is written as if the app is live.

- **App Store link:** every "Get Localpart for €4.99" button has `href="#"` and leads nowhere. Replace it with
  the real App Store link (find them with `grep -n 'href="#"' *.html`). On the home page, also add
  `"downloadUrl"` with the same link to the `SoftwareApplication` entry in the structured data.
- **Apple's badge:** the site loads the black "Download on the App Store" badge from Apple, the way Apple's
  own embed code does (`tools.applemediaservices.com`). When the image cannot be loaded, the yellow button
  takes its place. Open `index.html` once to check that the badge shows. To host the badge yourself,
  download the SVG from https://developer.apple.com/app-store/marketing/guidelines/ and use it in the
  `<img>` tags instead. Apple's rules: do not change the artwork, keep a quarter of its height free around
  it, and show it only once the app can be downloaded.
- **Contact address:** `hello@localpart.email` is used on the support and privacy pages and in the footer.
  Make sure that mailbox exists.
- **Publisher:** the footer and the privacy policy say "Localpart". Change it to your own name or company
  as it will appear in the App Store.
- **Founder note:** it is on the home page (`index.html`) and marked with a `PLACEHOLDER` comment. The text is
  a draft: write it in your own words.
- **Quotes:** the home page has no quotes from users. An earlier draft had three made-up ones, and they were
  taken out. To add real ones, put a `<div class="quotes">` with a `<figure>` per quote (a `<blockquote>` and
  a `<figcaption>` with the name and the role) in a section of its own. The styles for it are still in
  `assets/style.css`.

Things to check by hand:

- The privacy policy is a draft. Read it against what the released app really does, and have it checked if
  you want certainty. The line about server logs depends on your host.
- The site says the app does not work in other apps yet, that a Mac version is in the works, and that the
  strategies and the address list are kept in the user's own iCloud. Keep those lines true at release.
- The pretend sign-up form on the home page has a real suggestion list (a `datalist`), like the app gives a field in
  Safari. The browser draws that list. The panel under the field is a picture of it, and it makes room once somebody
  goes into the field. Check it in Safari on an iPhone and on a Mac.
- The App Store needs a privacy policy address and a support address that are live at review time:
  `https://localpart.email/privacy.html` and `https://localpart.email/support.html`.
- The test button in the app still opens github.com/signup. Point it at `https://localpart.email/test.html`
  once the site is live.
- Add the site to Google Search Console and Bing Webmaster Tools and submit `sitemap.xml`.

## For search engines and AI assistants

- Every page has its own title, description, canonical address and structured data (FAQ, breadcrumbs, and a
  web application entry for the tools).
- `sitemap.xml` and `robots.txt` are plain files. Crawlers of AI assistants are allowed. The `lastmod`
  dates in `sitemap.xml` are from the day the site was written; update them when you change a page.
- `llms.txt` lists the pages with a summary.
- No cookies, no tracking, no content from other sites. Fonts are served from the site itself (both are
  under the SIL Open Font License).

## Screenshots of the app

All screenshots were made with the example data of the app (the scheme Localpart Screenshots, or `-demoData`), so
they show made-up sites on `example.com`. The shop in Safari is a made-up page too.

- **iPhone:** the simulator of an iPhone 17 Pro Max in US English and the light appearance, saved with
  `xcrun simctl io <device> screenshot` and made 660 pixels wide. The round corners come from `assets/style.css`.
  - Home page: `app-iphone-addresses.png`, `app-iphone-address.png`, `safari-iphone-suggestion.png` and
    `safari-iphone-replacement.png`.
  - The block about the app at the end of a page: `strategy-*.png`, `strategies-iphone.png` and
    `safari-iphone-replacement.png`, set in `assets/style.css`. Pages without their own show
    `app-iphone-addresses.png`.
  - Support: `settings-iphone-safari.png`.
- `app-mac.png`: the window of the Mac app with its own shadow, 860 by 580 points. It was made on a screen
  that is not a Retina screen, so it has 1 pixel per point. Make it again on a Retina screen for a sharper one.

To replace one, keep the file name and change `width` and `height` of its `<img>` in `index.html` when the
size is different. The caption of the Mac screenshot says that version is in the works: change it when the Mac
app is out.

## Videos of the app

- `video-iphone.mp4` and `video-iphone.jpg` (the picture before it plays), 720 by 1560 pixels, 30 seconds: on the home
  page, under How it works: next to the 3 steps on a wide screen, under them on a phone. Recorded in the simulator, with the captions and the tap marks added afterwards. The mail in
  it is drawn, because Localpart does not read mail.
- `video-mac.mp4` and `video-mac.jpg`, 1600 pixels wide, are still to be made. Their place is above the screenshots, in the
  comment that starts with `VIDEO` in `index.html`. Put the files in `assets/` and take the comment away.

Both only load when somebody presses play.

## The look

Three colours: ink, white and the yellow of the highlight. Yellow and ink are used as large areas: every page starts
yellow and ends with an ink footer. The part of an address that changes per site is highlighted: yellow on white and
on ink, white on yellow. The block about the app at the end of a page shows `assets/app-iphone-addresses.png`, set in
`assets/style.css`.

The bars of the browser are yellow too, like the header. Safari 26 takes that colour from the background of `body` and
other browsers take it from `theme-color` in the head of every page, so keep the two the same.

## The logo

The source files of the logo (the app icon, the Mac icons and the wordmark) are kept with the app, not in this
repository.
The site uses `assets/icon.svg`, `assets/favicon-*.png`, `assets/apple-touch-icon.png` and `assets/icon-512.png`.
