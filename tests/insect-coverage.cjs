// Inventory of the independent trial only. Never infer a classroom ID or approval.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('insect-view.js','utf8');
const pick=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const [lab,d,stages,flowers,nests,water]=vm.runInNewContext(
 ['insect-candidates','insect-trial'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+
 '\n'+pick('const stage=','const fantasy=')+pick('const illustrations=','const keyFor=')+
 pick('const waterData=','for(const id of Object.keys(waterData)')+pick('const flowerData=','flowerData.forEach')+pick('const nestKinds=','// Reuse adult')+
 ';[InsectTrial,InsectCandidates,illustrations,flowerData,nestKinds,waterData]');
const s=lab.fresh(1);
for(let n=0;n<2000;n++)lab.act(s,[0,-1,1]);
assert.equal(s.size,50);
const motion={10:'樹液へ登る',11:'樹液へ登る',22:'水中移動・巡回',30:'跳躍'};
const labels={glide:'花に近づく',dip:'短い訪花',sail:'ゆっくり訪花',walk:'葉を歩く',visit:'訪花',hover:'空中停止'};
const rows=[['試験仮番号','区域','候補名','仕様注記','変態','段階画像の参照キー','成虫画像','未実装の段階画像','動き（共通演出含む）','動作の残件','環境課題','素材判定']];
d.species.forEach(([name,,flag],i)=>{
 const f=lab.field(s,i);
 assert.ok(f.placed&&f.challenge&&f.context,name);
 const a=stages[i]||[],adult=a[4]||a[3]||water[i]?.[0]||flowers[i]?.[0]||(nests[i]&&nests[i][1]+'-worker');
 const missing=['卵','幼虫','蛹','成虫'].filter((k,j)=>!(j===2&&f.steps.length===3)&&!(j===3?adult:a[j]));
 const moves=[motion[i]||water[i]?.[2],flowers[i]&&labels[flowers[i][2]],nests[i]&&'採餌・搬入・巣内作業'].filter(Boolean);
 for(const key of [...a,adult].filter(Boolean))assert.ok(fs.existsSync('assets/insects/'+(key.startsWith('ladybug')?'':'trail/')+key+'.webp'),key);
 rows.push(['INS'+String(i+1).padStart(2,'0'),lab.areas[f.zone],name,flag,f.kind,a.filter(Boolean).join(' / '),adult||'未実装',missing.join('・')||'なし',moves.join('・')||'未実装',!moves.length?'専用素材と動作':flowers[i]&&!nests[i]&&![8,9].includes(i)?'訪花共通・種別調整':'種別精度確認',f.challenge,adult?'暫定・未承認':'独立試験未使用']);
});
const csv=rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
const path='docs/insect-review/coverage-08164.csv';
if(process.argv.includes('--write'))fs.writeFileSync(path,csv);
else assert.equal(fs.readFileSync(path,'utf8'),csv);
