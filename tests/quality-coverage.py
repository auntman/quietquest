"""Regenerate the initial cross-theme registry and the detailed 04 acceptance ledger."""
from pathlib import Path
import csv,json,subprocess
root=Path(__file__).resolve().parents[1]
out=root/'docs/quality-v02'
def read(file):
 with open(file,encoding='utf-8-sig') as f:return list(csv.reader(f))[1:]
def write(name,rows):
 with (out/name).open('w',encoding='utf-8-sig',newline='') as f: csv.writer(f,lineterminator='\n').writerows(rows)
def load(code):
 return json.loads(subprocess.check_output(['node','-e',code],cwd=root))
keys='forest safari aquarium insects ice town farm flowers park kingdom island monster mythical dungeon mine dino space deep robot box'.split()
themes=load("""const vm=require('node:vm'),fs=require('node:fs');
console.log(JSON.stringify(vm.runInNewContext(fs.readFileSync('themes.js','utf8')+';Object.fromEntries(Object.keys(T).map(k=>[k,items(k)]))')))""")
assert set(keys)==set(themes)-{'class'}
categories='本体 幼体 成長差分 改良差分 固有動作 相互作用 背景 環境'.split()
legacy=[['テーマNo','基本ID','基本表示名','登録アイコン','画風移行','描画状態','授業受入']+[k+' 必要/独立/授業' for k in categories]]
for j,k in enumerate(keys,1):
 for x in themes[k]:
  legacy.append([f'{j:02}',x['id'],x['name'],x['emoji'],'旧画風点検・移行対象' if j in (5,6,7,9) else '台帳参照','アイコン登録・代用有無は描画先要確認','未判定']+['未査定']*8)
write('base-targets.csv',legacy)
data=load(r"""const vm=require('node:vm'),fs=require('node:fs');
console.log(JSON.stringify(vm.runInNewContext(['insect-candidates','insect-trial','insect-class-art'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+
 ';(()=>{let s=InsectTrial.fresh(1);for(let i=0;i<2000;i++)InsectTrial.act(s,[0,-1,1]);return [InsectTrial.scenery,InsectClassArt,InsectCandidates.materials,InsectCandidates.species.map((_,i)=>InsectTrial.field(s,i).material)]})()')))""")
scenery,art,materials,linked=data
coverage=read(root/'docs/insect-review/coverage-08177.csv')
science=read(out/'insect-life.csv')
assert len(art)==len(coverage)==len(science)==50
rows=[['仮番号','候補名','生活史']+[k+' 必要/独立/授業' for k in categories]+['観察課題','環境キー','動作内容','補完対象','素材区分','照合URL','授業受入']]
hosts={1:'host-citrus',2:'host-carrot',3:'host-trefoil',4:'host-sorrel',5:'host-violet'}
for key in [*hosts.values(),'host-cabbage']:assert (root/'assets/insects/trail'/(key+'.webp')).exists()
env={**hosts,**{int(k):v for k,v in scenery.items()}}
for n in env.values():assert (root/'assets/insects/trail'/(n+'.webp')).exists()
for i,(a,r,c) in enumerate(zip(art,coverage,science)):
 assert r[0]==c[0] and r[2]==c[1] and r[4].startswith(c[2]) and r[10]
 for f in filter(None,a):assert (root/'assets/insects'/(f+'.webp')).exists()
 def same(x):return f'1/{int(bool(x))}/{int(bool(x))}'
 m=linked[i]
 count=2 if c[2]=='完全' else 1
 stages=sum(bool(a[j]) for j in (0,3))
 assert stages<=count
 motion=int(r[8]!='未実装')
 interaction=int(i<6 or i in (6,7,8,10,11,38,48))
 rows.append([r[0],r[2],c[2],same(a[4]),same(a[1]),f'{count}/{stages}/{stages}','0/0/0',f'1/{motion}/{motion}',f'1/{interaction}/{int(i<=8 or i in (38,48))}','1/1/1',f'1/{int(m in env)}/{int((i<6 and m in hosts) or (m in env and m not in hosts))}',r[10],materials[m][0],r[8],r[7],('暫定' if a[4] else '本体未実装・文字表示')+('・共通環境代用' if m in env and m not in hosts else ''),c[-1],'部分統合・実機未検証'])
write('insect-targets.csv',rows)
write('insect-environment.csv',[['仮番号','名称','必要/独立/授業','表示区分']]+[[f'IE{i+1:02}',v[0],f'1/{int(i in env)}/{int(i in env)}',env.get(i,'区域独立描画なし')] for i,v in enumerate(materials)])
print(len(legacy)-1,len(materials),[tuple(map(sum,zip(*(map(int,r[i].split('/')) for r in rows[1:])))) for i in range(3,11)])
