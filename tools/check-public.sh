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
# The skill's frontmatter must stay strict YAML: an unquoted value containing ": " or " #" breaks strict parsers,
# such as the skills CLI's, which then installs nothing.
for f in skills/*/SKILL.md; do
  if awk 'NR==1{if($0!="---")exit; f=1; next} f&&$0=="---"{exit} f&&match($0,/^[A-Za-z_-]+: /){v=substr($0,RLENGTH+1); if(v !~ /^["\x27]/ && (index(v,": ")||index(v," #"))){print FILENAME": "NR; found=1}} END{exit !found}' "$f"; then
    echo "frontmatter not strict YAML (quote the value or reword it): $f"; bad=1
  fi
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
