# Ameliorate website

[Ameliorate](https://amaan-on-compsci.github.io/ameliorate-site/) runs on GitHub Pages under `/ameliorate-site/`. Keep links relative so the homepage, tester invitations at `join/`, and store policy at `privacy.html` work from that subdirectory.

No build step, trackers or third-party requests. The sample names and check-ins in `preview.js` live in memory until reload. Only an explicit theme choice is saved to session storage by `site.js`. The Android and iPhone invitation links open an email draft.

The site uses the app’s Herbarium palette, mark and botanical illustrations. Fonts are self-hosted under the SIL Open Font License. The CSS loads Latin WOFF2 subsets of the Fraunces and Plus Jakarta Sans files in `fonts/`.

Keep the three canonical addresses in `sitemap.xml`. The 1200 × 630 preview at `join/share.png` is specific to the invitation. Copy test page link uses the canonical page, even from a private preview or a URL with tracking parameters. The email draft and the Play opt-in are separate steps.

Before publishing, check both themes and reduced motion at desktop and phone widths. Select each flower, log and undo a check-in, inspect People and Reflect, finish all three and restart. Verify that the invite and privacy links still work without JavaScript.
