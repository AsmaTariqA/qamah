**Read this file before writing or changing any UI.** If a decision is not covered here, stop and ask. Never fall back to a framework or AI default.

The idea: a Ramadan companion that plans for your weakest self. The look: **correspondence**. Paper, ink, a wax seal. Calm and editorial, in the spirit of Bayyinah's design language (deep red accent, numbered sections, actions written as words), but never copying their layouts, logos or naming.

---

## 1. Colour

Only these. Tokens live in `app/globals.css`.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FDF0D5` (shifts by arc phase) | Every background |
| `ink` | `#003049` | All text, stamps, rules |
| `seal` | `#841400` | **Only** for: the wax seal, the single primary action per screen, today's day marker |
| `muted` | ink 68% | Secondary text |
| `faint` | ink 40% | Placeholders, "not today" stamp |
| `rule` | ink 16% | Hairlines and card borders |
| `wash` | ink 3.5% | Card fill |

- The paper tint changes with the arc (`data-arc` on `<html>`). Never hard-code `#FDF0D5` in a component; use `bg-paper`.
- No other colours. No greys from Tailwind's palette. No green for success, no red for errors (errors are ink text with a seal underline).
- Seal red appears **at most once per screen**, plus the seal itself.

## 2. Type

| Class | Font | Use |
|---|---|---|
| `.t-display` | Newsreader 40 | One per screen: the main line |
| `.t-title` | Newsreader 26 | Section titles, intention titles |
| `.t-letter` | Newsreader italic 20 | Letter bodies only |
| `.t-body` | IBM Plex Sans 16 | Paragraphs |
| `.t-ui` | IBM Plex Sans 14 | Labels, inputs, links |
| `.t-meta` | Plex 11, uppercase, tracked | Day markers, section numbers |
| `.t-arabic` | Reem Kufi | Bismillah, short Arabic phrases |

- Never Inter. Never more than these sizes. Contrast comes from serif vs. sans and big vs. small, not from bold.
- Headings are weight 400. Bold is almost never used.
- Section numbers are written `01`, `02`, `03` in `.t-meta`.

## 3. Layout

- Mobile-first single column, `max-width: 440px`, `20px` gutters (`.page`).
- **Left-aligned.** Nothing is centred except the wax seal.
- Spacing scale only: `4 8 12 16 24 32 48 72`. Big gaps (48/72) between sections, small gaps inside them.
- Every screen opens with a meta line, then the display line:
  ```
  DAY 11 OF 30 · 02 HOLD THE FLOOR
  Your floor is enough today.
  ```
- Separate sections with a hairline (`.rule`), not with boxes.

## 4. Shapes

- Cards: `6px` radius, 1px `rule` border, `wash` fill. No shadow.
- The only circles are the **stamps** and the **seal**.
- Letters have a slightly rough (deckled) edge: an SVG mask on the card, nothing else.
- One shadow exists in the whole app: a soft one under the sealed envelope.

## 5. Components

**Stamp (check-in mark).** 40px circle, 1.5px ink stroke. The three marks:
- Full: filled ink circle
- Floor: left half filled
- Not today: dashed outline in `faint`
Tapping fills it with a short ink-spread (150ms). No checkmarks, no Xs, no red.

**Action.** Words with an arrow, never a filled button: `Write your letter →`. Underlined on hover. The screen's single primary action uses `.link-seal`. Expand and collapse use `+` and `−`.

**Inputs.** No boxes. A hairline underneath, the label in `.t-meta` above. Text is the serif when the user is writing something personal (intentions, letters), sans otherwise.

**Letter.** Paper card with a deckled edge, `.t-letter` body, signed in `.t-meta`. Sealed state shows the wax seal centred; opening it breaks the seal (the only real animation, ~900ms).

**Demo bar.** Fixed at the bottom, `.t-meta`, plain text jump links: `BEFORE · DAY 1 · DAY 11 · NIGHT 27 · EID · SHAWWAL · RESET`. Visible only in demo mode.

## 6. Icons

- Almost none. Use words.
- Allowed glyphs: `→ ↗ ← + −`.
- If a real icon is unavoidable, draw it as a simple inline SVG in ink with a 1.5px stroke. **No icon libraries** (no Lucide, Heroicons, etc.).

## 7. Copy voice

Warm, plain, short. Speak like a friend who also fasts. Never productivity jargon.
