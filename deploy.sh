#!/bin/bash
# 사용: ./deploy.sh "비밀번호" [레포이름]
# src/index.html 을 암호화해 index.html 로 만든 뒤 GitHub Pages 에 올립니다.
set -e
cd "$(dirname "$0")"
PW=${1:-${PASSWORD:-}}; REPO=${2:-wegohigh-2026-fall}
[ -n "$PW" ] || { echo '비밀번호를 첫 번째 인자로 주세요: ./deploy.sh "비밀번호"'; exit 1; }
node build.mjs "$PW"
git add -A
git -c user.name=jumpingcat -c user.email=jumpingcat@users.noreply.github.com commit -qm "update $(date +%F)" || true
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/macandcheeseyummy/$REPO.git"
git push -u origin main
# Pages 가 꺼져 있으면 켬 (이미 켜져 있으면 409 가 나므로 무시)
gh api "repos/macandcheeseyummy/$REPO/pages" >/dev/null 2>&1 \
  || gh api -X POST "repos/macandcheeseyummy/$REPO/pages" -f 'source[branch]=main' -f 'source[path]=/' >/dev/null
echo "주소: https://macandcheeseyummy.github.io/$REPO/"
