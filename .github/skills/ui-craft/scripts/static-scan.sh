#!/usr/bin/env bash
# Static UI consistency scan. Read-only. Usage: static-scan.sh <src-dir> [token-file-glob]
# Works for CSS/SCSS, CSS-in-JS (makeStyles/styled/sx), Tailwind classNames, Astro/Vue/Svelte.
set -u
SRC="${1:?usage: static-scan.sh <src-dir> [token-file-glob]}"
TOKENS="${2:-}"
if command -v rg >/dev/null 2>&1; then
  S() { rg --no-heading --no-filename -o -N --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/*.test.*' --glob '!**/*.spec.*' "$@" "$SRC" 2>/dev/null; }
  C() { rg -c --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/*.test.*' "$@" "$SRC" 2>/dev/null | awk -F: '{s+=$NF} END {print s+0}'; }
else
  INC=(--include='*.css' --include='*.scss' --include='*.ts' --include='*.tsx' --include='*.js' --include='*.jsx' --include='*.astro' --include='*.vue' --include='*.svelte' --include='*.html')
  S() { grep -rhoE "${INC[@]}" --exclude-dir=node_modules --exclude-dir=dist "$1" "$SRC" 2>/dev/null; }
  C() { grep -rhoE "${INC[@]}" --exclude-dir=node_modules --exclude-dir=dist "$1" "$SRC" 2>/dev/null | wc -l | tr -d ' '; }
fi
top() { sort | uniq -c | sort -rn | head -"${1:-15}"; }
echo "# Static UI scan: $SRC"
echo; echo "## Breakpoints (media queries)"; S '@media[^{]*' | sed 's/ *$//' | top 20
echo; echo "## Tailwind responsive prefixes"; S '\b(sm|md|lg|xl|2xl):' | top 6
echo; echo "## Container queries"; C '@container'
echo; echo "## Font sizes"; S 'font-size:[[:space:]]*[^;]+|fontSize:[[:space:]]*[^,}]+|text-\[[^]]+\]' | top 20
echo; echo "## Font weights"; S 'font-weight:[[:space:]]*[^;]+|fontWeight[A-Za-z]*:[[:space:]]*[^,}]+|font-(thin|light|normal|medium|semibold|bold|extrabold|black)\b' | top 10
echo; echo "## Radii"; S 'border-radius:[[:space:]]*[^;]+|borderRadius:[[:space:]]*[^,}]+|rounded(-[a-z0-9\[\]\.]+)?' | top 15
echo; echo "## z-index values"; S 'z-index:[[:space:]]*[^;]+|zIndex:[[:space:]]*[^,}]+|\bz-\[?[0-9]+\]?' | top 15
RAW='#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\('
NOTOK=()
if [ -n "$TOKENS" ] && command -v rg >/dev/null 2>&1; then NOTOK=(--glob "!$TOKENS"); fi
echo; echo "## Raw colours (hex/rgb/hsl/oklch literals)"; echo "total: $(C ${NOTOK[@]+"${NOTOK[@]}"} "$RAW")"
if [ -n "$TOKENS" ]; then
  if [ ${#NOTOK[@]} -gt 0 ]; then echo "(excluding token files matching $TOKENS)"; else echo "(token files matching $TOKENS are included: exclusion needs ripgrep)"; fi
fi
echo; echo "## Top files with raw colours"
if command -v rg >/dev/null 2>&1; then rg -c --glob '!**/node_modules/**' --glob '!**/dist/**' ${NOTOK[@]+"${NOTOK[@]}"} "$RAW" "$SRC" | sort -t: -k2 -rn | head -10; fi
echo; echo "## Token definitions vs uses"
echo "custom properties defined: $(C '^[[:space:]]*--[a-zA-Z0-9-]+:')"
echo "var(--…) uses: $(C 'var\(--')"
echo "Fluent tokens.* uses: $(C 'tokens\.[a-zA-Z0-9]+')"
echo "theme.palette/spacing uses (MUI): $(C 'theme\.(palette|spacing|typography)')"
echo; echo "## Focus handling"
echo "outline: none/0: $(C 'outline:[[:space:]]*(none|0)\b|outline-none')"
echo "focus-visible rules: $(C 'focus-visible')"
echo; echo "## Effects: backdrop-filter $(C 'backdrop-filter|backdrop-blur')  hover scale $(C 'scale\(1\.0[1-9]|hover:scale')"
echo; echo "## !important: $(C '!important')"
echo; echo "## Tables and list patterns"
echo "<table: $(C '<table\b')  role=grid: $(C 'role=.grid')  DataGrid: $(C '<DataGrid\b')  Table (component): $(C '<Table\b')"
echo "pagination components/labels: $(C 'Pagination|Pager|\bPrevious\b|\bNext page\b')"
echo; echo "## Overlays"; S '\b(Dialog|AlertDialog|Drawer|OverlayDrawer|InlineDrawer|Sheet|Popover|DropdownMenu|Menu|Tooltip|Toast)\b' | top 12
echo; echo "## Motion"
echo "transitions/animations: $(C 'transition|animation|@keyframes|animate-')  reduced-motion guards: $(C 'prefers-reduced-motion|motion-reduce|motion-safe')"
echo; echo "## Live regions / focus management"
echo "aria-live: $(C 'aria-live|role=.status|role=.alert')  .focus( calls: $(C '\.focus\(')"
echo; echo "## Fonts"
S '@font-face|font-family:[[:space:]]*[^;]+|fontFamily[A-Za-z]*:[[:space:]]*[^,}]+' | top 10
echo "external font hosts: $(C 'fonts\.googleapis|fonts\.gstatic|use\.typekit')"
echo; echo "## UX-law signals (see references/ux-laws.md)"
echo "inputs/selects/textareas: $(C '<(input|select|textarea)\b|<(Input|Select|Textarea|TextField|Combobox|Field)\b')  autocomplete attrs: $(C 'autocomplete=|autoComplete=')"
echo "aria-invalid: $(C 'aria-invalid')  aria-describedby/errormessage: $(C 'aria-describedby|aria-errormessage')"
echo "generic error strings: $(C '["'"'"'`>](Invalid( input| value)?|Something went wrong|An error (has )?occurred|Error)[.!]?["'"'"'`<]')"
echo "aria-current: $(C 'aria-current')  aria-selected: $(C 'aria-selected')  aria-pressed: $(C 'aria-pressed')"
echo "dialog backdrops/scrims: $(C '::backdrop|[Bb]ackdrop|[Ss]crim|[Oo]verlay')"
echo "scroll restoration: $(C 'scrollRestoration|ScrollRestoration|scroll-restoration|preserveScroll|getSavedScrollPosition')"
echo "prose width limits (ch/max-w-prose): $(C 'max-width:[[:space:]]*[0-9]+ch|max-w-prose|maxWidth:[[:space:]]*["'"'"'`][0-9]+ch')"
echo "disabled controls: $(C '\bdisabled(=|\b)')  aria-disabled: $(C 'aria-disabled')"
