"""코치가 보낸 원문 텍스트를 정리해 src/index.html 의 BUILTIN_SESSIONS 에 경기로 추가.
사용: python3 add_session.py <id> <이름> <유튜브URL> <원문.txt>
원문 형식: 'MM:SS | 제목' + '- ' 목록, '팀 핵심 개선 사항' 표(항목 - 개선 방향), '종합 피드백' 문단."""
import re, sys
sid, name, url, path = sys.argv[1:5]
out, mode = [], 'items'
for line in open(path, encoding='utf-8').read().splitlines():
    t = line.strip()
    if mode == 'items':
        if t == '시간대별 피드백': continue
        if re.fullmatch(r'(팀\s*)?핵심\s*개선\s*사항', t):
            out += ['---', '', '## 팀 핵심 개선 사항']; mode = 'table'; continue
        if re.fullmatch(r'종합\s*피드백', t):
            out += ['---', '', '#### 종합 피드백']; mode = 'closing'; continue
        out.append(line.rstrip())
    elif mode == 'table':
        if not t or re.fullmatch(r'항목\s+개선\s*방향', t): continue
        if re.fullmatch(r'종합\s*피드백', t):
            out += ['', '#### 종합 피드백']; mode = 'closing'; continue
        m = re.match(r'(.+?)(?:\s+-\s+|\s{2,}|\t+)(.+)', t)
        out += ['', '### ' + (m.group(1).strip() if m else t), m.group(2).strip() if m else '']
    else:
        if t: out.append(t)
text = '\n'.join(out).strip().replace('`', "'").replace('${', '$ {')
p = 'src/index.html'; s = open(p, encoding='utf-8').read()
if f"id: '{sid}'" in s: sys.exit(f'{sid} 이미 있음')
anchor = "\n];\nconst DEFAULT_SESSION = BUILTIN_SESSIONS[0];"
assert s.count(anchor) == 1
s = s.replace(anchor, f"\n{{\n  id: '{sid}',\n  name: '{name}',\n  url: '{url}',\n  text: `{text}`\n}},{anchor}")
open(p, 'w', encoding='utf-8').write(s)
print('추가:', sid, name)
