# Snip Design System

A compact visual language inspired by lovable.dev's look and feel (style only).

## Tokens

### Color

- `--bg`: `#09090b` (near-black page)
- `--bg-elevated`: `#0f1015` (slightly raised surface)
- `--surface`: `#13141b` (cards and controls)
- `--surface-soft`: `#171925` (table rows and muted blocks)
- `--border`: `rgba(255, 255, 255, 0.12)`
- `--border-strong`: `rgba(255, 255, 255, 0.2)`
- `--text`: `#f4f4f7`
- `--text-muted`: `#a7a9b5`
- `--success`: `#8ef3be`
- `--error`: `#ff9a9a`
- `--link`: `#ffd9c8`
- `--accent-gradient`: `linear-gradient(120deg, #ff8a63 0%, #ff6f91 52%, #ffb26a 100%)`
- `--hero-glow`: `radial-gradient(55rem 28rem at 50% 0%, rgba(255, 124, 92, 0.34), rgba(255, 124, 92, 0))`

### Typography

- Font stack: `"Inter", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif`
- Hero title: `clamp(2rem, 5vw, 4rem) / 1.08 / 700`
- Body: `1rem / 1.55 / 400`
- Small/meta: `0.9rem / 1.45 / 500`

### Spacing

- Scale: `0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 3rem, 5rem`
- Page top/bottom breathing room: `5rem`
- Card padding: `1.25rem` mobile, `1.75rem` desktop

### Radius

- Input shell pill: `999px`
- Primary button pill: `999px`
- Major cards: `24px`
- Minor chips/notices: `14px`

### Borders, shadows, glow

- Hairline border: `1px solid var(--border)`
- Focus ring: `0 0 0 3px rgba(255, 145, 120, 0.28)`
- Card shadow: `0 20px 60px rgba(0, 0, 0, 0.45)`
- Accent glow: `0 0 48px rgba(255, 124, 92, 0.25)`

## Snip Mapping

- Page header: hero block with centered bold title + muted subline over warm glow.
- URL form: chat-style centerpiece (large pill input shell + attached primary action).
- Result/error notices: compact rounded status chips below input.
- Links table: roomy rounded card with subtle border, soft row separators, muted headings.
