# Paper & Ink

Courtside’s design system. A scouting report printed on good paper: serif titles, hairline rules, and mono numerals. System theme is the default, adapting to OS appearance in light and dark mode.

Reference sheets, unchanged:

- [docs/design/courtside-concept.html](docs/design/courtside-concept.html) — color tokens, type scale, component styling, layout grid
- [docs/design/wireframes.html](docs/design/wireframes.html) — page jobs and region spans

Use these values. Do not invent colors. Mint and rim orange are retired as the brand.

## Color

Tokens live in `app/globals.css` as OKLCH custom properties, exposed to Tailwind through `@theme inline`. shadcn names (`background`, `foreground`, `card`, `primary`, and the rest) stay, so existing components keep working.

`--brand` is pulse blue, and it changes between modes. It matches `--primary`. Use it sparingly: a button, a focus, a small mark. Do not paint large surfaces with it.

`--brand-text` is pulse blue used as text or a link (6.0:1 light, 10.0:1 dark). In light mode, primary buttons use white text (`oklch(0.99 0 0)`, 4.9:1); in dark mode they use dark ink (`oklch(0.18 0.01 250)`, 8.3:1).

`--up` and `--down` are only for change. Always pair them with an arrow and a sign (`▲ +2.4`, `▼ −1.1`). Never use color alone. Soft fills (`--up-soft`, `--down-soft`) sit behind that label. `--destructive` aliases `--down`.

| Token | Light | Dark | Light ratio | Dark ratio |
| --- | --- | --- | --- | --- |
| background | `oklch(0.985 0.003 245)` | `oklch(0.15 0.008 250)` | 17.4:1 ink | 17.5:1 ink |
| foreground | `oklch(0.2 0.01 250)` | `oklch(0.96 0.004 245)` | 17.4:1 | 17.5:1 |
| card | `oklch(0.995 0.002 245)` | `oklch(0.19 0.009 250)` | 17.9:1 ink | 16.5:1 ink |
| muted | `oklch(0.955 0.005 245)` | `oklch(0.24 0.01 250)` | 5.7:1 muted text | 6.6:1 muted text |
| muted-foreground | `oklch(0.48 0.012 250)` | `oklch(0.72 0.01 248)` | 6.3:1 | 7.9:1 |
| border | `oklch(0.88 0.008 245)` | `oklch(0.3 0.01 250)` | 1.4:1 on purpose | 1.4:1 on purpose |
| border-strong | `oklch(0.62 0.012 248)` | `oklch(0.5 0.012 248)` | 3.5:1 controls | 3.3:1 controls |
| primary / brand | `oklch(0.54 0.125 245)` | `oklch(0.74 0.095 242)` | 4.9:1 label | 8.3:1 label |
| primary-foreground | `oklch(0.99 0 0)` | `oklch(0.18 0.01 250)` | 4.9:1 on primary | 8.3:1 on primary |
| brand-text | `oklch(0.49 0.095 245)` | `oklch(0.78 0.085 240)` | 6.0:1 | 10.0:1 |
| ring | `oklch(0.55 0.1 242)` | `oklch(0.74 0.095 242)` | 4.6:1 focus | 8.1:1 focus |
| secondary | `oklch(0.94 0.007 245)` | `oklch(0.26 0.01 250)` | 15.2:1 ink | 13.8:1 ink |
| accent | `oklch(0.94 0.018 242)` | `oklch(0.26 0.02 242)` | 15.1:1 ink | 13.5:1 ink |
| up | `oklch(0.52 0.12 155)` | `oklch(0.8 0.17 155)` | 5.0:1 | 11.3:1 |
| up-soft | `oklch(0.95 0.04 155)` | `oklch(0.26 0.05 155)` | 4.6:1 up text | 8.7:1 up text |
| down | `oklch(0.54 0.2 25)` | `oklch(0.72 0.16 22)` | 5.4:1 | 7.4:1 |
| down-soft | `oklch(0.95 0.03 25)` | `oklch(0.26 0.05 22)` | 4.8:1 down text | 5.9:1 down text |
| chart-1 | `oklch(0.55 0.105 242)` | `oklch(0.74 0.095 242)` | 4.6:1 PR line | 8.1:1 PR line |
| chart-2 | `oklch(0.58 0.15 48)` | `oklch(0.75 0.15 52)` | 4.3:1 | 8.5:1 |
| chart-3 | `oklch(0.52 0.12 155)` | `oklch(0.8 0.15 155)` | 5.0:1 | 11.2:1 |
| chart-4 | `oklch(0.55 0.15 320)` | `oklch(0.76 0.13 320)` | 5.0:1 | 8.7:1 |
| chart-5 | `oklch(0.45 0.02 248)` | `oklch(0.7 0.02 248)` | 7.1:1 | 7.4:1 |
| highlight-bg | `oklch(0.89 0.055 242)` | `oklch(0.42 0.075 242)` | 12.0:1 text | 7.3:1 text |
| highlight-text | `oklch(0.2 0.01 250)` | `oklch(0.98 0.004 245)` | 12.0:1 | 7.3:1 |

Body text is `foreground` on `background` (17.4:1 light, 17.5:1 dark). Muted text is `muted-foreground` on `background` (6.3:1 light, 7.9:1 dark) and on `muted` (5.7:1 light, 6.6:1 dark). Both clear 4.5:1. `border` is a hairline and is low contrast on purpose.

Popover uses the card color. Sidebar tokens alias muted, primary, and accent. `--input` aliases `--border-strong`.

The destructive button label is `oklch(0.99 0 0)` in light mode, because ink on the down red is under 4.5:1. In dark mode the label is the page background, `oklch(0.15 0.008 250)`.

