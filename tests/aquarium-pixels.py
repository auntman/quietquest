"""Decode trial art over two contrasting canvas backgrounds, without changing files."""
import csv,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with (root/'docs/quality-v02/inventory.csv').open(encoding='utf-8-sig') as f:
    rows=[r for r in csv.reader(f) if r[0]=='aquarium' and r[8]=='暫定' and r[6].startswith('assets/aquarium/')]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--allow-file-access-from-files'])
    page=browser.new_page()
    page.goto((root/'assets/aquarium').as_uri()+'/')
    edges=[]; audit=[]
    for r in rows:
        result=page.evaluate("""async src=>{
          const img=new Image();img.src=src;await img.decode();
          const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
          const w=c.width=img.width,h=c.height=img.height;
          g.drawImage(img,0,0);
          const data=g.getImageData(0,0,w,h).data;
          let visible=0,clear=0,edge=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const a=data[(y*w+x)*4+3];
            if(a===0)clear++;
            if(a>100){
              visible++;
              if(x===0||x===w-1||y===0||y===h-1)edge++;
            }
          }
          for(const color of ['#092a43','#f7f2dc']){
            g.fillStyle=color;g.fillRect(0,0,w,h);g.drawImage(img,0,0);
          }
          return {visible,clear,edge};
        }""",(root/r[6]).as_uri())
        assert result['visible'],r[6]
        contact=result['clear'] and result['edge']>4
        audit.append([r[1],r[6],result['visible'],result['clear'],result['edge'],'端を要確認' if contact else '形態・画風未判定',r[-1]])
        if r[6].endswith('/reef-rock.webp'):
            assert page.evaluate('''async src=>{const im=new Image();im.src=src;await im.decode();
              const c=document.createElement('canvas');c.width=607;c.height=410;
              const g=c.getContext('2d');g.drawImage(im,0,0);
              return im.width===607&&im.height===410&&g.getImageData(575,0,32,410).data.every((v,i)=>i%4!==3||v===0)}''',(root/r[6]).as_uri())
        if contact:
            edges.append((Path(r[6]).name,result['edge']))
    print(len(rows),'decoded; inspect frame contacts:',edges)
    if os.getenv('AUDIT_CSV'):
        with open(os.environ['AUDIT_CSV'],'w',encoding='utf-8-sig') as out:
            writer=csv.writer(out,lineterminator='\n')
            writer.writerow(['対象','ファイル','α>100の画素','透明画素','端のα>100画素','確認区分','SHA256'])
            writer.writerows(audit)
    browser.close()
