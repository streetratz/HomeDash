#!/usr/bin/env bash
# refresh.sh: re-pull each stack's component/docs list from its official source and
# diff it against stacks/<stack>/INDEX.md. Reports added and removed entries; --write
# regenerates INDEX.md (review the diff, then bump the stack's `verified` date in
# SKILL.md).
#
# Usage:
#   ./refresh.sh [fluent-v9|tailwind-radix|astro|mui|all] [--write]
# Set GITHUB_TOKEN to avoid GitHub's unauthenticated rate limit.
set -euo pipefail
cd "$(dirname "$0")"

STACK="${1:-all}"
WRITE=0
for a in "$@"; do [ "$a" = "--write" ] && WRITE=1; done
[ "$STACK" = "--write" ] && STACK=all

python3 - "$STACK" "$WRITE" <<'PY'
import datetime, json, os, re, sys, urllib.request

stack_arg, write = sys.argv[1], sys.argv[2] == "1"

def get(url):
    headers = {"User-Agent": "ui-stacks-refresh"}
    if "api.github.com" in url and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
        return r.read().decode("utf-8")

def gh_dir(repo, path, url_for):
    items = json.loads(get(f"https://api.github.com/repos/{repo}/contents/{path}"))
    out = {}
    for it in items:
        m = re.match(r"(.+)\.mdx?$", it["name"])
        if it["type"] == "file" and m:
            out[m.group(1)] = url_for(m.group(1))
    return out

def llms_section(url, heading, strip=None):
    text, out, on = get(url), {}, False
    for line in text.splitlines():
        if line.startswith("## "):
            on = line[3:].strip().lower() == heading.lower()
            continue
        m = re.match(r"- \[([^\]]+)\]\(([^)]+)\)", line)
        if on and m:
            name = m.group(1)
            if strip:
                name = re.sub(strip, "", name).strip()
            out[name] = m.group(2)
    return out

def fluent():
    d = json.loads(get("https://react.fluentui.dev/index.json"))
    out = {}
    for v in d.get("entries", {}).values():
        m = re.match(r"Components/([^/]+)", v.get("title", ""))
        if m:
            out.setdefault(m.group(1).strip(), "https://react.fluentui.dev/?path=/docs/" + v.get("id", "").split("--")[0] + "--docs")
    return {"Fluent UI v9 components (`@fluentui/react-components`)": out}

def tailwind_radix():
    return {
        "Tailwind CSS docs": gh_dir("tailwindlabs/tailwindcss.com", "src/docs", lambda n: f"https://tailwindcss.com/docs/{n}"),
        "Radix Primitives components": gh_dir("radix-ui/website", "data/primitives/docs/components", lambda n: f"https://www.radix-ui.com/primitives/docs/components/{n}"),
        "shadcn/ui components": llms_section("https://ui.shadcn.com/llms.txt", "Components"),
    }

def astro():
    return {
        "Astro reference": gh_dir("withastro/docs", "src/content/docs/en/reference", lambda n: f"https://docs.astro.build/en/reference/{n}/"),
        "Astro guides": gh_dir("withastro/docs", "src/content/docs/en/guides", lambda n: f"https://docs.astro.build/en/guides/{n}/"),
        "Astro upgrade guides": gh_dir("withastro/docs", "src/content/docs/en/guides/upgrade-to", lambda n: f"https://docs.astro.build/en/guides/upgrade-to/{n}/"),
    }

def mui():
    return {"Material UI components": llms_section("https://mui.com/material-ui/llms.txt", "Components", r"^React |\s*React [Cc]omponents?$|\s*[Cc]omponents?$")}

STACKS = {"fluent-v9": fluent, "tailwind-radix": tailwind_radix, "astro": astro, "mui": mui}
targets = list(STACKS) if stack_arg == "all" else [stack_arg]
if any(t not in STACKS for t in targets):
    sys.exit(f"Unknown stack '{stack_arg}'. Use one of: {', '.join(STACKS)}, all")

def read_index(path):
    have, section = set(), ""
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            if line.startswith("## "):
                section = line[3:].strip()
            m = re.match(r"^\| `([^`]+)` \|", line)
            if m:
                have.add((section, m.group(1)))
    return have

failed = False
for name in targets:
    path = f"stacks/{name}/INDEX.md"
    try:
        sections = STACKS[name]()
    except Exception as e:  # offline, rate-limited or the source moved
        print(f"[{name}] could not fetch the docs index: {e}", file=sys.stderr)
        failed = True
        continue
    empty = [t for t, entries in sections.items() if not entries]
    if empty:
        print(f"[{name}] no entries parsed for: {', '.join(empty)} (did the source format change?)", file=sys.stderr)
        failed = True
        continue
    live = {(t, k) for t, entries in sections.items() for k in entries}
    have = read_index(path)
    added, removed = sorted(live - have), sorted(have - live)
    print(f"[{name}] live {len(live)}, indexed {len(have)}")
    for t, k in added:
        print(f"  + {k}  ({t})")
    for t, k in removed:
        print(f"  - {k}  ({t})")
    if write:
        today = datetime.date.today().isoformat()
        lines = [f"# {name}: docs index", "",
                 "Convenience map to the official docs. A missing entry means the index is stale,",
                 "not that the thing doesn't exist; look it up live. Regenerate with",
                 f"`./refresh.sh {name} --write`.", "", f"_Generated: {today}_", ""]
        for title, entries in sections.items():
            lines += [f"## {title}", "", "| Entry | Docs |", "|---|---|"]
            lines += [f"| `{k}` | {entries[k]} |" for k in sorted(entries)]
            lines.append("")
        with open(path, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        print(f"  wrote {path}")
sys.exit(1 if failed else 0)
PY
