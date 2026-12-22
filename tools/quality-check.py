"""From repository root. Validate the four status axes and the teacher gates."""
import argparse,csv,hashlib,io,sys,zipfile
from pathlib import Path
from itertools import product

cli=argparse.ArgumentParser()
cli.add_argument('--write',action='store_true')
cli.add_argument('--release')
cli.add_argument('--references',type=Path)
args=cli.parse_args()
root=Path('docs/quality-v02')
def read(name):
 with (root/name).open(encoding='utf-8-sig',newline='') as f:return list(csv.reader(f))
def require(ok,msg):
 if not ok:sys.exit(msg)
art=read('art.csv')[1:]
keys={r[13]:r[0] for r in art}
nums={f'{i:02}' for i in range(1,21)}
require(len(art)==len(keys)==20 and set(keys.values())==nums,'画風台帳の欠落・重複')
require(all(r[2] and r[3] and r[11] for r in art),'選定記録と原本状態を独立記入')
for r in art:
 require(bool(r[6])==(r[11]=='原本照合済'),r[0]+' 原本状態とハッシュ不一致')
 if r[6]:require(len(r[6])==64 and r[4].startswith('reference/'+r[0]+'_'),r[0])
if args.references:
 with zipfile.ZipFile(args.references) as pack:
  require(pack.testzip() is None,'ZIP破損')
  for r in art:
   if r[6]:require(hashlib.sha256(pack.read(r[4])).hexdigest()==r[6],r[4])
  require(pack.read('theme_art_register.csv')==(root/'art.csv').read_bytes(),'統合版台帳不一致')
gates=read('acceptance.csv')[1:]
expected=set(product(nums,{'G%02d'%i for i in range(1,16)}))
require(len(gates)==len(expected) and {(r[0],r[2]) for r in gates}==expected,'受入項目の欠落・重複')
for n,title,g,s,why in gates:
 require(s in ['未検証','合格','不合格','保留','不適用'] and (s=='未検証' or why.strip()),n+g+' 証跡・理由不足')
inventory=root/'inventory.csv'
prior=read('inventory.csv')[1:] if inventory.exists() else []
old={r[2]:r for r in prior}
require(len(old)==len(prior),'素材ID重複')
rows=[]
with Path('docs/assets.tsv').open() as f:
 for t,k,b,h,s,n in list(csv.reader(f,delimiter='\t'))[1:]:
  uid=t+'/'+k
  if uid in old:
   row=old.pop(uid)
   require(row[-1]==h,'変更素材を再評価して末尾SHA256更新 '+k)
  else:
   state={'参考画像・イメージ画像':'参考','未制作':'未制作','暫定素材':'暫定'}.get(s,'正式候補')
   if k.startswith('review/') or '#' in k:state='要照合'
   role='区分確認枠' if k.startswith('review/') else 'コード' if '#' in k else '資料' if state=='参考' else '要照合'
   row=[t,'',uid,role,'','',k,'',''+state,'未確認','未検証','未確認',keys.get(t,''),'未確認','','',n,h]
  require(len(row)==18 and row[0]==t and row[6]==k and row[12]==keys.get(t,''),uid)
  for value,options in zip(row[8:12],['未制作 参考 暫定 正式候補 要照合','未確認 未組込 組込済','未検証 不合格 合格','未確認 未承認 承認済']):
   require(value in options.split(),uid+' '+value)
  require(row[8]!='参考' or row[9]!='組込済',uid+' 参考画像の直接使用')
  if row[10]=='合格' or row[11]=='承認済':require(row[15].strip(),uid+' 証跡不足')
  rows.append(row)
require(not old,'移動・削除の記録を先に整理 '+str(list(old)[:2]))
buf=io.StringIO()
csv.writer(buf,lineterminator='\n').writerows([read('inventory-template.csv')[0]+['SHA256'],*rows])
if args.write:inventory.write_text(buf.getvalue(),encoding='utf-8-sig')
else:require(inventory.read_text(encoding='utf-8-sig')==buf.getvalue(),'inventory.csv を --write で同期')
print('themes',len(keys),'references',sum(bool(r[6]) for r in art),'gates',len(gates),'assets and checkpoints',len(rows))
if args.release:
 t=args.release
 require(t in keys,'テーマ不明')
 pending=[g for n,_,g,s,_ in gates if n==keys[t] and (s!='合格' and (s!='不適用' or g in ['G01','G02','G15']))]
 missing=[r[2] for r in rows if r[0]==t and not (
  (r[8]=='参考' and r[9]=='未組込' and r[15]) or
  (r[3] in ['区分確認枠','コード'] and r[9]=='未組込' and r[15] and r[10]=='合格') or
  (r[8:12]==['正式候補','組込済','合格','承認済'] and r[13] not in ['','未確認'] and r[15]))]
 require(not pending and not missing,f'未完了 {pending} 素材・確認枠 {len(missing)}件')
