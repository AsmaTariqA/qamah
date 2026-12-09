**Read this file before writing or changing any UI.** If a decision is not covered here, stop and ask. Never fall back to a framework or AI default.

The idea: a Ramadan companion that plans for your weakest self. The look: **calm, soft, dark**. A night page, parchment cards with soft corners arranged in a bento grid, maroon for the one main action, quiet medium-weight headings, and the real moon for every night. Depth comes from blocks of colour sitting side by side. The only real dimensionality is the small layered-circle illustrations (`Orbit`), used where they mean something: an intention, a letter, a return.

The copy in Asma's Dec 9 brief is the source of truth for every screen. Keep its wording; headings keep the brief's full stops ("Plan for your weakest self.").

---

## 1. Colour

Three colours, used flat. Tokens live in `app/globals.css`.

| Token | Value | Use |
|---|---|---|
| `night` (`paper`) | `#03060F` | The page |
| `parchment` (`ink`, `surface`) | `#D8D5B0` | Text on the page; cards, the sidebar, the marquee band and the footer |
| `maroon` (`seal`) | `#390000` | The main action, the chosen option, the current step, the active nav item, the Reflect panel, the seal |

- Inside a parchment block (`.bg-surface` or `.on-surface`) the text tokens flip to night. Inside a maroon block (`.on-maroon`) the main action and chosen option turn parchment. Use the tokens (`ink`, `faint`, `rule`, `wash`, `--action-*`, `--quiet-*`, `--chosen-*`), not raw colours.
- `wash` and `wash-strong` (the text colour at low strength) are the quiet tile fills inside a card or on the page.
- No other colours, no gradient backgrounds. No green for success, no red for errors: errors are words with a thick underline.

## 2. Type

| Class | Font | Use |
|---|---|---|
| `.t-display` | Poppins 500, 34 / 40 / 46 | One per screen: the main line |
| `.t-heading` | Poppins 500, 24 / 28 | Section and card headings |
| `.t-title` | Poppins 500, 18 / 19 | Card titles, goal names |
| `.t-letter` | DM Sans 400, 18 / 19 | Letter bodies |
| `.t-body` | DM Sans 17 | Paragraphs |
| `.t-ui` | DM Sans 15 | Labels, inputs, links |
| `.t-meta` | DM Sans 500, 14 | Small facts: time slot, minutes, day |
| `.t-figure` | Poppins 500 | Day counts, minutes, returns |
| `.wordmark` | Newsreader 300 | The name "Qamah" only (landing hero, header, footer) and the landing stage numbers. Never for headings |

- Calm, not loud: medium weight, moderate sizes. No condensed display faces, no all-caps, no tracked-out labels, no italics.
- Sentence case. Headings follow the brief's copy, full stops included.
- No zero-padded section numbers (`01`). Steps may be numbered `1, 2, 3` where order matters.

## 3. Layout