## Type

Loaded with `next/font` in `lib/fonts.ts`. Geist Sans and Geist Mono come from the `geist` package already in the app. EB Garamond comes from Google Fonts through `next/font`. No new dependency.

| Role | Face | Size / line-height | Use |
| --- | --- | --- | --- |
| Display | EB Garamond 500 | 52 / 54, tracking −0.01em | Hero titles. Class `font-display text-display`. |
| Title | EB Garamond 500 | 30 / 34 | Page and section titles. Class `font-display text-title`. |
| Heading | EB Garamond 500 italic | 20 / 26 | Subheads. Class `font-display text-heading italic`. |
| Eyebrow | Geist 500, caps, +0.08em | 11 / 16 | Labels over numbers. Class `eyebrow`. |
| Body | Geist | 14 / 22 | UI and body copy. Class `text-body`. The sheet’s body sample is set in mono; the final rule is Geist for UI and body. |
| Numerals | Geist Mono, tabular | 16 / 24 | A number standing alone as data. Class `num`. |

EB Garamond is for titles at 20px and up (display, title, heading, and a `CardTitle` or heading that is at least `text-xl`). Never use it below 20px, and never on labels, buttons, table cells, or other small UI text. Weight is 500. Do not add `font-bold` or `font-semibold` on a Garamond title; that weight is not in the face and the browser fakes it. The italic heading role is opt-in, so an existing `h3` does not become italic by itself.

`num` sets Geist Mono and `tabular-nums`. Use it when the number stands alone as data: a stat value, a price, a PR figure, a percent change on its own, a numeric table cell, or a chart tick. A number inside a running sentence stays in Geist body text.

## Grid

Breakpoints are Tailwind’s defaults. No custom breakpoints.

| | Tailwind | Columns | Gutter | Margin | Max width |
| --- | --- | --- | --- | --- | --- |
| Mobile | below `md` (under 768px) | 4 | 16px | 16px | fluid |
| Tablet | `md` to `lg` (768–1023px) | 8 | 20px | 24px | fluid |
| Desktop | `lg` and up (1024px+) | 12 | 24px | 32px | 1440px, centered |

The `page` class is that container: max width 1440px, centered, padding inside the max width. A 1440px frame has 32px margins. Wider screens stay 1440px and center.

`page-grid` is the column grid (4 / 8 / 12, gutters 16 / 20 / 24). Span with `col-span-*`. Blocks start on a column line and span a whole number of columns.

The signed-in layout (`app/(main)/layout.tsx`) uses `page`. Page content is not rebuilt onto the grid in this pass.

## Page jobs

From the wireframes. These are the jobs, not a build list for this change.

- **Dashboard** is private and portfolio-first: how is my money doing, and what should I do next?
- **Dashboard, empty** is a new user with no holdings: one clear first step, with picks as the main content.
- **Explore** is market-wide discovery: who should I look at next?
- **Player** asks: is this player worth it?
- **Profile** is public reputation. Percentages only. Never dollar amounts.

## Nav

Target, not built here. A top bar on every page: the wordmark on the left, and Dashboard, Explore, and an avatar on the right. There is no notifications tab.

The avatar has an unread dot. Its dropdown holds My profile, Notifications (with an unread count), Settings, and Log out. The dropdown is a popover and does not sit on the grid.

Below `md` (768px), navigation and account links collapse into a single morphing hamburger menu on the right (carrying the unread dot when signed in) so the full 20px EB Garamond wordmark fits cleanly down to 320px.

## Region spans

From `docs/design/wireframes.html`. Counts are mobile / tablet / desktop columns (4 / 8 / 12). Desktop order is the stacking order on tablet and mobile.

Dashboard, Player, and Profile share two bands: a 4 + 8 top band (value or PR beside a chart) and an 8 + 4 lower band (table or list beside a side column). On Profile the chart row is the 8 + 4 band.

**Top bar.** 4 / 8 / 12. Full width inside the margins.

**Dashboard**

| Region | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| Portfolio value | 4 | 8 | 4 |
| Value chart | 4 | 8 | 8 |
| Holdings | 4 | 8 | 8 |
| Top performers | 4 | 4 | 4 |
| Picks for you | 4 | 4 | 4 |

**Dashboard, empty**

| Region | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| Portfolio value | 4 | 8 | 4 |
| Build your first portfolio | 4 | 8 | 8 |
| Picks for you, enlarged | 4 | 8 | 8 |
| Top performers | 4 | 8 | 4 |

**Explore**

| Region | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| Search + filters | 4 | 8 | 12 |
| Trending up | 4 | 4 | 4 |
| Falling | 4 | 4 | 4 |
| Underrated | 4 | 8 | 4 |
| Player table | 4 | 8 | 12 |

**Player**

| Region | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| Player header | 4 | 8 | 12 |
| Pulse Rating | 4 | 8 | 4 |
| PR chart | 4 | 8 | 8 |
| Points | 2 | 2 | 2 |
| Assists | 2 | 2 | 2 |
| Rebounds | 2 | 2 | 2 |
| Steals | — | — | 2 |
| Blocks | — | — | 2 |
| TS% | 2 | 2 | 2 |
| Game log | 4 | 8 | 8 |
| Sentiment | 4 | 8 | 4 |

On tablet and mobile, Steals and Blocks drop off. Mobile pairs Points with Assists, then Rebounds with TS%.

**Profile**

| Region | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| Profile header | 4 | 8 | 12 |
| Return % chart | 4 | 8 | 8 |
| Record + best calls | 4 | 8 | 4 |
| Public holdings | 4 | 8 | 12 |

Public holdings are a percent of the portfolio. No dollar amounts.
