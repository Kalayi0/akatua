# Akatua: design brief

Two earlier versions missed. The first borrowed the template look: a dark
hero, glow blobs, shimmering gradient text, a small label over every heading,
and identical cards. The second went plain, a paper document with tables, and
was dull. This brief comes from looking at products that get this right and
reading what designers write about the difference. Every decision below names
its reason.

## What the research says

- **The tool is the hero.** Wise puts a live calculator directly under its
  headline: big amounts, the rate, the fees, the arrival time
  ([wise.com](https://wise.com/gb/)). Nobody comes to a pay calculator for a
  slogan.
- **Type is the fastest signal that a person made the page**, and a page set
  only in Inter reads as a default
  ([Kosta](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)).
  Wise's identity is mostly one heavy display face set huge.
- **Own one colour, and give every other colour a job.** Wise moved from
  "safe" fintech blue to its own bright green
  ([Tearsheet](https://tearsheet.co/marketing/from-safe-blue-to-citrus-green-how-wise-rebranded-to-an-identity-that-is-exciting-and-good-for-its-bottom-line/)).
  The indigo-to-purple range is the generated-site default
  ([dev.to](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)).
- **Hierarchy, not a grid of equal cards.** One thing is large and the rest
  steps back. Secondary tools open when asked for, each in its own tray
  ([Family](https://benji.org/family-values)).
- **Motion that is quick, interruptible, and rarer where things happen often.**
  UI animations stay under about 300ms, animate only `transform` and
  `opacity`, and save the flourish for rare actions
  ([Emil Kowalski](https://emilkowal.ski/ui/great-animations),
  [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion),
  [Rauno](https://rauno.me/craft/interaction-design),
  [web.dev](https://web.dev/articles/animations-guide)).
- **Built for thumbs and metered data.** Use 44px targets, inputs at 16px or
  larger so iOS does not zoom, and `inputmode="decimal"`
  ([Vercel guidelines](https://vercel.com/design/guidelines)). Keep the motion
  library budget small.

## Decisions

1. **The headline is the answer.** The opening screen says "GH₵5,000.00 on
   paper, GH₵3,939.25 in your account" with the reader's own numbers, and
   the salary box sits right under it, so on a phone the answer and the input
   share the first screen. There is no slogan, eyebrow line or row of
   checkmarks.
2. **Type: Bricolage Grotesque for display, Archivo for text.** Both were
   checked glyph by glyph to contain the cedi sign (₵, U+20B5) and tabular
   figures. Instrument Sans, Manrope, Onest, Sora and Instrument Serif lack ₵
   and would have broken every amount. Headlines are set big and tight, around
   72px on desktop. The take-home figure is the biggest thing on the page.
3. **Colour: kente on plain white.** The page is plain white in light mode
   and near-black (#0B0B0B) in dark mode, following the phone's setting.
   An earlier "Kente night" version kept a black top section in both modes,
   which made the light theme a toggle that changed almost nothing. The three kente colours each have one job everywhere:
   green (#1F9D55) is what you keep, red (#D7263D) is what goes to GRA, and
   gold (#F2B705) is SSNIT, plus the slider thumb and the "you are here" dot. An earlier marigold version read as washed out.
   - A thin stripe of green, gold and red sits under the "akatua" wordmark.
     That is the mark; it appears nowhere else.
   - Text in gold, green or red uses darker shades on white (#8A6200,
     #178A4A, #D7263D) and the full kente shades on black, so it passes
     WCAG AA in both. Bars and coins use the full shades in both.
   - Meaning colours stay the same everywhere: green is take-home, red is
     PAYE, gold is SSNIT, violet is Tier 3, and blue is the flat tax on bonus
     and overtime.
   - Text colours pass WCAG AA on their backgrounds. The dark theme uses
     lighter tints of the same colours.
4. **Shapes: big radii and flat fills.** Panels are chunky and rounded, with
   solid fills and no glassmorphism. One soft shadow, only under the
   calculator.
5. **Progressive disclosure.** Beneath the calculator, one set of tabs holds
   Payslip, Tax bands, September change, Reverse and Payroll, so the page is
   not one long scroll of identical sections.
6. **The data is the imagery.** The page uses no illustrations or stock art.
   The pictures are the where-it-goes bar, the band staircase and the
   September curve.
7. **Plain, specific copy.** "You keep GH₵ 4,689.25", not "unlock your
   financial clarity".

## Motion (about 6 kB of library; the rest is CSS)

| What | Trigger | Movement | How |
|---|---|---|---|
| Take-home figure | salary changes | each digit rolls to its new value, up or down with the trend | NumberFlow |
| First visit | load, once | the take-home figure rolls up from zero | NumberFlow |
| Quick-salary chips | tap | the chip presses in, and the figure rolls | `:active` scale 0.97, 120ms |
| Breakdown bar | salary changes | segments slide and resize | `transform: scaleX` + translate, spring easing via CSS `linear()` |
| Tax staircase | salary changes | each step fills from the bottom, staggered | `scaleY`, 40ms stagger, ease-out |
| Tabs | tap | the active pill slides under the label, and the panel crossfades | transform + spring `linear()`, View Transitions where supported |
| Old/new toggle | tap | the pill slides, and the difference rolls | the same pill, NumberFlow |
| Reverse answer | typing | the answer rolls | NumberFlow |
| Copy payslip | tap (rare, so allowed a flourish) | the icon morphs to a tick, and a toast rises | CSS |
| Sections | scroll into view | fade up 16px | `animation-timeline: view()` inside `@supports`, otherwise shown at once |
| Follow your cedi | scrolling through a pinned section | your pay as 100 coins, one per pesewa of every cedi: SSNIT's turn gold and hop into the SSNIT pile, the tax-free ones light up, GRA's turn red and hop into the GRA pile, the rest turn green | `position: sticky`, `--p` per frame, each coin's own start and an arc made with `calc()`; scrolling back plays it in reverse |

## Avoid

- Glows, gradient text, glass effects, and a label over every section.
- Animating width, height, top or left, or `transition: all`.
- Scroll-jacking, parallax, and magnetic or tilt cursor effects. Scroll-linked motion is fine because the reader stays in control: the page never takes over the scroll, and scrolling back runs it in reverse.
- Scroll-linked motion under reduced motion. Akatua instead shows the story as a plain list beside a still picture.
- Motion as the only way to show information. Under reduced motion, keep the
  fades and drop the travel.

## Outside review, 30 November 2026

Three reviewers looked at screenshots without being told who made the site:
a fintech product designer, an accountant in Accra who lives on their phone,
and a critic who audits AI-generated sites. All three were AI models, so this
is a first filter, not user research. They scored it 6, 7 and 7 out of 10 on
"looks AI-made". They agreed the copy and the September verdict read as
authored. They also agreed the shell read as a template: the eyebrow,
accent-word headline and checkmark-row hero, the ✦ marquee, every heading a
short line with a full stop, falling letters that covered the paragraph,
pills everywhere, and the answer two screens down on a phone.

What changed as a result:

- The headline became the reader's own numbers, with the input right under it.
- The ticker, the background ring, the checkmark row, the falling letters, the
  `</>` icon and the footer stripe went. Headings dropped the full stops.
- The tools tabs became plain text with an underline. Pill buttons became
  squarer, and the cards' radius came down.
- The September verdict moved into the calculator card.
- The repeated "not yet checked" notes went once the figures behind them were
  checked against GRA's and SSNIT's own pages (30 November 2026). One dated
  line under the result says so, and the footer lists the sources.
- "Tested against 400 payslips" went. Those were 400 generated cases checking
  the browser against the Python, not real payslips.
- The cedi story gained labels for thin bands, a clean ending with the tax
  gone, and a skip button. One cedi format is used throughout: GH₵3,939.25.
- People asked for a WhatsApp share button and for their salary to be
  remembered. The share link carries the salary (`?basic=`), and the salary
  is stored only in the browser.

The palette stayed Kente night, by choice, although one reviewer wanted a
light hero.

## Second review and what followed, 30 November 2026

The same three reviewers, fresh, scored the cleaned-up site 6, 5 and 6. The
owner also found the stacked-box scroll story unattractive. The changes:

- The salary is typed straight into the headline number. The input card is
  gone, and the take-home figure sits under it in green.
- One meaning per colour (above). Before, gold meant the take-home figure in
  the hero but SSNIT everywhere else.
- The scroll story became 100 coins hopping into labelled SSNIT and GRA
  piles. The old grey boxes looked like a loading skeleton, and their arrows
  pointed at nothing.
- The theme toggle and the coin logo went. The tabs got plain names (Tax
  bands, Old vs new, Work backwards, Employers) and wrap on a phone. The tool
  panels lost their card and their letter-spaced capitals.

## Third review, 30 November 2026

Scores 6, 5 and 5 (designer, accountant, critic), against 7, 6, 7 and then
6, 5, 6. All three named the coin story as the best idea on the site. The
critic's strongest remaining tell was the black top section in light mode, which the owner
asked to change at the same time: light mode is now white throughout. The
take-home figure is now clearly bigger than the salary input, and the pencil
icon went.

Afterwards, allowances moved onto the first screen, under the salary. The
accountant reviewer raised it in all three rounds: most Ghanaian payslips
carry taxed transport or housing allowances, so a basic-only figure was wrong
for most people. Shared links carry both amounts
(`?basic=5000&allowances=1000`), and both are remembered in the browser.
