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
5. **Nothing decorative.** No sparkles, glows, gradient text or icon tiles.

## Colour

Use tokens, not raw Tailwind colours. Every colour has one job.

| Colour   | Token                                                           | Use for                                       |
| -------- | --------------------------------------------------------------- | --------------------------------------------- |
| Blue     | `primary` and its `subtle`, `muted`, `border`, `emphasis` steps | Actions, links, focus, chart lines            |
| Navy     | `navy`, `sidebar`                                               | Large numbers, the sidebar, the sign-in panel |
| Neutrals | `foreground`, `muted-foreground`, `border`, `muted`             | Text, borders, quiet surfaces                 |
| Green    | `success`                                                       | A good result, a completed session            |
| Amber    | `warning`                                                       | A weak result, an unfinished session          |
| Red      | `destructive`                                                   | Errors and destructive actions only           |
| Identity | `TILE_COLORS`, `TILE_ACCENT`                                    | Telling rounds and people apart               |

- A low score is amber, never red.
- Recording is blue, never red.
- Rounds use a tinted chip and people use a solid circle, so shape says what the
  thing is and hue says which one.
- Never rely on colour alone. Add a word, an icon or a shape.

## Typography

| Role                 | Style                                                  |
| -------------------- | ------------------------------------------------------ |
| Page title           | Bricolage Grotesque (`font-display`), bold, `text-3xl` |
| Section heading      | `font-display`, semibold, `text-xl`                    |
| Card or dialog title | `font-display`, semibold, `text-lg`                    |
| Large number         | `font-display`, bold, navy, `tabular-nums`             |
| Body                 | Geist, 14 to 16 px                                     |
| Panel label          | Geist, `text-xs`, uppercase (`PANEL_LABEL`)            |
| Code                 | Geist Mono                                             |

Use sentence case for titles, buttons, menus and options.

## Layout

- Wrap every app page in `PageContainer` and start it with `PageHeader`.
- Use `SectionHeader` for groups inside a page.
- Use one filled button per view. Other actions are `outline` or `ghost`, and
  navigation is a link.
- Separate objects with cards. Inside a card, separate rows with hairlines, not
  nested cards.
- Left-align lists, forms and app pages. Centre only a single focal thing.

## Shared patterns

| Component        | Use                                                         |
| ---------------- | ----------------------------------------------------------- |
| `StatTile`       | One headline number with a label                            |
| `EmptyStateCard` | Nothing here yet, with up to two actions                    |
| `ErrorStateCard` | A failed load, with a retry                                 |
| `InitialsAvatar` | A person, in their identity colour                          |
| `LibraryToolbar` | Search and actions above a library list                     |
| `Badge`          | Status, using the `success`, `warning` or `outline` variant |

- **Forms.** Keep the focus style from the primitives. Show errors inline, in
  words that say how to fix them.
- **Charts.** Draw in theme colours. Give each series its own labelled panel. Do
  not draw a trend with fewer than four points.
- **Icons.** Lucide, at text size, beside the words they support. A button that
  is only an icon needs an accessible name.

## Small screens

- Use `dvh` for full-height screens, not `vh`.
- Name the columns of every grid at the base size, such as `grid-cols-1`.
- Set dialog widths from `sm:` up, so the mobile limit still applies.
- Draw charts at the width they occupy (`useElementWidth`).
- Allow long button text to wrap in dialogs.
- Check each screen at 360 px and 390 px. Nothing may scroll sideways.

## Motion

- Use one easing, `ease-soft`.
- Colour changes take 150 ms and entrances 300 ms.
- Use `CONTENT_ENTER`, `ROW_ENTER` and `staggerDelay` for lists and loaded
  content.
- `prefers-reduced-motion` is handled in `globals.css`. Motion driven by
  JavaScript must check it too.

## Wording

Use one name for each thing:

| Thing               | Name                                         |
| ------------------- | -------------------------------------------- |
| Start a new one     | New interview                                |
| Saved record        | Session                                      |
| Single questions    | Quick drills                                 |
| Interviewer profile | Persona                                      |
| Account actions     | Sign in, Create account, Sign out            |
| Main pages          | Dashboard, Quick drills, Sessions, Analytics |
| Library pages       | Personas, Job descriptions, Resumes          |

- Use British spelling in text the user reads.
- Keep the verb in a pending button: "Saving…", "Deleting…".
- An error says what happened and what to do. It never names a provider, table
  or status code.
- Never reveal whether an email address has an account.

## Before shipping a screen

- Is there one top-level heading, inside a `PageHeader`?
- Can you say what every colour means?
- Does it work at 360 px wide?
- Are loading, empty and error states covered?
- Is every name the one in the table above?
