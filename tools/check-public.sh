#!/bin/sh
# Pre-push gate for a public repo: every tracked file must match the allowlist below, and no tracked file may contain
# a term from a private denylist kept OUTSIDE the repo (one term per line, default ~/.config/public-repo-denylist).
set -eu
cd "$(git rev-parse --show-toplevel)"
bad=0
for f in $(git ls-files); do
  case "$f" in
    .gitignore|LICENSE|README.md|README.*.md|tools/check-public.sh|.githooks/pre-push) ;;
    skills/madmax/*.md|skills/madmax/references/*.md) ;;
    assets/*.svg|assets/*.cast|assets/*.png|assets/*.gif) ;;
    showcase/.gitignore|showcase/*.md|showcase/*.mjs|showcase/*.py|showcase/*.sh|showcase/*.json|showcase/*.lua) ;;
    showcase/raw/*.jsonl|showcase/raw/*.json|showcase/raw/*.txt|showcase/traces/*.json|showcase/receipts/*.json) ;;
    *) echo "not in allowlist: $f"; bad=1 ;;
  esac
done
deny="${PUBLIC_DENYLIST:-$HOME/.config/public-repo-denylist}"
if [ -f "$deny" ]; then
  if git ls-files -z | xargs -0 grep -n -i -F -f "$deny" >/dev/null 2>&1; then
    echo "denylisted term found in tracked files (run: git ls-files -z | xargs -0 grep -n -i -F -f $deny)"; bad=1
  fi
else
  echo "warning: no denylist at $deny"
fi
[ "$bad" -eq 0 ] && echo "public check: ok"
exit "$bad"
