# Scrap Delivery Log (Whitesville Mill Services)

Live app: https://bscrap-delivery-b6596f.netlify.app (Netlify site id acf19b7b-95ab-475a-950b-851bb60ee244)

## Layout
- `site/` is exactly what Netlify serves: `index.html` (the whole app), `sw.js` (offline support),
  `manifest.webmanifest`, and the icons `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`.
- `netlify.toml` tells Netlify to publish `site/` with no build step.

## Rules for every change
- Bump `APP_VERSION` and `APP_DATE` near line 1030 of `site/index.html` for each release.
  Phones that already have the app then show the "newer version is ready / Reload" bar.
- Keep `index.html` and `sw.js` together; never deploy one without the other.
- Loads already saved on phones live in localStorage keys `bscrap_*_v1`. Don't rename those keys.
- Dropdown changes must also update the canonical order lists used for the Text/Email totals.

## Version history
- v9 (Dec 6, 2026): home-screen name and icons, larger weighing-method checkboxes,
  text export uses the loads' own dates. Recovered byte-for-byte from the live site.
- v8 (Oct 9, 2026): Nucor 700 (B-Scrap Overflow) in From and Yard, version label in header and footer.
