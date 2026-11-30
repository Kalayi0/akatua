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

1. **Calculator first.** The opening screen is a headline beside a large
   calculator. You type or drag, or tap a common salary, and see the
   take-home figure.
2. **Type: Bricolage Grotesque for display, Archivo for text.** Both were
   checked glyph by glyph to contain the cedi sign (₵, U+20B5) and tabular
   figures. Instrument Sans, Manrope, Onest, Sora and Instrument Serif lack ₵
   and would have broken every amount. Headlines are set big and tight, around
   72px on desktop. The take-home figure is the biggest thing on the page.
3. **Colour: Kente night.** The opening screen is a near-black field
   (#141414) with white type, and "everything." is set in kente gold
   (#F2B705). Gold is the one accent: the slider thumb, the rate ticker and
   the "you are here" dot. An earlier marigold version read as washed out.
   - A thin stripe of green, gold and red, the colours of the cloth and the
     flag, runs along the top of the page and the footer, and nowhere else.
   - Below the hero, the page is a warm off-white with black ink.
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
| First visit | load, once | headline lines rise in sequence, then the figure rolls up from zero | CSS, 60ms stagger, under 800ms |
| Quick-salary chips | tap | the chip presses in, and the figure rolls | `:active` scale 0.97, 120ms |
| Breakdown bar | salary changes | segments slide and resize | `transform: scaleX` + translate, spring easing via CSS `linear()` |
| Tax staircase | salary changes | each step fills from the bottom, staggered | `scaleY`, 40ms stagger, ease-out |
| Tabs | tap | the active pill slides under the label, and the panel crossfades | transform + spring `linear()`, View Transitions where supported |
| Old/new toggle | tap | the pill slides, and the difference rolls | the same pill, NumberFlow |
| Reverse answer | typing | the answer rolls | NumberFlow |
| Copy payslip | tap (rare, so allowed a flourish) | the icon morphs to a tick, and a toast rises | CSS |
| Rate ticker | always, slowly | the PAYE bands scroll past like a market ticker | CSS marquee; paused on hover, stopped under reduced motion |
| Sections | scroll into view | fade up 16px | `animation-timeline: view()` inside `@supports`, otherwise shown at once |
| Headline | scrolling away from the top | the letters of "everything." let go one by one and fall, spinning | one `--p` variable written per frame, `calc()` per letter |
| Follow your cedi | scrolling through a pinned section | your own pay as a stack of notes: SSNIT turns gold and leaves, the tax-free slice turns green, red bites grow into each band, then fly off to GRA, and the take-home rolls down | `position: sticky`, `--p` per frame, transforms only; scrolling back plays it in reverse |
| Rate ticker | scroll speed | races ahead as you scroll down, runs backwards as you scroll up, then coasts back | Web Animations `playbackRate` |

## Avoid

- Glows, gradient text, glass effects, and a label over every section.
- Animating width, height, top or left, or `transition: all`.
- Scroll-jacking, parallax, and magnetic or tilt cursor effects. Scroll-linked motion is fine because the reader stays in control: the page never takes over the scroll, and scrolling back runs it in reverse.
- Scroll-linked motion under reduced motion. Akatua instead shows the story as a plain list beside a still picture.
- Motion as the only way to show information. Under reduced motion, keep the
  fades and drop the travel.
