# Taste

A compact, opinionated checklist for giving interfaces *taste*. It does not generate
code — it gives you (and the agent) the vocabulary and the eye to direct better design
decisions and to catch the tells of generic, machine-made UI.

## How to use this reference

1. **Before building:** read "The anti-slop tells" so you don't generate the defaults.
2. **While building:** apply the checklist section relevant to what you're doing.
3. **Before shipping:** run the full "Ship review" pass.
4. **Go deeper** when you need to:
   - Measured audit / restructure → `../SKILL.md` "Workflow (Audit / Restructure / Theme)" and `checklist.md`.
   - Usability laws with measurable checks → `ux-laws.md`.
   - Motion, transitions, micro-interactions → `motion.md`.

This file is the *taste filter*; those are the *deep toolkits*.

## Core principle: taste is restraint + intention

Generic design is what you get from defaults. Taste is what you get from *choosing*.
Every element should be there on purpose, and look like it was. When unsure, remove,
align, or quiet down — almost never add, center-everything, or brighten.

## The anti-slop tells (what screams "AI made this")

Avoid these unless you have a deliberate reason:

- **Purple/indigo gradient hero** on a dark background. The default "AI startup" look.
- **Everything centered**, every section the same full-width stack. No rhythm, no anchor.
- **Three identical feature cards** with a generic icon, a bold title, two lines of lorem.
- **Emoji as iconography** (🚀 ✨ 🔥) standing in for real visual design.
- **One weight of everything** — same size gaps, same font weight, no clear hierarchy.
- **Pure black (#000) on pure white (#fff)** with harsh, full-opacity borders.
- **Glassmorphism + neon glow** sprinkled everywhere to fake "premium."
- **Buttons with no pressed/hover feel**, instant state changes, zero motion intent.
- **Default system spacing** (random 16/24px everywhere) with no consistent scale.

If your output has three or more of these, it is slop. Redesign with intention.

## Checklist

### Hierarchy
- One clear focal point per screen. The eye should know where to land first.
- Establish 3–4 distinct levels (display / heading / body / caption) and stick to them.
- Create hierarchy with **size, weight, and spacing** before reaching for color.
- De-emphasize secondary actions (ghost/quiet), not just emphasize primary ones.

### Type
- Two families max (often one). Pick intentional fonts, not the framework default.
- Use a modular type scale (e.g. 1.2–1.333 ratio), not arbitrary px values.
- Body 15–18px, generous line-height (1.5–1.7), measure ~60–75 chars per line.
- Tighten tracking on large display text; never letter-space lowercase body.

### Spacing & layout
- Commit to a spacing scale (4 / 8 base). Every gap is a value on the scale.
- White space is a feature — let things breathe; crowding reads as cheap.
- Break the single centered column: use asymmetry, an anchor image, or an offset grid.
- Align to a grid. Optical alignment beats mathematical when they disagree.

### Color
- Start neutral. Earn color. A restrained palette + one confident accent beats a rainbow.
- Prefer near-blacks (#0a0a0a) and off-whites (#fafafa); avoid pure #000/#fff.
- Borders and dividers: low-opacity (semi-transparent shadow/line), not solid 1px black.
- Check contrast (WCAG AA) — but don't let "accessible" become "muddy."

### Components & states
- Buttons feel physical: hover, active/pressed, focus-visible, disabled — all designed.
- Design the empty, loading, and error states. They are not afterthoughts.
- Consistent corner radii and elevation language across the whole UI.
- Real content, real lengths. Test with long names, long numbers, missing data.

### Motion (see `motion.md` for depth)
- Enter and exit both use `ease-out`; exits run faster than enters. Avoid `ease-in` on UI (see `motion.md` §3).
- Animate `transform`/`opacity` only; keep durations short (150–250ms for UI).
- Never animate from `scale(0)`; respect `prefers-reduced-motion`.

## Ship review (run before calling it done)

Ask, honestly:
1. **Focal point** — is it obvious where to look first?
2. **Hierarchy** — squint: do importance levels still read?
3. **Alignment** — does everything sit on the grid; any 1px drift?
4. **Spacing** — consistent scale; enough air?
5. **Restraint** — can anything be removed, quieted, or merged?
6. **Slop tells** — zero from the list above?
7. **States** — hover/focus/empty/loading/error all handled?
8. **The gut check** — does it look *chosen*, or *defaulted*?

If any answer is weak, fix it before shipping. Taste is the sum of these small calls.
