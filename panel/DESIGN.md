# Panel design: inspection report

The panel is a technical inspection report with a little craft: calm and exact, with drawings and motion that explain what is happening.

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

- A navy top bar (`--navy` `#14284d`) with the product name and the account, on a light page (`--wash` `#eef0f3`).
- Content sits in white panels with a 1px line. One column, at most 760px; the sign-in screen is two columns (drawing and form) and stacks on narrow screens.
- Upload is a drop area that also works as a normal file button.
- The result screen: file name, hash and size; one verdict box; the checks as ruled rows; certificate details as label and value rows.
- Lines separate things. Radius 4px.

## Drawings and motion

- Drawings are our own inline SVG (documents, seals, signature lines) in the palette above. They are decorative and hidden from screen readers.
- Motion is CSS only: lines that draw themselves, content that fades or slides in within 600ms, a slow float on the sign-in drawing, a turning mark while something is waiting.
- Motion never delays information, and all of it stops when the system asks for reduced motion.

## Not allowed

Gradients, shadows, blur, glow, bento grids, marketing hero sections, pill shapes, emoji, animation libraries.

## Accessibility

Native elements first. Every field has a visible label. Errors are text next to the field. Focus is always visible.
