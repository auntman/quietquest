'use strict';
// Vector diorama: same coordinate space for roads, actors, plots and export.
let townBackdropSerial=0;
function townBackdrop(total,day='day'){
 const skyId='town-sky-'+(++townBackdropSerial);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 800 350');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','scenery');svg.setAttribute('aria-hidden','true');
 const p={day:['#c3e1e9','#f2e7c3','#9bbba6','#70988a','#a9c4a3','#91a983','#7d8e91','#e7dfc8','#6a997a'],dawn:['#9eb8cf','#f2c9a1','#a4b7b0','#788e8b','#bdc3a2','#9da681','#899196','#efdcba','#7c9a7f'],dusk:['#9298bf','#f0bb98','#a0a2a6','#6d8585','#b2b49a','#929e81','#777f89','#f0d8b5','#6f8b79'],night:['#223c58','#415a72','#405e70','#304e5a','#536f6a','#415d59','#415363','#aaa995','#3a635c']}[day]||['#c3e1e9','#f2e7c3','#9bbba6','#70988a','#a9c4a3','#91a983','#7d8e91','#e7dfc8','#6a997a'];
 const N=(tag,attrs,parent=svg)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e};
 const R=(x,y,width,height,fill,rx=0)=>N('rect',{x,y,width,height,fill,rx}),P=(d,fill,stroke='none',sw=1)=>N('path',{d,fill,stroke,'stroke-width':sw}),E=(cx,cy,rx,ry,fill)=>N('ellipse',{cx,cy,rx,ry,fill});
 const defs=N('defs',{}),grad=N('linearGradient',{id:skyId,x2:'0%',y2:'100%'},defs);N('stop',{offset:'0%','stop-color':p[0]},grad);N('stop',{offset:'100%','stop-color':p[1]},grad);
 R(0,0,800,350,'url(#'+skyId+')');E(665,59,day==='night'?19:28,day==='night'?19:28,day==='night'?'#d8e1dc':'#f9e6b2');
 if(day==='night'){for(let i=0;i<22;i++)E((i*137+21)%800,(i*29+13)%106,1,1,'#c6d8dc')}
 else for(const [x,y] of [[106,59],[340,42],[535,85]]){E(x,y,39,9,'#ffffff45');E(x-15,y-5,20,11,'#ffffff45')}
 P('M0 170Q90 90 202 144T410 117T610 139T800 115V350H0Z',p[2]);
 P('M0 185Q130 130 258 170T505 146T800 172V350H0Z',p[3]);
 P('M0 198Q210 180 420 197T800 191V350H0Z',p[4]);
 const stage=total>=24?3:total>=12?2:total>=5?1:0;
 for(const y of [252,310]){R(0,y-5,800,25,p[7]);R(0,y,800,15,p[6]);for(let x=0;x<800;x+=45)R(x,y+7,22,1.4,p[7]);R(0,y-1,800,1,'#ffffff36')}
 if(stage>=1){R(388,183,26,167,p[7]);R(392,183,18,167,p[6]);for(let y=188;y<350;y+=24)R(400,y,1.4,11,p[7]);for(const y of [247,305])for(let x=390;x<=407;x+=5)R(x,y,2,5,p[7])}
 for(let i=0;i<12+stage*5;i++){const x=(i*83+18)%800,y=i%2?205+(i%3)*5:286+(i%3)*5;if(Math.abs(x-400)<27)continue;E(x,y+7,11,3,'#243e4930');R(x-1.8,y-10,3.6,17,'#8b775c',1);E(x,y-12,9,13,p[8]);E(x-3,y-16,5,8,p[4]);if(stage>=2&&i%3===0){R(x+13,y+2,9,3,p[7],1);R(x+14,y+5,1.5,4,p[6]);R(x+20,y+5,1.5,4,p[6])}}
 for(let i=0;i<6+stage*2;i++){const x=30+i*67;if(Math.abs(x-400)<20)continue;R(x,236,2,15,p[6],1);E(x+1,235,3.2,2.8,day==='night'?'#f6d794':p[7]);if(day==='night')E(x+1,243,9,8,'#f6d79418')}
 return svg
}