- The app: a floating parchment sidebar (rounded, inset 12px) on desktop, a top bar on tablets, a floating parchment tab bar on phones. Content max 1200px.
- Screens are **bento grids** (`lg:grid-cols-12`): a wide tile and a narrow tile per row, mixing parchment cards with `wash` tiles. Today: the week of moons (8) beside today's count (4); goals (8) beside the letters (4); the month full width. Plan: three summary tiles, then one card per goal.
- Guided flows (Prepare, Reflect) are a step list beside one large card.
- The landing page hero (from Asma's Figma frame): the name in a huge light Newsreader directly over a flat maroon block that bleeds off the right; the block's left edge is a diagonal leading down to the headline and first action (no plate cut-out). Below it, "Plan for your weakest self" beside the intro and the two actions. The same layered block motif returns beside the stage numbers, behind the seal and in the footer. Then a rounded parchment marquee band, then the four stages as rounded panels inset 12px that pin and slide over each other, a closing section and a night footer with the big wordmark.
- Spacing scale only: `4 8 12 16 24 32 48 72` (and 96+ between landing sections). Separate blocks with space and colour, not hairlines.

## 4. Shapes

- **Soft corners everywhere.** Buttons, inputs' fills, chips, nav items: 12px. Tiles inside cards: 16–20px. Cards: 24px. Panels and landing stages: 28–40px. Pills (chips, idea buttons): fully round.
- Inputs are a 2px underline with the label above; textareas are a rounded `wash` fill.
- **Days and dates are the real moon** (`components/ui/moon.tsx`, NASA SVS frames in `public/moon/`). A kept day is bright, a day that needs adjusting is half bright, a day not marked or still to come is dim. On a parchment block, moons sit on a rounded night square (maroon once a Shawwal fast is marked).
- **No borders on containers, no glass panels, no gradients.** Shadows, blur and 3D only inside the three Uiverse adaptations below. One texture: a faint paper grain over the page.

## 5. Components

**Button.** Rounded 12px, DM Sans semibold, sentence case. `primary` is the screen's one main action (maroon; parchment on a maroon panel) and uses `.q-reveal` (adapted from Uiverse.io by doniaskima, old-catfish-59, MIT): a small folded corner of the other colour bottom right sweeps diagonally across on hover while the words drop out and come back. `secondary` is parchment on the page and night on a parchment card, with the colour sweep. `ghost` and `link` for quiet actions. Arrows `→` spring forward on hover.

**Focus group** (`.q-focus` / `.q-focus-item`, adapted from Uiverse.io by kamehame-ha, chilly-snake-91, MIT). The hovered card grows; the others shrink, blur and fade. Only on: the landing principles, the three Letters cards, the Shawwal carry-forward choices.

**Orbit** (`components/ui/orbit.tsx`, `.q-orbit*`, adapted from Uiverse.io by Smit-Prajapati, smart-liger-5, MIT). Five layered circles at rising depths on a tilted plate under a glass sheet, with a glyph in front: `intention` (a point), `letter` (an envelope), `return` (circles that drift apart and come home on hover). Plates: maroon, parchment, night.

**Toast.** Short success notices rise in at the bottom: "Your intention is saved.", "Your plan is updated.", "Your letter is sealed.". Errors read "Couldn't save this. Try again." Empty states: "Nothing here yet.", "Your first intention is waiting.", "No letters available right now."

**Hover.** The colour sweep (`.sweep`): the other colour rises from the bottom edge over ~420ms. Cards and moons lift 4px.

**Check-in.** "How did today go?" with four rounded answers: I did it. / I did part of it. / I used my backup. / Today was different. Picked per plan, saved together with "Save check-in". The chosen one fills maroon and pops.

**Prepare.** One question per step: the question under a big Newsreader step number on the left, the answer on a parchment card on the right. Step 3 collects up to three intentions (typed or from idea pills). Step 4 pairs each with "Original plan" and "Backup plan"; minutes and time of day are pre-filled and tucked under "Change".

**Plan.** Three columns read left to right: Your intentions (maroon), Your daily plan (parchment), Your backup plans (wash). "Edit plan" edits in place (`app/plan/actions.ts`).

**Account.** A numbered index of rows (Personal information … Sign out) that open in place or link on, not a grid of cards.

**Letter and envelope.** A parchment envelope with a back panel, a letter tucked inside, a front pocket of three folds and a top flap with the maroon Q seal on its point. Opening plays in order: the seal breaks, the flap swings up, the letter slides out.

**Demo.** Two ways in: start with your own goals (a blank guest, a few days before Ramadan, straight to Prepare) or look at the sample month.

## 6. Motion

Squash and stretch on press, anticipation before travel, follow-through after it, and a pop when something is chosen. `--ease-out-soft` for travel, `--ease-spring` for feedback. Nothing over a second. GSAP runs only on the landing page (`components/home/stack-motion.tsx`), one effect per place: reading-progress line, hero block parallax, problem paragraph lit word by word, the five steps pinned and scrolled sideways (wide screens; native snap scroll elsewhere), the closing panels sliding over each other, the final invitation zooming in, headings wiped in. Everything respects `prefers-reduced-motion`.

## 7. Icons

Almost none. Use words. Allowed glyphs: `→ ↗ ← + −`. If an icon is unavoidable, a simple inline SVG with a 2px stroke. **No icon libraries.**

## 8. Copy voice

Warm, plain, short. Speak like a friend who also fasts. Never productivity jargon. Say something once.
