// src/index.html 을 비밀번호로 암호화해 index.html(잠금 페이지)로 만듭니다.
// 사용: node build.mjs "비밀번호"   또는  PASSWORD=... node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const password = process.argv[2] || process.env.PASSWORD;
if (!password) { console.error('비밀번호를 주세요: node build.mjs "비밀번호"'); process.exit(1); }
let html = readFileSync(new URL('./src/index.html', import.meta.url), 'utf8');
// 공유 저장소 토큰 주입: 환경변수 GH_DATA_TOKEN 또는 .env 의 GH_DATA_TOKEN=...
let token = process.env.GH_DATA_TOKEN || '';
try { const env = readFileSync(new URL('./.env', import.meta.url), 'utf8'); const m = env.match(/^GH_DATA_TOKEN=(.+)$/m); if (!token && m) token = m[1].trim(); } catch {}
if (token) { html = html.replace("token: '__GH_TOKEN__'", `token: ${JSON.stringify(token)}`); console.log('공유 저장소 토큰 주입됨'); }
else console.log('경고: GH_DATA_TOKEN 없음 → 공유 저장 비활성(브라우저 로컬 저장만 됨)');
const title = (html.match(/<title>(.*?)<\/title>/) || [,'피드백 플레이어'])[1];

const enc = new TextEncoder();
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const ITER = 300000;
const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations: ITER, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, enc.encode(html)));
const b64 = u8 => Buffer.from(u8).toString('base64');

const page = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css">
<link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#f2f7fb;--panel:#fff;--line:#d2e1ec;--text:#121d2b;--muted:#5a6c7d;--accent:#8ecdf2;--accent-ink:#0e1a29;--stripe:#16243a;--bad:#c8432e;color-scheme:light}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--text);font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;display:grid;place-items:center;padding:16px}
form{background:var(--panel);border:1px solid var(--line);border-top:8px solid var(--accent);border-image:none;background-image:repeating-linear-gradient(90deg,var(--accent) 0 12px,var(--stripe) 12px 14px);background-size:100% 8px;background-repeat:no-repeat;background-position:top;background-color:var(--panel);border-top-width:0;padding:36px 26px 28px;width:min(380px,100%);display:flex;flex-direction:column;gap:12px;box-shadow:0 2px 10px rgba(0,0,0,.05)}
h1{font-family:"Saira Condensed",sans-serif;font-weight:800;text-transform:uppercase;font-size:32px;margin:0;line-height:1;color:var(--stripe)}
p{margin:0;color:var(--muted);font-size:14px}
input{font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)}
input:focus-visible,button:focus-visible{outline:2px solid var(--stripe);outline-offset:2px}
button{font:inherit;font-weight:600;padding:10px;border:none;border-radius:8px;background:var(--accent);color:var(--accent-ink);cursor:pointer}
button:disabled{opacity:.6;cursor:wait}
label.rem{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted)}
.err{color:var(--bad);font-size:13px;min-height:1.2em}
</style>
</head>
<body>
<form id="f">
  <h1>${title}</h1>
  <p>비밀번호를 입력하면 영상과 피드백이 열립니다.</p>
  <input id="pw" type="password" placeholder="비밀번호" autocomplete="current-password" autofocus>
  <label class="rem"><input type="checkbox" id="rem"> 이 기기에서 기억하기</label>
  <div class="err" id="err"></div>
  <button id="go">열기</button>
</form>
<script>
const DATA = { salt: "${b64(salt)}", iv: "${b64(iv)}", ct: "${b64(ct)}", iter: ${ITER} };
const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function unlock(pw){
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name:'PBKDF2', salt:u8(DATA.salt), iterations:DATA.iter, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name:'AES-GCM', iv:u8(DATA.iv) }, key, u8(DATA.ct));
  return new TextDecoder().decode(pt);
}
async function tryOpen(pw, remember){
  const btn = document.getElementById('go'); btn.disabled = true; document.getElementById('err').textContent = '';
  try {
    const html = await unlock(pw);
    try { (remember ? localStorage : sessionStorage).setItem('ytfb.pw', pw); } catch(e){}
    document.open(); document.write(html); document.close();
  } catch(e){
    document.getElementById('err').textContent = '비밀번호가 맞지 않습니다.'; btn.disabled = false;
    try { localStorage.removeItem('ytfb.pw'); sessionStorage.removeItem('ytfb.pw'); } catch(_){}
  }
}
document.getElementById('f').addEventListener('submit', e => { e.preventDefault(); tryOpen(document.getElementById('pw').value, document.getElementById('rem').checked); });
try { const saved = localStorage.getItem('ytfb.pw') || sessionStorage.getItem('ytfb.pw'); if (saved) tryOpen(saved, !!localStorage.getItem('ytfb.pw')); } catch(e){}
</script>
</body>
</html>
`;
writeFileSync(new URL('./index.html', import.meta.url), page);
console.log(`index.html 생성 (${(page.length/1024).toFixed(0)} KB), 제목: ${title}`);
