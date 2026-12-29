# UI design system

The interface is built from shadcn/ui components (new-york style) on Tailwind
CSS 4. This page covers what the components do not decide for you.

| What                                       | Where                           |
| ------------------------------------------ | ------------------------------- |
| Colour, font, shadow and easing tokens     | `src/app/globals.css`           |
| shadcn/ui primitives                       | `src/shared/components/ui`      |
| Shared patterns (page header, empty state) | `src/shared/components`         |
| Identity colours                           | `src/shared/lib/tile-colors.ts` |
| Motion classes                             | `src/shared/lib/motion.ts`      |
| shadcn/ui configuration                    | `components.json`               |

## Principles

1. **Show the product.** Real content explains more than a description.
2. **One idea per section.**
3. **Say only what is true.** Counts on screen come from code.
4. **One top-level heading per screen.** Section and card titles step down.
5. **Nothing decorative.** No sparkles, gradient text or icon tiles. Depth comes
   from space, type size and hairlines.
6. **Ask for little, show the rest on request.** A form asks what it cannot guess.
   Everything else has a default that can be changed.
7. **Say what to do before giving a number.** A score never stands alone.

## What keeps it consistent

- Styles that repeat are components, listed in [Shared patterns](#shared-patterns).
  Look there before writing a new one.
- ESLint rejects raw Tailwind colours, one-off text and corner sizes, and `vh`
  heights in every component outside `src/shared/components/ui`.

## Colour

Use tokens, not raw Tailwind colours. Every colour has one job.

| Colour   | Token                                                           | Use for                                       |
| -------- | --------------------------------------------------------------- | --------------------------------------------- |
| Blue     | `primary` and its `subtle`, `muted`, `border`, `emphasis` steps | Actions, links, focus, chart lines            |
| Navy     | `navy`, `stage`                                                 | Large numbers, and the one dark surface       |
| Neutrals | `foreground`, `muted-foreground`, `border`, `muted`             | Text, borders, quiet surfaces                 |
| Green    | `success`                                                       | A good result, a completed session            |
| Amber    | `warning`                                                       | The weakest part of a score, a tip, a warning |
| Red      | `destructive`                                                   | Errors and destructive actions only           |
| Identity | `TILE_COLORS`, `TILE_ACCENT`                                    | Telling rounds and people apart               |

- `stage` is the only dark surface: navy, lit from above. It is kept for the
  sign-in panel, a spoken interview, the finish screen, the end of the landing
  page and the one banner at the top of a page (`SpotlightBanner`).
- A score is navy whatever its value. The words beside it say what it means. In a
  breakdown, the weakest part is amber.
- Chosen is always light blue: the current page, a picked card, a ticked row.
  Pointing at something is grey.
- Recording is blue, never red.
- Rounds use a tinted chip and people use a tinted circle, so shape says what the
  thing is and hue says which one. You are always navy.
- Never rely on colour alone. Add a word, an icon or a shape.

## Surfaces

| Surface                     | Style                                                |
| --------------------------- | ---------------------------------------------------- |
| Page and sidebar            | White and near-white, with no line between groups    |
| Card                        | A hairline and `rounded-xl`, no shadow               |
| Menu, popover, dialog       | A shadow, because these float                        |
| Bar that content runs under | `glass`: phone bars, the landing menu, the Start bar |
| Voice controls              | `glass-dark`, on `stage`                             |

- Do not use `glass` on a card, a form or a report. There is nothing behind them
  to see, and it only lowers contrast.
- Both glass styles turn solid when someone asks their device to reduce
  transparency.

## Typography

| Role                 | Style                                                                             |
| -------------------- | --------------------------------------------------------------------------------- |
| Page title           | Bricolage Grotesque (`font-display`), semibold, `text-3xl`, `text-4xl` from `sm:` |
| Section heading      | `font-display`, semibold, `text-xl`                                               |
| Card or dialog title | `font-display`, semibold, `text-lg`                                               |
| Large number         | `font-display`, semibold, navy, `tabular-nums`                                    |
| Body                 | Geist, 14 to 16 px                                                                |
| Panel label          | Geist, `text-xs`, uppercase (`PANEL_LABEL`)                                       |
| Code                 | Geist Mono                                                                        |

Use sentence case for titles, buttons, menus and options. The landing page uses the
same scale, one or two steps larger.

## Layout

- Wrap every app page in `PageContainer` and start it with `PageHeader`.
- Use `SectionHeader` for groups inside a page, and `PageSection` for a full-width
  part of a report or of Progress. It uses a hairline and space, not a card.
- Use one filled button per view. Other actions are `outline` or `ghost`, and
  navigation is a link.
- Separate objects with cards. Inside a card, separate rows with hairlines, not
  nested cards.
- Left-align lists, forms and app pages. Centre only a single focal thing.

## The same everywhere

- A level or an interviewer never changes how a control works.
- Every list page has the same parts in the same order: search, filters, Add,
  then the list. Adding and editing happen in a dialog.
- Every report starts with one thing to work on, in a `SpotlightBanner`.
- Details come second, behind one clearly named control.

## Shared patterns

| Component          | Use                                                         |
| ------------------ | ----------------------------------------------------------- |
| `Figure`           | A headline number, always in the display font               |
| `SpotlightBanner`  | The one thing that matters most on a page                   |
| `ChoiceCards`      | One choice from a few that need explaining                  |
| `SegmentedControl` | One choice from two or three short labels                   |
| `UnderlineToggle`  | Switching what a section shows                              |
| `EmptyStateCard`   | Nothing here yet, with up to two actions                    |
| `ErrorStateCard`   | A failed load, with a retry                                 |
| `InitialsAvatar`   | A person, in their identity colour                          |
| `LibraryToolbar`   | Search, filters and the Add button above every list         |
| `Accordion`        | Topics that open on request                                 |
| `Popover`          | Choices kept behind one button, such as filters             |
| `Spinner`          | Waiting, always beside words that say what for              |
| `Badge`            | Status, using the `success`, `warning` or `outline` variant |

- **Buttons.** Use `isPending` and `pendingLabel` for anything that waits. They add
  the spinner, block a second press and tell screen readers.
- **Forms.** Keep the focus style from the primitives. Show errors inline, in
  words that say how to fix them.
- **Charts.** Draw in theme colours. Give each series its own labelled panel. Do
  not draw a trend with fewer than four points.
- **Icons.** Lucide, at text size, beside the words they support. A button that
  is only an icon needs an accessible name.

## Loading and errors

- Every wait shows something. A page or a list shows its own outline
  (`page-skeletons.tsx`, inside `LoadingRegion`), a button shows a spinner, and
  the interviewer shows that they are thinking.
- An outline has the shape of what replaces it, so nothing jumps.
- A failed load shows `ErrorStateCard` with a retry. A failed action shows a
  message beside the control, and keeps what was typed.
- Never show a raw error. See [Errors](security.md#errors).

## Small screens

- Use `dvh` for full-height screens, not `vh`.
- Name the columns of every grid at the base size, such as `grid-cols-1`.
- Set dialog widths from `sm:` up, so the mobile limit still applies.
- Draw charts at the width they occupy (`useElementWidth`).
- Allow long button text to wrap in dialogs.
- Check each screen at 360 px and 390 px. Nothing may scroll sideways.

## Motion

- Move something only to show what changed: a panel opening, a new question, rows
  arriving. Nothing moves for decoration.
- Use one easing, `ease-soft`.
- Colour changes take 150 ms and entrances 300 ms.
- Use `CONTENT_ENTER`, `ROW_ENTER` and `staggerDelay` for lists and loaded
  content.
- `prefers-reduced-motion` is handled in `globals.css`. Motion driven by
  JavaScript must check it too.

## Wording

Use one name for each thing:

| Thing               | Name                                    |
| ------------------- | --------------------------------------- |
| Start a new one     | New interview                           |
| Saved record        | Interview                               |
| Several rounds      | A full day                              |
| Single questions    | Quick drills                            |
| Interviewer profile | Interviewer                             |
| Marks               | Score, always out of 5                  |
| Account actions     | Sign in, Create account, Sign out       |
| Main pages          | Home, Quick drills, Progress, Library   |
| Library pages       | Interviewers, Job descriptions, Resumes |

The code still says `session`, `persona` and `loop` for the saved record, the
interviewer profile and the full day.

- Write for someone who has never had an interview. Explain a term or avoid it.
- Use British spelling in text the user reads.
- Keep the verb in a pending button: "Saving…", "Deleting…".
- An error says "Couldn't …", then what to do, in full sentences. It never names a provider, table
  or status code.
- A confirmation is a few words with no full stop: "Profile saved".
- Never reveal whether an email address has an account.

## Before shipping a screen

- Is there one top-level heading, inside a `PageHeader`?
- Can you say what every colour means?
- Does it work at 360 px wide?
- Are loading, empty and error states covered?
- Is every name the one in the table above?
