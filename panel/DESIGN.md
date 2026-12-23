# Panel design: inspection report

The panel reads like a short technical inspection report: calm, exact, nothing decorative.

## Language and tone

- Interface text is Turkish. All of it lives in `*.constants.ts` files.
- Say what happens: "PDF yükle", not "Gönder".
- Never claim more than was checked. A valid result always says that the signer's identity is not verified (self-signed certificate). A timestamp is shown as "Var, kontrol edilmedi" or "Yok". The signing time is "İmzalayanın beyanı".
- No marketing text and no exclamation marks.

## Colour

| Token        | Value     | Use                               |
| ------------ | --------- | --------------------------------- |
| `--paper`    | `#ffffff` | background                        |
| `--ink`      | `#14181f` | text                              |
| `--ink-soft` | `#545c69` | labels                            |
| `--rule`     | `#c5cad3` | lines and borders                 |
| `--accent`   | `#1d3a6e` | links, primary button, focus ring |
| `--pass`     | `#1e6b3a` | passed                            |
| `--fail`     | `#a32020` | failed                            |
| `--caution`  | `#8a5a00` | present but not checked           |

A state is always written in words as well; colour alone never carries it. Light theme only.

## Type

- IBM Plex Sans 400 and 500; IBM Plex Mono for hashes and serial numbers.
- Fonts come from the `@fontsource` packages, never from a font CDN.
- Sentence case.

## Layout

- One column, at most 720px wide.
- The result screen: file name, hash and size; one verdict box; the checks as ruled rows; certificate details as label and value rows.
- Lines separate things. Radius 4px.

## Not allowed

Gradients, shadows, blur, glow, bento grids, hero sections, pill shapes, emoji, entrance animations.

## Accessibility

Native elements first. Every field has a visible label. Errors are text next to the field. Focus is always visible.
