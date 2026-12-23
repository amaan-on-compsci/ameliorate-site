# Ameliorate website

[Ameliorate](https://amaan-on-compsci.github.io/ameliorate-site/) runs on GitHub Pages under `/ameliorate-site/`. Keep links relative so the homepage, tester invitations at `join/`, and store policy at `privacy.html` work from that subdirectory.

No build step, trackers or third-party requests. The sample names, check-ins, plans and edited drafts in `preview.js` live in memory until reload, and so does a name typed under “Who do you miss?”. Only an explicit theme choice is saved to session storage by `site.js`, and one line in each page’s head applies it before the first paint. The same script starts the lake’s two largest layers loading beside the stylesheet, so keep its file names in step with `styles.css`. Moving between pages dissolves where the browser supports it; a second line in the homepage and invitation heads skips the opening entrance on a page that arrives that way. The Android and iPhone invitation links open an email draft.

The site uses the app’s Herbarium palette, mark, lake and portraits. Light theme is the lake at dawn and dark theme is the same lake at dusk. The homepage is one day: on the light theme the sun sets half-way down (`.sunset`) and everything inside `.evening` uses the dusk colours, so the page ends at the lake by night. The evening half that sits inside `.evening.night` has a sparse night sky and a far shoreline (`.shore`) on the way down. The invitation ends the same way: after the steps the sun sets, and the page closes at the lake by night with the request once more and the iPhone waitlist (`.parting`). On the dark theme the whole page is dusk. Fonts are self-hosted under the SIL Open Font License. The CSS loads Latin WOFF2 subsets of the Fraunces and Plus Jakarta Sans files in `fonts/`.

## Artwork

Everything in `art/` is generated, so edit the source and repaint instead of touching the files. `python3 tools/build-art.py` needs Pillow with WebP, Chrome and Node, and expects the app checkout beside this one.

- `tools/paint.html` paints the lake in separate layers (sky, ridges and water, two cabins, the right bank, the meadow, the hills under the sunset) with the brushes from the app’s `scripts/render-landscapes.mjs`. `styles.css` stacks them at any width. Every length there is a multiple of `--u`, one painted unit.
- The portraits are the app’s charm bakes at twice the size. A CSS mask takes the tint and the light sits on top, as in the app.
- `python3 tools/build-art.py share` repaints the two link previews from the same lake.
- `apple-touch-icon.png` is the app icon at 180 pixels, for iPhone bookmarks. The `shots` step writes it.
- `screen-*.webp` are five of the Play screenshots without their status bar. On a wide screen `site.js` shows four of them one at a time beside their captions; without JavaScript, and on phones, they stay a plain row. The invitation shows the same four as a row under its opening, and on a wide screen the fifth, Today, stands in its meadow as a phone. That phone sits inside the lake, so the invitation’s lake hides its decorative parts one by one instead of as a whole. `preview.js` uses the app’s own first lines, the same name-to-flower hash and the same rule for what to call someone (“Dr Patel”, “Aunt Mary”), so update them when the app changes. The line shown under a typed name at the closing lake is the app’s first hello for a new person.

`scene.js` draws the fireflies, the glints on the water and the light that crosses to the far cabin when a preview check-in is logged, or when a name is typed under “Who do you miss?” at the closing lake. It stops when the lake is off screen and holds still for reduced motion.

`404.html` is what GitHub Pages shows for a wrong address. It can be served from any depth, so it is the one page with a `<base>` naming the site’s folder. Change that if the site ever moves.

Keep the three canonical addresses in `sitemap.xml`. The link previews are 1200 × 630: `share.png` for the homepage and policy, and `join/share.png` for the invitation. Both are photographed from `tools/share.html`. Copy test page link uses the canonical page, even from a private preview or a URL with tracking parameters. The email draft and the Play opt-in are separate steps.

Before publishing, check both themes and reduced motion at desktop and phone widths. Select each flower, log and undo a check-in, open Reach out and Another day, inspect People and Reflect, finish all three and restart. Switch the theme on the homepage and on the invitation, and scroll the light theme past the sunset to check the evening half and the header. Type a name at the closing lake and check its flower, its first line and the light to the far cabin. Verify that the invite and privacy links still work without JavaScript.
