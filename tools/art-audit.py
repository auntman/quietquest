"""Run from repo root. --write refreshes inventory, --release THEME checks approval."""
import argparse,hashlib,re,sys
from pathlib import Path
from collections import Counter
parser=argparse.ArgumentParser()
parser.add_argument('--write',action='store_true')
parser.add_argument('--release')
args=parser.parse_args()
ids='forest safari aquarium insects ice town farm flowers park kingdom island monster mythical dungeon mine dino space deep robot box'.split()
themes=dict(re.findall(r"^ (\w+):\['([^']+)'",Path('themes.js').read_text(),re.M))
states='未制作 参考画像・イメージ画像 暫定素材 実装素材 品質確認済み 正式採用済み'.split()
register=Path('docs/assets.tsv')
header='テーマ\t素材または箇所\tバイト\tSHA256\t状態\t確認事項・根拠'
old={}
if register.exists():
 for line in register.read_text().splitlines()[1:]:
  t,k,b,h,s,n=line.split('\t')
  if s not in states or k in old or (s in states[4:] and not n.startswith('証跡=')):sys.exit('台帳不正 '+k)
  old[k]=(h,s,n)
rows=[]
def add(t,k,data,s,n):
 digest=hashlib.sha256(data).hexdigest()
 if k in old and old[k][0]==digest:_,s,n=old[k]
 rows.append([t,k,str(len(data)),digest,s,n])
code='\n'.join(p.read_text() for ext in ['*.js','*.html','*.css'] for p in sorted(Path('.').glob(ext)))
for p in sorted(Path('.').rglob('*')):
 if p.suffix.lower() not in {'.webp','.jpg','.jpeg','.png','.svg','.gif','.avif'} or not p.is_file() or p.parts[0] in ('.git','node_modules'):continue
 t=p.parts[1].split('-')[0] if len(p.parts)>1 else '共通'
 if t=='gallery':t=p.stem
 if t not in ids:t='共通'
 ref=p.parts[0]=='docs'
 state=states[1] if ref else states[2]
 note='資料用' if ref else '動的参照・用途未照合'
 if not ref and (str(p) in code or p.name in code):
  state=states[3];note='コード参照候補・品質未確認'
 if not ref and t in ['ice','town','farm','park']:
  state=states[2];note='新基準絵と旧画風の個別照合待ち'
 if t=='aquarium' and ('young' in p.stem or 'eggs' in p.stem or p.stem in ['medaka-fry','aburahaya','neon','cardinal','tropical']):
  state=states[2];note='実装中・発育段階の形態再確認'
 add(t,str(p),p.read_bytes(),state,note)
for t in ids:
 line=next(l for l in Path('themes.js').read_text().splitlines() if l.startswith(' '+t+':'))
 add(t,'themes.js#'+t,line.encode(),states[2],'絵文字フォールバックの露出確認')
 for role in ['背景','本体','成長・改良','可動部','環境・前景']:
  add(t,'review/'+t+'/'+role,b'',states[2] if any(r[0]==t and r[1].startswith('assets/') for r in rows) else states[0],'区分全体の確認枠。個別内訳・不要判定は第0工程')
for key,note in [('bank','底泥の図形'),('meal','給餌の粒の図形'),('bubbles','泡の図形')]:
 add('aquarium','aquarium-fresh.html#'+key,Path('aquarium-fresh.html').read_bytes(),states[2],note)
out=header+'\n'+''.join('\t'.join(r)+'\n' for r in rows)
if args.write:
 missing=set(old)-{r[1] for r in rows}
 if missing:sys.exit('削除・移動の根拠を記録し旧行を整理してください '+str(missing))
 register.write_text(out)
elif register.read_text()!=out:sys.exit('未登録または変更あり。第0工程を再確認し --write')
print(Counter(r[4] for r in rows),sum(int(r[2]) for r in rows))
if args.release:
 if args.release not in ids:sys.exit('unknown theme')
 pending=[r for r in rows if r[0]==args.release and r[4] not in [states[1],states[5]]]
 if pending:sys.exit('正式採用の証跡待ち '+str(len(pending))+'件')
 print('素材のみ通過。完成判定は別途必要')
