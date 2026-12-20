# لمسة · Lamsa — handmade satin roses

A static storefront for a made-up handmade satin-rose brand in Alexandria, Egypt.
Arabic-first (RTL), with an English toggle that swaps every string. Built as a
portfolio piece: plain HTML, CSS and JavaScript, no build step, no framework, no backend.

**Run it:** open `index.html` directly, or serve the folder:
`python3 -m http.server` then visit `/lamsa-satin-roses/`. Drop the folder on GitHub Pages as-is.

## What is real

- Every layout and style, desktop (1440px) and mobile (390px).
- Arabic/English toggle: swaps all copy, flips `dir` and `lang`, persists the choice in `localStorage`.
- Category filtering with `aria-pressed` state and a live result count.
- Quick-view modal: keyboard focus moves in, Tab is trapped, Esc closes, focus returns to the trigger.
- Cart: add, change quantity, remove, live item count in the header, live subtotal, persists in
  `localStorage` (`lamsa.cart.v1`) across reloads. Empty state included.
- Mobile navigation panel with `aria-expanded`, Esc to close, closes on link click.
- Accessibility basics: skip link, visible focus rings, alt text on product art, labelled controls,
  `prefers-reduced-motion` respected.

## What is mocked

- The brand, the founder story, the reviews, the addresses, `hello@lamsa.example` and `@lamsa.roses`.
- All 10 products, their prices (EGP) and their descriptions.
- All product images: generated SVG placeholders in `assets/img/`, one per product, colour-matched
  to the product. Nothing is hotlinked, so the site works offline and has no image dependencies.
- There is no payment, no stock, no shipping calculation and no order handling. The checkout button
  says so instead of pretending.

## Structure

```
index.html
assets/css/styles.css      all styles
assets/js/data.js          products + the AR/EN dictionary
assets/js/app.js           language, filtering, modal, cart
assets/img/*.svg           generated placeholder art (one per product + hero + favicon)
assets/fonts/              Amiri (display) + Cairo (body), SIL Open Font License, self-hosted
```

## What I would add next

1. Real photography, shot on the same paper background so the grid stays consistent.
2. Product variants (shade, stem count) and a size guide, which the current card can't express.
3. A real checkout: Paymob or Stripe, shipping rates by governorate, order confirmation email.
4. A tiny JSON content file or CMS so the owner can add products without touching HTML.
5. Arabic SEO: `hreflang` pairs, Open Graph images per product, and structured data (`Product` + `Offer`).
6. Performance pass: responsive `srcset` once photos exist, and font subsetting down to the glyphs used.
