#!/usr/bin/env bash
# Publica o Farejo: GitHub, Vercel, base de dados e chaves. Pode correr-se outra vez: só faz o que faltar.
# Uso: bash scripts/publicar.sh joaoviola/SpyAds
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="${1:-}"; PROJ="${2:-farejo}"
falta() { command -v "$1" >/dev/null 2>&1 || { echo "Falta instalar: $2"; exit 1; }; }
falta git "git"; falta node "Node.js 22 ou mais recente"; falta npx "Node.js"
[[ "$REPO" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] || { echo "Diga o repositório, por exemplo: bash scripts/publicar.sh joaoviola/SpyAds"; exit 1; }
V="npx --yes vercel@latest"
echo "1/6 A confirmar que tudo passa"; [ -d node_modules ] || npm ci; npm run teste >/dev/null; npm run build >/dev/null
echo "2/6 GitHub"
[ -d .git ] || git init -q -b main
git add -A
if git diff --cached --name-only | grep -E '(^|/)\.env($|\.)|chaves-farejo|^\.dados/' | grep -v '\.env\.example$'; then echo "Parei: há chaves prestes a ir para o GitHub."; exit 1; fi
git diff --cached --quiet || git commit -qm "Farejo"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then gh repo view "$REPO" >/dev/null 2>&1 || gh repo create "$REPO" --private; fi
git push -u origin main
echo "3/6 Vercel"; $V whoami >/dev/null 2>&1 || $V login; $V link --yes --project "$PROJ"
echo "4/6 Base de dados Neon (se perguntar, escolha o plano grátis)"
$V env ls production 2>/dev/null | grep -qE 'DATABASE_URL|POSTGRES_URL' || $V integration add neon
echo "5/6 Chaves"
nova() { if ! $V env ls production 2>/dev/null | grep -q "$1"; then local k; k=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"); printf '%s' "$k" | $V env add "$1" production; umask 077; echo "$1=$k" >> chaves-farejo.txt; fi; }
nova CHAVE_MESTRA; nova CRON_SECRET
echo "6/6 Publicar"; $V git connect --yes || echo "Ligue o repositório à mão: Vercel, projeto, Settings, Git."
$V deploy --prod --yes
echo; echo "Pronto. Abra o endereço acima. A CHAVE_MESTRA para a primeira entrada está em chaves-farejo.txt: guarde-a e apague o ficheiro."
