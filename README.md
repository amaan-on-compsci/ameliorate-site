# Ameliorate website

[Ameliorate](https://amaan-on-compsci.github.io/ameliorate-site/) runs on GitHub Pages under `/ameliorate-site/`. Keep links relative so the homepage, tester invitations at `join/`, and store policy at `privacy.html` work from that subdirectory.

No build step, trackers or third-party requests. The sample names, check-ins, plans and edited drafts in `preview.js` live in memory until reload, and so does a name typed under “Who do you miss?”. Only an explicit theme choice and an explicit choice of phone are saved to session storage by `site.js`, and each page’s head applies them before the first paint. The same script starts the lake’s two largest layers loading beside the stylesheet, so keep its file names in step with `styles.css`. Moving between pages dissolves where the browser supports it; a second line in the homepage and invitation heads skips the opening entrance on a page that arrives that way. The Android and iPhone invitation links open an email draft.

## Android and iPhone

The homepage and the invitation each have an Android side and an iPhone side, and a visitor is shown their own first. A few lines in each page’s head set `data-phone` on `<html>` before the first paint: `iphone` or `android` when the browser says so, `any` when it is neither (a laptop), and the visitor’s own choice once they use the “Which phone is yours?” chooser. `styles.css` does the rest with four classes: `.p-android` (the Android side, also shown to `any`), `.p-iphone` (the iPhone side), `.p-ios` (an iPhone only, such as the one-tap list button) and `.p-any` (the iPhone button offered beside the Android one when the phone is unknown). Without JavaScript nothing is set, so both sides show one after the other and the chooser is hidden.

A link ending in `#iphone` or `#android` opens that side on any device, which is also how to look at either from a laptop: `…/ameliorate-site/#iphone`, `…/join/#iphone`. Older invitations link to `join/#iphone`, so keep that id on the iPhone side. The list email’s subject is “Ameliorate iPhone waitlist”; keep it, so new requests file with the earlier ones. No page promises a date for iPhone.

### When iPhone testing opens

Everything the pages say once the iPhone test is running is already written, marked `.iphone-open`, and hidden. What they say until then is marked `.iphone-soon`.

1. In `join/index.html`, find `THE TESTFLIGHT LINK` and replace `https://testflight.apple.com/join/REPLACE-ME` with the public link from App Store Connect. That `href` is the only place the link lives; every other iPhone button leads to it.
2. In `styles.css`, the first rule in the file is `THE IPHONE SWITCH`. Change `.iphone-open { display: none !important }` to `.iphone-soon { display: none !important }`.
3. Reword the lines that say iPhone is on its way: the `og:description` in `index.html`, the two descriptions and two picture descriptions in the head of `join/index.html`, and the line under the question in `tools/share.html`, then run `python3 tools/build-art.py share` and keep only `join/share.png` if `share.png` shows no visible change.
4. In `privacy.html`, put the two iPhone sentences (the app switcher under “App lock”, and “iPhone backups”) into the present tense, and add under “Testing and feedback” what TestFlight passes on (Apple shows the developer installs, and any feedback or crash reports a tester chooses to send), and give the policy its new date.
5. Look at `…/#iphone` and `…/join/#iphone` on a phone and a laptop in both themes, and open the invitation link on a real iPhone before publishing.

To go back, undo steps 1 and 2.

The site uses the app’s Herbarium palette, mark, lake and portraits. Light theme is the lake at dawn and dark theme is the same lake at dusk. The homepage is one day: on the light theme the sun sets half-way down (`.sunset`) and everything inside `.evening` uses the dusk colours, so the page ends at the lake by night. Between the lake and the app’s screens the page passes through pines in mist (`.clearing`, `.pines`), sized to the words they frame; their mist and fireflies move only while they are on screen. The evening half that sits inside `.evening.night` has a sparse night sky, and on the way down the same pines look out across the water to the far shore (`.lookout`, `.shore`). The invitation ends the same way: after the steps the sun sets, and the page closes at the lake by night with the request once more for whichever phone is asking (`.parting`). On the dark theme the whole page is dusk. Fonts are self-hosted under the SIL Open Font License. The CSS loads Latin WOFF2 subsets of the Fraunces and Plus Jakarta Sans files in `fonts/`.

## Artwork

Everything in `art/` is generated, so edit the source and repaint instead of touching the files. `python3 tools/build-art.py` needs Pillow with WebP, Chrome and Node, and expects the app checkout beside this one.

- `tools/paint.html` paints the lake in separate layers (sky, ridges and water, two cabins, the right bank, the meadow, the hills under the sunset) and the pines below it, a stand for each edge of the page in one picture, with the brushes from the app’s `scripts/render-landscapes.mjs`. `styles.css` stacks them at any width. Every length there is a multiple of `--u`, one painted unit.
- The portraits are the app’s charm bakes at twice the size. A CSS mask takes the tint and the light sits on top, as in the app.
- `python3 tools/build-art.py glow` draws `firefly.webp`, the small glow the pines’ fireflies are stamped from. Keep it a picture: as a CSS gradient it stalled the first scroll.
- `python3 tools/build-art.py share` repaints the two link previews from the same lake. The invitation’s card carries one line about which phones are testing; it lives in `tools/share.html`.
- `apple-touch-icon.png` is the app icon at 180 pixels, for iPhone bookmarks. The `shots` step writes it.
- `screen-*.webp` are five of the Play screenshots without their status bar. On a wide screen `site.js` shows four of them one at a time beside their captions; without JavaScript, and on phones, they stay a plain row. The invitation shows the same four as a row under its opening, and on a wide screen the fifth, Today, stands in its meadow as a phone. That phone sits inside the lake, so the invitation’s lake hides its decorative parts one by one instead of as a whole. `preview.js` uses the app’s own first lines, the same name-to-flower hash and the same rule for what to call someone (“Dr Patel”, “Aunt Mary”), so update them when the app changes. The line shown under a typed name at the closing lake is the app’s first hello for a new person.

`scene.js` draws the fireflies, the glints on the water and the light that crosses to the far cabin when a preview check-in is logged, or when a name is typed under “Who do you miss?” at the closing lake. It stops when the lake is off screen and holds still for reduced motion.

The three scripts measure nothing while they start. The first sizes are read in the first frame (`requestAnimationFrame`, `ResizeObserver`). Reading `scrollY`, `offsetHeight`, `window.innerWidth` or `document.fonts.ready` any sooner makes the browser lay the whole page out before it can show it, and once more after the scripts’ changes, which a slow phone feels as a later first picture. The homepage and the invitation preload all four font files for the same reason: with the fonts already there, the first layout sets the words once, in their own letters, instead of in a stand-in font and then again.

`404.html` is what GitHub Pages shows for a wrong address. It can be served from any depth, so it is the one page with a `<base>` naming the site’s folder. Change that if the site ever moves.

Keep the three canonical addresses in `sitemap.xml`. The link previews are 1200 × 630: `share.png` for the homepage and policy, and `join/share.png` for the invitation. Both are photographed from `tools/share.html`. The invitation’s “Copy the link” button copies the canonical page, even from a private preview or a URL with tracking parameters. The email draft and the Play opt-in are separate steps.

Before publishing, check both themes and reduced motion at desktop and phone widths. Select each flower, log and undo a check-in, open Reach out and Another day, inspect People and Reflect, finish all three and restart. Switch the theme on the homepage and on the invitation, and scroll the light theme past the sunset to check the evening half and the header. Type a name at the closing lake and check its flower, its first line and the light to the far cabin. On the homepage’s test section and at the top of the invitation, choose iPhone and Android and check that the steps, the buttons and the header button follow. Open both pages with `#iphone` and with `#android`. Verify that the invite and privacy links still work without JavaScript, where both phones’ steps show one after the other. The invitation opens with two Google Play links for people already on the tester list, the test page and the store listing. Both carry the app’s package name, `com.ameliorate.app`, and only answer for someone signed in to an account on that list.
