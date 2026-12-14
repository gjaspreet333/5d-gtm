/* 5D Atlas · Canvas mode: a sketch layer pinned to real places. */
window.AtlasCanvas=function(A){
'use strict';
const {S,esc,mk,RM,ITEMS,ITEM,CITIES,LINKS,POOL,TYPE,STL,distOf,tl,cityName}=A;
const $=s=>document.querySelector(s);
const svg=$('#map'),stage=$('#stage'),pb=$('#pbody');
const NS='http://www.w3.org/2000/svg';

/* ---------- geometry ---------- */
const merc=lat=>180/Math.PI*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const PJ={americas:(la,lo)=>[lo,-merc(la)],sp:(la,lo)=>[lo*0.9163,-la]};
const IV={americas:(x,y)=>[360/Math.PI*Math.atan(Math.exp(-y*Math.PI/180))-90,x],sp:(x,y)=>[-y,x/0.9163]};
const r6=n=>Math.round(n*1e6)/1e6;
const ll2w=(v,ll)=>PJ[v](ll[0],ll[1]);
const w2ll=(v,w)=>{const p=IV[v](w[0],w[1]);return [r6(p[0]),r6(p[1])]};
const cam=()=>A.cam();
const toS=w=>{const c=cam();return [w[0]*c.k+c.x,w[1]*c.k+c.y]};
const toW=s=>{const c=cam();return [(s[0]-c.x)/c.k,(s[1]-c.y)/c.k]};
const llS=(v,ll)=>toS(ll2w(v,ll));
const sLL=s=>w2ll(S.view,toW(s));
const f1=n=>n.toFixed(1),f6=n=>n.toFixed(6);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const km=(a,b)=>{const R=6371,d=Math.PI/180;const x=Math.sin((b[0]-a[0])*d/2)**2+Math.cos(a[0]*d)*Math.cos(b[0]*d)*Math.sin((b[1]-a[1])*d/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function segD(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1];const l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
const polyD=(p,P)=>{let m=1e9;for(let i=1;i<P.length;i++)m=Math.min(m,segD(p,P[i-1],P[i]));return P.length===1?dist(p,P[0]):m};
function inPoly(p,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)o=!o}return o}
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
function rdp(P,eps){if(P.length<3)return P.slice();let m=0,ix=0;for(let i=1;i<P.length-1;i++){const d=segD(P[i],P[0],P[P.length-1]);if(d>m){m=d;ix=i}}if(m>eps){const a=rdp(P.slice(0,ix+1),eps),b=rdp(P.slice(ix),eps);return a.slice(0,-1).concat(b)}return [P[0],P[P.length-1]]}
function catmull(P,closed){
  const n=P.length;if(n<2)return '';if(n===2)return `M${f1(P[0][0])} ${f1(P[0][1])}L${f1(P[1][0])} ${f1(P[1][1])}`;
  const g=i=>closed?P[(i+n)%n]:P[Math.max(0,Math.min(n-1,i))];
  let d=`M${f1(P[0][0])} ${f1(P[0][1])}`;const last=closed?n:n-1;
  for(let i=0;i<last;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);d+=`C${f1(p1[0]+(p2[0]-p0[0])/6)} ${f1(p1[1]+(p2[1]-p0[1])/6)} ${f1(p2[0]-(p3[0]-p1[0])/6)} ${f1(p2[1]-(p3[1]-p1[1])/6)} ${f1(p2[0])} ${f1(p2[1])}`}
  return d+(closed?'Z':'');
}

/* ---------- look ---------- */
const INK=['#F3EAE7','#FF7734','#F2C27B','#9E9EFF','#B29D99'];
const NOTE=['#F3E2C7','#FF9A5C','#F2C27B','#C9C9FF','#D2C3C1'];
const NICON=['✎','!','★','?','…'];
const NNAME=['Plain','Urgent','Idea','Question','Later'];
const INAME=['Chalk','Orange','Gold','Periwinkle','Ash'];
const SIZES=[3,6,12];
const KIND={pin:'Pin',note:'Note',ink:'Ink',arrow:'Arrow',zone:'Zone',text:'Text',image:'Image'};
const CARDT={pin:1,note:1,text:1,image:1};
const PURPOSE={idea:'Just an idea',ad:'Ad geofence',event:'Event area',cover:'City coverage'};
const SST={idea:'Idea',c:'To check',v:'Verified',x:'Archived'};
const I=d=>`<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
const ICON={
  select:I('<path d="M5 3l11 6.3-5 1.4-2.2 4.8z"/>'),
  hand:I('<path d="M7.5 10.5V5a1.3 1.3 0 0 1 2.6 0v4.2M10.1 9V3.8a1.3 1.3 0 0 1 2.6 0V9m0-3.6a1.3 1.3 0 0 1 2.6 0v5.8a5.8 5.8 0 0 1-5.8 5.8h-.6a5.6 5.6 0 0 1-4.6-2.6l-2-3.2a1.3 1.3 0 0 1 2.2-1.4l1.6 2"/>'),
  pin:I('<circle cx="10" cy="10" r="6" stroke-dasharray="2.6 2.2"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/>'),
  note:I('<path d="M4 4h12v8l-4 4H4z"/><path d="M12 16v-4h4"/>'),
  draw:I('<path d="M3 14.5c2.5-5 4.5-1 6.5-4.2S12 4.5 17 5.5"/>'),
  arrow:I('<path d="M4 16L15.5 4.5M9 4h7v7"/>'),
  zone:I('<circle cx="10" cy="10" r="7" stroke-dasharray="3 2.4"/><path d="M6 13l7-7M8 15l7-7" opacity=".5"/>'),
  text:I('<path d="M5 5h10M10 5v11M8 16h4"/>'),
  eraser:I('<path d="M7.5 16H16M4.6 12.4l6.8-6.8a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1L11 16H7.8z"/>'),
  laser:I('<circle cx="14.5" cy="5.5" r="2.2" fill="currentColor" stroke="none"/><path d="M3 17c3.5-.8 6.5-4 9.4-9.2"/>'),
  undo:I('<path d="M7 4.5L3.5 8 7 11.5"/><path d="M3.5 8H12a4.5 4.5 0 0 1 0 9H9"/>'),
  redo:I('<path d="M13 4.5L16.5 8 13 11.5"/><path d="M16.5 8H8a4.5 4.5 0 0 0 0 9h3"/>'),
  eye:I('<path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/>'),
  more:I('<circle cx="5" cy="10" r="1.3" fill="currentColor"/><circle cx="10" cy="10" r="1.3" fill="currentColor"/><circle cx="15" cy="10" r="1.3" fill="currentColor"/>'),
  image:I('<rect x="3" y="4" width="14" height="12" rx="1.5"/><circle cx="7.5" cy="8.5" r="1.4"/><path d="M4 15l4.5-4.5 3 3L14 11l3 3"/>'),
  comment:I('<path d="M4 4h12v9H9l-4 3v-3H4z"/>'),
  mic:I('<rect x="7.5" y="2.5" width="5" height="9.5" rx="2.5"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/>')
};
const TOOLS=[['select','V','Select'],['hand','H','Hand'],['pin','P','Pin'],['note','N','Note'],['draw','D','Draw'],['arrow','A','Arrow'],['zone','G','Zone'],['text','T','Text'],['image','I','Image'],['eraser','E','Eraser'],['laser','K','Laser']];
const PRIMARY=['select','pin','note','draw','arrow'];
const TIP={select:'Select · V',hand:'Hand · H or hold Space',pin:'Pin a new partner · P',note:'Sticky note · N',draw:'Draw · D',arrow:'Arrow: connect two things · A',zone:'Zone: drag a circle, Shift to lasso · G',text:'Text · T',image:'Image: a photo or flyer · I',eraser:'Eraser · E',laser:'Laser pointer · K'};

/* ---------- styles & DOM ---------- */
const css=`
body.canvas .hud{display:none}
.ctl{z-index:5}.tl,.rail{z-index:4}
.cvin{position:absolute;inset:0;z-index:1;touch-action:none;cursor:default;outline:none}
.cvin[hidden]{display:none}
.cvin.t-hand,.cvin.pan{cursor:grab}.cvin.grabbing{cursor:grabbing}
.cvin.t-pin,.cvin.t-note,.cvin.t-text,.cvin.t-zone,.cvin.t-arrow,.cvin.t-draw,.cvin.t-laser{cursor:crosshair}
.cvin.t-eraser{cursor:cell}.cvin.over{cursor:move}
.cvl{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
.cvtop{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
body.sk-off #skInk,body.sk-off #skZ,body.sk-off .cvl,body.sk-off .cvbadge{display:none}
#skInk .live{opacity:.8}
body:not(.canvas):not(.presenting) .cvl,body:not(.canvas):not(.presenting) #skZ,body:not(.canvas):not(.presenting) #skInk{opacity:.6}
.sk{position:absolute;left:0;top:0;will-change:transform}
.sk.erasing,.skz.erasing,#skInk .erasing{opacity:.25}
.sk.editing{pointer-events:auto;z-index:9}
.sk.hidden{display:none}
.sk.other,.skz.other,#skInk .other{opacity:.22}
.ski{margin:0;padding:6px 6px 8px;background:#F3EAE7;border-radius:3px;box-shadow:0 1px 0 rgba(0,0,0,.25),0 14px 28px -12px rgba(0,0,0,.8)}
.ski img{display:block;width:100%;height:auto;object-fit:cover;background:#D2C3C1;border-radius:2px}
.ski figcaption{font:600 17px/1.1 Caveat,"Bradley Hand","Segoe Print",cursive;color:#1D1305;padding:6px 4px 0;overflow-wrap:anywhere}
.ski.broken img{min-height:80px}
.skn.col{width:auto!important;min-height:0;max-width:220px;padding:5px 11px;border-radius:14px;font:700 12px/1.25 var(--font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:none}
.cvin.t-comment{cursor:crosshair}
.stage.dropping::after{content:'Drop to add the image to the map';position:absolute;inset:12px;z-index:8;border:2px dashed #FF7734;border-radius:16px;display:grid;place-items:center;font:600 16px var(--font);color:#FF7734;background:rgba(29,19,5,.55);pointer-events:none}
.lyr.dropa{box-shadow:inset 0 2px 0 #FF7734}.lyr.dropb{box-shadow:inset 0 -2px 0 #FF7734}
.lyr[draggable=true]>button:first-child{cursor:grab}
.lyr .gtag{font-size:11px;color:#F2C27B;margin-left:6px}
.cvp .fl2{display:flex;gap:6px;margin:6px 0 2px}
.cvp .fl2 button{min-height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--line);background:transparent;font-size:12px;font-weight:600;color:var(--mute)}
.cvp .fl2 button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.skn{position:relative;width:176px;min-height:60px;padding:10px 12px 22px;border-radius:3px 3px 12px 3px;color:#1D1305;box-shadow:0 1px 0 rgba(0,0,0,.25),0 12px 24px -10px rgba(0,0,0,.75);transform:rotate(var(--rot,0deg));font:500 14px/1.35 var(--font);white-space:pre-wrap;overflow-wrap:anywhere}
.skn.hand{font:600 20px/1.08 Caveat,"Bradley Hand","Segoe Print","Comic Sans MS",cursive}
.skn .ni{position:absolute;left:10px;bottom:4px;font:700 12px var(--font);opacity:.55}
.skn .na{position:absolute;right:8px;bottom:5px;font:700 10px var(--font);letter-spacing:.04em;opacity:.6}
.skn .ai{position:absolute;left:24px;bottom:5px;font:700 10px var(--font);opacity:.6}
.skn .ph{opacity:.45}
.skn.drop{animation:skdrop .12s ease-out both}
@keyframes skdrop{from{transform:rotate(var(--rot,0deg)) translateY(-6px) scale(1.03);box-shadow:0 0 0 rgba(0,0,0,0)}}
.skn.n0{background:#F3E2C7}.skn.n1{background:#FF9A5C}.skn.n2{background:#F2C27B}.skn.n3{background:#C9C9FF}.skn.n4{background:#D2C3C1}
.skn textarea,.skt textarea{display:block;width:100%;min-height:40px;border:0;background:transparent;resize:none;color:inherit;font:inherit;line-height:inherit;padding:0;margin:0;outline:none;overflow:hidden}
.skn .mic{position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:15px;border:0;background:rgba(29,19,5,.12);color:#1D1305;display:grid;place-items:center}
.skn .mic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7}
.skn .mic.on{background:#1D1305;color:#FF7734}
.skt{font:600 28px/1.05 Caveat,"Bradley Hand","Segoe Print",cursive;white-space:pre;color:var(--c);text-shadow:0 1px 10px #1D1305,0 0 2px #1D1305;min-width:20px}
.skt.clean{font:600 18px/1.2 var(--font)}
.skt.s0{font-size:21px}.skt.s2{font-size:42px}.skt.clean.s0{font-size:14px}.skt.clean.s2{font-size:28px}
.skt textarea{white-space:pre;min-width:180px;min-height:1.2em;caret-color:#FF7734}
.skp{display:flex;align-items:center;gap:7px;white-space:nowrap}
.skp i{flex:none;width:18px;height:18px;border-radius:50%;border:2px dashed #F3EAE7;box-shadow:0 0 0 3px rgba(29,19,5,.55);background:rgba(29,19,5,.5)}
.skp b{font:700 20px/1 Caveat,"Bradley Hand","Segoe Print",cursive;color:#F3EAE7;text-shadow:0 1px 8px #1D1305,0 0 2px #1D1305}
.skp em{font:800 9px var(--font);font-style:normal;letter-spacing:.08em;text-transform:uppercase;background:#FF7734;color:#1D1305;border-radius:6px;padding:2px 5px}
.skp.ai em{background:#F2C27B}
.skp.real i{width:13px;height:13px;border:1.7px dashed #F4ECEA;background:#1D1305;box-shadow:none}
.skp.real.v i{border-style:solid;background:#F4ECEA}
.skp.real b{font:600 12px var(--font);color:var(--ink)}
.skp.real em{display:none}
.skp.ignite i{animation:ignite .4s ease-out both}
.skz .lbl,.sklb{font:700 19px Caveat,"Bradley Hand","Segoe Print",cursive;paint-order:stroke;stroke:#1D1305;stroke-width:4px;stroke-linejoin:round}
.skz.clean .lbl,.sklb.clean{font:600 12px var(--font)}
.cvbar{position:absolute;left:14px;top:50%;transform:translateY(-50%);z-index:6;display:grid;gap:2px;padding:6px;background:rgba(17,12,4,.94);border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 40px -20px #000}
.cvbar[hidden],.cvsty[hidden],.cvst[hidden],.cvcoach[hidden],.cvq[hidden],.cvbadge[hidden]{display:none}
.cvbar button{position:relative;width:44px;height:42px;border:0;border-radius:11px;background:transparent;color:var(--mute);display:grid;place-items:center;padding:0}
.cvbar button:hover{background:#24180C;color:var(--ink)}
.cvbar button[aria-pressed=true]{background:rgba(255,119,52,.16);color:#FF7734;box-shadow:inset 0 0 0 1px rgba(255,119,52,.55)}
.cvbar button:disabled{opacity:.28;pointer-events:none}
.cvbar .k{position:absolute;right:4px;bottom:2px;font:700 9px var(--font);opacity:.5}
.cvbar hr{border:0;border-top:1px solid var(--line);margin:4px 6px}
.cvbar svg,.cvst svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.cvbar button[data-tip]:hover::after{content:attr(data-tip);position:absolute;left:52px;top:50%;transform:translateY(-50%);white-space:nowrap;background:#F3EAE7;color:#1D1305;font:600 12px var(--font);padding:5px 9px;border-radius:8px;pointer-events:none;z-index:2}
.cvbar .more{display:none}
.cvsty{position:absolute;left:78px;bottom:16px;z-index:6;display:flex;align-items:center;gap:10px;padding:7px 10px;background:rgba(17,12,4,.94);border:1px solid var(--line);border-radius:14px;flex-wrap:wrap}
.cvsty .sw{display:flex;gap:6px}
.cvsty .sw button{width:30px;height:30px;border-radius:50%;border:2px solid rgba(0,0,0,.3);display:grid;place-items:center;font:700 12px var(--font);color:#1D1305;padding:0}
.cvsty .sw button[aria-pressed=true]{box-shadow:0 0 0 2px #110C04,0 0 0 4px var(--ink)}
.cvsty .sz{display:flex;gap:4px}
.cvsty .sz button,.cvsty .hd{min-width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:transparent;font:700 12px var(--font);color:var(--mute);padding:0 8px}
.cvsty .sz button[aria-pressed=true],.cvsty .hd[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.cvst{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:8px;padding:4px 5px 4px 12px;background:rgba(17,12,4,.94);border:1px solid var(--line);border-radius:22px;font-size:13px;color:var(--mute);white-space:nowrap;max-width:calc(100% - 140px)}
.cvst .sv{display:flex;align-items:center;gap:6px}
.cvst .sv i{width:7px;height:7px;border-radius:50%;background:#8A7064}
.cvst .sv.saving i{background:#F2C27B}.cvst .sv.off i{background:#FF7734}.cvst .sv.ok i{background:#F3EAE7}
.cvst .av{display:flex;padding-left:6px}
.cvst .av button{width:28px;height:28px;border-radius:50%;border:2px solid #110C04;margin-left:-6px;font:800 10px var(--font);color:#1D1305;padding:0;display:grid;place-items:center}
.cvst .av button.fol{box-shadow:0 0 0 2px #FF7734}
.cvst .eye{display:flex;align-items:center;gap:5px;height:32px;border-radius:16px;border:1px solid var(--line);background:transparent;color:var(--mute);font:600 12px var(--font);padding:0 10px}
.cvst .eye[aria-pressed=false]{opacity:.6;text-decoration:line-through}
.cvst .fl{color:#FF7734;font-weight:700}
.cvcoach{position:absolute;left:50%;top:62px;transform:translateX(-50%);z-index:6;width:min(460px,calc(100% - 150px));padding:14px 16px;border-radius:14px;background:#1E1409;border:1px solid #4A3624;font-size:14px;color:var(--mute);box-shadow:0 18px 40px -16px #000;display:grid;gap:8px}
.cvcoach b{color:var(--ink)}
.cvcoach .r{display:flex;justify-content:space-between;align-items:center;gap:10px}
.cvcoach button{min-height:36px;border-radius:18px;border:1px solid var(--line);background:transparent;padding:0 14px;font-weight:600;white-space:nowrap}
.cvcoach .touch{display:none}
.cvq{position:absolute;z-index:7;width:270px;padding:12px;border-radius:14px;background:#1E1409;border:1px solid #4A3624;box-shadow:0 20px 44px -14px #000;display:grid;gap:8px;pointer-events:auto}
.cvq label{display:grid;gap:3px;font-size:12px;color:var(--mute)}
.cvq input{min-height:40px;border-radius:10px;border:1px solid var(--line);background:#110C04;padding:0 10px;font-size:16px;color:var(--ink);width:100%}
.cvq .ty,.cvp .ty{display:flex;flex-wrap:wrap;gap:4px}
.cvq .ty button,.cvp .ty button{min-height:32px;padding:0 10px;border-radius:16px;border:1px solid var(--line);background:transparent;font-size:12px;font-weight:600;color:var(--mute)}
.cvq .ty button[aria-pressed=true],.cvp .ty button[aria-pressed=true]{border-color:var(--ink);color:var(--ink);background:#2A1C0E}
.cvq .dup,.cvp .dup{font-size:12px;color:#F2C27B}
.cvq .dup button,.cvp .dup button{border:0;background:none;color:#FF7734;text-decoration:underline;padding:0;font-size:12px}
.cvq .qa{display:flex;gap:6px}
.cvq .qa .btn{min-height:36px}
.cvbadge{position:absolute;z-index:4;pointer-events:auto;min-height:28px;padding:0 10px;border-radius:14px;border:1px dashed #F3EAE7;background:rgba(29,19,5,.88);color:#F3EAE7;font:700 17px/1 Caveat,"Bradley Hand",cursive;white-space:nowrap}
.cvp .cvf{display:grid;gap:4px;font-size:13px;color:var(--mute);margin-top:10px}
.cvp input,.cvp textarea{width:100%;min-height:44px;border-radius:10px;border:1px solid var(--line);background:#110C04;padding:9px 10px;font-size:16px;color:var(--ink);font-family:var(--font)}
.cvp textarea{min-height:84px;resize:vertical;line-height:1.35}
.cvp .sws{display:flex;gap:6px;flex-wrap:wrap}
.cvp .sws button{min-height:34px;padding:0 10px 0 6px;border-radius:17px;border:1px solid var(--line);background:transparent;font-size:12px;font-weight:600;color:var(--mute);display:flex;align-items:center;gap:6px}
.cvp .sws button i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;color:#1D1305;font-size:11px;font-weight:800}
.cvp .sws button[aria-pressed=true]{border-color:var(--ink);color:var(--ink)}
.cvp .acts .btn{min-height:40px}
.cvp .btn[disabled]{opacity:.4;pointer-events:none}
.cvp .stt{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--mute)}
.cvp .stt i{width:10px;height:10px;border-radius:50%;border:1.6px dashed #F3EAE7}
.cvp .stt.c i{border-color:#F4ECEA}.cvp .stt.v i{border-style:solid;background:#F4ECEA}
.cvp .keys{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px;margin-top:12px;font-size:13px;color:var(--mute)}
.cvp .keys kbd{margin:0 6px 0 0}
.lyr{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;border-bottom:1px solid var(--line)}
.lyr>button:first-child{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:8px;align-items:center;text-align:left;border:0;background:transparent;min-height:44px;padding:6px 2px}
.lyr>button:first-child svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;color:var(--mute)}
.lyr>button:first-child span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lyr small{color:var(--mute);font-size:12px}
.lyr.on>button:first-child{color:#FF7734}
.lyr.on>button:first-child svg{color:#FF7734}
.lyr.off>button:first-child{opacity:.45}
.lyr .ey{width:44px;height:44px;border:0;background:transparent;color:var(--mute);display:grid;place-items:center}
.lyr .ey svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6}
.lyr .ey[aria-pressed=false]{opacity:.35}
.cvp .ai{border:1px solid #4A3624;border-radius:14px;padding:12px 14px;margin-top:14px;background:radial-gradient(120% 90% at 0 0,rgba(242,194,123,.12),transparent 60%)}
.cvp .ai p{margin:4px 0 0}
.cvp .nts{display:grid;gap:8px;margin-top:8px}
.cvp .nt1{border-radius:8px;padding:8px 10px;color:#1D1305;font-size:14px;white-space:pre-wrap}
.cvp .nt1 small{display:block;opacity:.65;font-size:11px;font-weight:700;margin-top:4px}
.pres .tog[aria-pressed=true]{border-color:var(--ink);background:#2A1C0E}
@media(max-width:860px){
  .cvbar{left:8px;right:8px;top:auto;bottom:calc(var(--sheet,0px) + 8px);transform:none;display:flex;flex-wrap:wrap;justify-content:space-between;padding:4px}
  .cvbar button{width:42px;height:42px}
  .cvbar .x{display:none}.cvbar.open .x{display:grid}.cvbar .more{display:grid}
  .cvbar hr{display:none}
  .cvbar .k,.cvbar button[data-tip]:hover::after{display:none}
  .cvsty{left:8px;right:8px;bottom:calc(var(--sheet,0px) + 62px);justify-content:center;flex-wrap:nowrap;gap:6px;padding:5px 6px;overflow-x:auto}
  .cvsty .sw{gap:4px}.cvsty .sw button{width:28px;height:28px;flex:none}.cvsty .sz button,.cvsty .hd{height:30px;min-width:28px;padding:0 6px;font-size:11px;flex:none}
  .cvst{top:8px;left:8px;transform:none;max-width:calc(100% - 70px)}
  .cvcoach{top:auto;bottom:calc(var(--sheet,0px) + 62px);left:8px;right:8px;transform:none;width:auto;padding:10px 12px;font-size:13px;gap:6px}
  .cvcoach .keys{display:none}.cvcoach .touch{display:inline}
  .cvbar.open~.cvcoach,.cvbar.open~.cvsty{bottom:calc(var(--sheet,0px) + 112px)}
  .cvq{width:min(270px,calc(100% - 16px))}
}
`;
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
const defs=svg.querySelector('defs');
INK.forEach((c,i)=>{defs.insertAdjacentHTML('beforeend',`<pattern id="hatch${i}" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><rect width="9" height="9" fill="${c}" fill-opacity=".05"/><line x1="0" y1="0" x2="0" y2="9" stroke="${c}" stroke-width="1.4" stroke-opacity=".32"/></pattern>`)});
const gInk=mk('g',{id:'skInk'},$('#world'));
const gZ=mk('g',{id:'skZ'});svg.insertBefore(gZ,$('#lbs'));
const IN=Object.assign(document.createElement('div'),{id:'cvIn',className:'cvin',hidden:true,tabIndex:-1});
IN.setAttribute('aria-label','Sketch canvas. Use the tools on the left, or the Layers list in the side panel.');
const L=Object.assign(document.createElement('div'),{id:'cvL',className:'cvl'});
const TOP=document.createElementNS(NS,'svg');TOP.setAttribute('class','cvtop');TOP.setAttribute('aria-hidden','true');
svg.after(IN);IN.after(L);L.after(TOP);
const BAR=Object.assign(document.createElement('div'),{className:'cvbar',hidden:true});BAR.setAttribute('role','toolbar');BAR.setAttribute('aria-label','Canvas tools');
const STY=Object.assign(document.createElement('div'),{className:'cvsty',hidden:true});STY.setAttribute('role','group');STY.setAttribute('aria-label','Style');
const ST=Object.assign(document.createElement('div'),{className:'cvst',hidden:true});
const COACH=Object.assign(document.createElement('div'),{className:'cvcoach',hidden:true});
const Q=Object.assign(document.createElement('form'),{className:'cvq',hidden:true});Q.setAttribute('aria-label','New pin');
const BADGE=Object.assign(document.createElement('button'),{className:'cvbadge',hidden:true});
stage.append(BAR,STY,ST,COACH,Q,BADGE);

/* ---------- state ---------- */
const C={tool:'select',style:{c:0,sz:1,hd:true},sel:new Set(),show:true,presShow:false,hidden:new Set(),edit:null,quick:null,follow:null,lastFollow:'',ai:'',aiBusy:false,dict:false,coach:true,canvas:false};
try{const o=JSON.parse(localStorage.getItem('atlas5d-canvas-ui')||'{}');if(o.show===false)C.show=false;if(o.coach===false)C.coach=false;if(o.style&&[0,1,2,3,4].includes(o.style.c))C.style={c:o.style.c,sz:[0,1,2].includes(o.style.sz)?o.style.sz:1,hd:o.style.hd!==false}}catch(e){}
const saveUI=()=>{try{localStorage.setItem('atlas5d-canvas-ui',JSON.stringify({show:C.show,coach:C.coach,style:C.style}))}catch(e){}};
const SK=new Map(),DIRTY=new Set(),PEND=new Map(),INF=new Set(),LIVE=new Map(),NAMES={},UNDO=[],REDO=[];
let ME='',MYNAME='',MYCOLOR='#FF7734',RO=false,canWrite=null,DB=null,ROOM=null,USER=null,SAMPLE=null,DL=null,DICT=null,offline=false,loaded=false,dbErr='';
try{ME=localStorage.getItem('atlas5d-me')||'';if(!/^l[a-z0-9]{6,16}$/.test(ME)){ME='l'+Math.random().toString(36).slice(2,10);localStorage.setItem('atlas5d-me',ME)}}catch(e){ME='l'+Math.random().toString(36).slice(2,10)}
const T0=Date.now();
const cp=o=>o==null?o:JSON.parse(JSON.stringify(o));
const canFocus=()=>!navigator.userActivation||navigator.userActivation.isActive;
const foc=el=>{if(el&&canFocus())try{el.focus({preventScroll:true})}catch(e){}};
const newId=()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,7).replace(/[^a-z0-9]/g,'0');

/* ---------- validation (shared data and room messages are untrusted) ---------- */
const ID_RE=/^s[a-z0-9]{4,24}$/,REF_RE=/^[a-z0-9]{1,40}$/i;
const num=(x,lo,hi)=>typeof x==='number'&&isFinite(x)&&x>=lo&&x<=hi;
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const LLv=x=>Array.isArray(x)&&x.length===2&&num(x[0],-85,85)&&num(x[1],-180,180)?[x[0],x[1]]:null;
function flat(a,step,max){if(!Array.isArray(a)||a.length<step)return null;const o=[];for(let i=0;i+step<=a.length&&o.length<max*step;i+=step){if(!num(a[i],-85,85)||!num(a[i+1],-180,180))return null;o.push(a[i],a[i+1]);if(step===3)o.push(num(a[i+2],0,1)?a[i+2]:.5)}return o}
const END=e=>{if(!e||typeof e!=='object')return null;if(typeof e.ref==='string'&&REF_RE.test(e.ref))return {ref:e.ref};const l=LLv(e.ll);return l?{ll:l}:null};
const https=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
function clean(r){
  if(!r||typeof r!=='object'||typeof r.id!=='string'||!ID_RE.test(r.id))return null;
  const t=KIND[r.t]?r.t:null;if(!t)return null;
  const o={id:r.id,t,v:r.v==='sp'?'sp':'americas',rev:num(r.rev,0,1e9)?r.rev:0,up:num(r.up,0,1e14)?r.up:0,at:num(r.at,0,1e14)?r.at:0,by:str(r.by,80),ub:str(r.ub,80),z:num(r.z,-1e15,1e15)?r.z:0,del:r.del===true,c:[0,1,2,3,4].includes(r.c)?r.c:0,sz:[0,1,2].includes(r.sz)?r.sz:1,hd:r.hd!==false,st:SST[r.st]?r.st:'idea'};
  if(r.ai===true)o.ai=true;
  if(typeof r.gid==='string'&&/^g[a-z0-9]{4,24}$/.test(r.gid))o.gid=r.gid;
  if(num(r.rot,-720,720)&&r.rot)o.rot=r.rot;
  if(CARDT[t]){o.ll=LLv(r.ll);if(!o.ll)return null}
  if(t==='pin'){o.name=str(r.name,80);o.pt=TYPE[r.pt]?r.pt:'community';o.link=str(r.link,300);o.text=str(r.text,400)}
  if(t==='note'){o.text=str(r.text,1000);if(typeof r.ref==='string'&&REF_RE.test(r.ref))o.ref=r.ref;if(num(r.nw,100,480))o.nw=r.nw;if(r.col===true)o.col=true}
  if(t==='text'){o.text=str(r.text,200);if(num(r.fs,10,160))o.fs=r.fs}
  if(t==='image'){if(typeof r.aid!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(r.aid))return null;o.aid=r.aid;o.w=num(r.w,40,1200)?r.w:240;o.ar=num(r.ar,.05,20)?r.ar:.75;o.text=str(r.text,200)}
  if(t==='ink'){o.pts=flat(r.pts,3,400);o.w=num(r.w,1e-9,1e3)?r.w:null;if(!o.pts||!o.w)return null}
  if(t==='arrow'){o.a=END(r.a);o.b=END(r.b);if(!o.a||!o.b)return null;o.label=str(r.label,80);o.link=str(r.link,300)}
  if(t==='zone'){o.name=str(r.name,60);o.purpose=PURPOSE[r.purpose]?r.purpose:'idea';if(Array.isArray(r.pts)){o.pts=flat(r.pts,2,300);if(!o.pts||o.pts.length<6)return null}else{o.ll=LLv(r.ll);o.r=num(r.r,5,2e6)?r.r:null;if(!o.ll||!o.r)return null}}
  return o;
}
const strip=r=>{if(!r)return r;const o={...r};delete o.rev;delete o.up;delete o.ub;return o};

/* ---------- local storage ---------- */
const LSK='atlas5d-sketches-v1';
try{const o=JSON.parse(localStorage.getItem(LSK)||'null');if(o&&Array.isArray(o.recs)){o.recs.forEach(r=>{const c=clean(r);if(c)SK.set(c.id,c)});(o.dirty||[]).forEach(id=>{if(SK.has(id))DIRTY.add(id)})}}catch(e){}
let lsT=0;
function saveLocal(){clearTimeout(lsT);lsT=setTimeout(()=>{try{localStorage.setItem(LSK,JSON.stringify({recs:[...SK.values()],dirty:[...DIRTY]}))}catch(e){}},300)}

/* ---------- records & history ---------- */
const topZ=()=>{let z=0;SK.forEach(r=>{if(r.z>z)z=r.z});return z};
function base(t,extra){return Object.assign({id:newId(),t,v:S.view,at:Date.now(),by:ME,z:topZ()+1,c:C.style.c,sz:C.style.sz,hd:C.style.hd,st:'idea',rev:0},extra)}
function put(rec){const cur=SK.get(rec.id);rec.rev=Math.max(rec.rev||0,cur?cur.rev:0)+1;rec.up=Date.now();rec.ub=ME;SK.set(rec.id,rec);DIRTY.add(rec.id);queue(rec.id);saveLocal();changed()}
function commit(label,changes){
  changes=changes.filter(c=>JSON.stringify(strip(c.before))!==JSON.stringify(strip(c.after)));
  if(!changes.length)return false;
  changes.forEach(c=>put(cp(c.after||{...c.before,del:true})));
  UNDO.push({label,changes:cp(changes)});if(UNDO.length>200)UNDO.shift();REDO.length=0;syncBar();
  if(C.coach&&changes.some(c=>!c.before)){C.coach=false;saveUI();COACH.hidden=true}
  return true;
}
function undo(){const c=UNDO.pop();if(!c)return;c.changes.forEach(x=>put(cp(x.before||{...x.after,del:true})));REDO.push(c);pruneSel();A.announce('Undid '+c.label);syncBar()}
function redo(){const c=REDO.pop();if(!c)return;c.changes.forEach(x=>put(cp(x.after||{...x.before,del:true})));UNDO.push(c);pruneSel();A.announce('Redid '+c.label);syncBar()}
const live=r=>r&&!r.del;
function viewRecs(all){const o=[];SK.forEach(r=>{if(live(r)&&r.v===S.view&&(all||(!C.hidden.has(r.id)&&(r.st!=='x'||C.sel.has(r.id)))))o.push(r)});return o.sort((a,b)=>a.z-b.z)}
function pruneSel(){[...C.sel].forEach(id=>{const r=SK.get(id);if(!live(r)||r.v!==S.view)C.sel.delete(id)})}

/* ---------- data from sketches: pins become partners, arrows become connections ---------- */
let lastSig='';
const nearCity=ll=>{let b=null,bd=150;CITIES.forEach(c=>{const d=km(ll,[c.lat,c.lon]);if(d<bd){bd=d;b=c.id}});return b||''};
function pinItemId(id){return 'n'+id}
function itemOfEnd(e){if(!e||!e.ref)return null;const s=SK.get(e.ref);if(s){return live(s)&&s.t==='pin'&&(s.st==='c'||s.st==='v')?pinItemId(s.id):null}const i=ITEM[e.ref];return i?i.id:null}
function syncData(){
  const sig=[];SK.forEach(r=>{if(!live(r)||(r.st!=='c'&&r.st!=='v'))return;if(r.t==='pin'||r.t==='arrow')sig.push(r.id+':'+r.rev)});
  const s=sig.join();if(s===lastSig)return false;lastSig=s;
  for(let i=ITEMS.length-1;i>=0;i--)if(ITEMS[i].cv){delete ITEM[ITEMS[i].id];ITEMS.splice(i,1)}
  for(let i=LINKS.length-1;i>=0;i--)if(LINKS[i].cv)LINKS.splice(i,1);
  for(let i=POOL.length-1;i>=0;i--)if(POOL[i].cv)POOL.splice(i,1);
  SK.forEach(r=>{if(!live(r)||r.t!=='pin'||(r.st!=='c'&&r.st!=='v')||!r.name.trim())return;
    const city=r.v==='sp'?'sp':nearCity(r.ll);
    const it={id:pinItemId(r.id),cv:r.id,t:r.pt,name:r.name.trim(),city,ll:r.ll,st:r.st==='v'?'v':'c',d:r.text||'Added on the Atlas canvas.',role:'New partner, added on the canvas',reach:'',where:r.v==='sp'?distOf(r.ll):'',src:https(r.link)};
    ITEMS.push(it);ITEM[it.id]=it;POOL.push({id:it.id,cv:1,name:it.name,sub:tl(it)+(city?' · '+cityName(city):'')+' · from the canvas',k:[it.t,'canvas',STL[it.st],it.d].join(' ')})});
  SK.forEach(r=>{if(!live(r)||r.t!=='arrow'||(r.st!=='c'&&r.st!=='v'))return;const a=itemOfEnd(r.a),b=itemOfEnd(r.b);if(!a||!b||a===b)return;const l=[a,b,r.label||'Suggested on the canvas',r.st==='v'?'v':'s',https(r.link)];l.cv=r.id;LINKS.push(l)});
  return true;
}

/* ---------- shared storage ---------- */
function queue(id){if(!DB||RO)return;clearTimeout(PEND.get(id));PEND.set(id,setTimeout(()=>flush(id),500));status()}
async function flush(id){
  PEND.delete(id);if(INF.has(id)){queue(id);return}
  const rec=SK.get(id);if(!rec||!DIRTY.has(id)||!DB||RO){status();return}
  INF.add(id);const rev=rec.rev;status();
  try{await DB.collection('sketches').doc(id).set(cp(rec));if(SK.get(id)?.rev===rev)DIRTY.delete(id);offline=false;dbErr='';saveLocal()}
  catch(e){const code=e&&e.code;
    if(code==='invalid_argument'){if(canWrite!==true){RO=true;applyRO()}else DIRTY.delete(id)}
    else if(code==='quota_exceeded'){dbErr='The shared board is full. Delete a few sketches to keep saving.'}
    else if(code==='revoked'||code==='not_granted'){DB=null}
    else{offline=true;setTimeout(()=>queue(id),3000+Math.random()*3000)}}
  finally{INF.delete(id);status()}
}
let loadT=0;
function onSnap(snap){
  clearTimeout(loadT);let any=false;
  snap.docChanges().forEach(ch=>{const d=ch.doc.data();const r=d&&clean({...d,id:ch.doc.id});if(!r)return;
    if(ch.type==='removed'){if(!DIRTY.has(r.id)&&SK.has(r.id)){SK.delete(r.id);any=true}return}
    const cur=SK.get(r.id);
    if(!cur||r.rev>cur.rev||(r.rev===cur.rev&&r.up>cur.up&&!DIRTY.has(r.id))){SK.set(r.id,r);DIRTY.delete(r.id);LIVE.delete(r.id);any=true}});
  if(!snap.metadata.fromCache&&!loaded){loaded=true;offline=false;DIRTY.forEach(id=>queue(id))}
  if(any){pruneSel();saveLocal();changed()}
  status();
}
function status(){
  if(!C.canvas)return;
  const el=ST.querySelector('.sv');if(!el)return;
  let t,cl='';
  if(dbErr){t=dbErr;cl='off'}
  else if(RO){t='View only'}
  else if(!DB){t='Saved in this browser';cl='ok'}
  else if(PEND.size||INF.size){t='Saving…';cl='saving'}
  else if(offline){t='Offline, saving later';cl='off'}
  else if(!loaded){t='Loading the shared board…';cl='saving'}
  else{t='Saved for the team';cl='ok'}
  el.className='sv '+cl;el.querySelector('span').textContent=t;
}
function applyRO(){if(RO&&!['select','hand','laser'].includes(C.tool))C.tool='select';syncBar();refreshPanel();status()}

/* ---------- names ---------- */
const initials=n=>{const p=(n||'').trim().split(/\s+/).filter(Boolean);return p.length?(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase():''};
const nameOf=id=>id===ME?(MYNAME||'you'):(NAMES[id]||'Someone');
const iniOf=id=>id===ME?(initials(MYNAME)||'You'):(initials(NAMES[id])||'··');
let nameT=0;
function resolveNames(extra){
  if(!USER)return;clearTimeout(nameT);
  nameT=setTimeout(async()=>{const ids=new Set(extra||[]);SK.forEach(r=>{if(r.by)ids.add(r.by);if(r.ub)ids.add(r.ub)});peerIds().forEach(i=>ids.add(i));ids.delete('');[...ids].forEach(i=>{if(/^l[a-z0-9]+$/.test(i))ids.delete(i)});if(!ids.size)return;
    try{const ps=await USER.profiles([...ids]);let ch=false;for(const id in ps){const n=ps[id]&&ps[id].name||'';if(NAMES[id]!==n){NAMES[id]=n;ch=true}}if(ch){L.querySelectorAll('.na[data-by]').forEach(e=>{e.textContent=iniOf(e.dataset.by)});drawPeers();refreshPanel()}}catch(e){}},120);
}
const ago=t=>{if(!t)return '';const s=(Date.now()-t)/1000;if(s<45)return 'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';return new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})};

/* ---------- ink ---------- */
const INKC=new Map();
function inkWorld(r){const W=[];for(let i=0;i<r.pts.length;i+=3){const w=ll2w(r.v,[r.pts[i],r.pts[i+1]]);W.push([w[0],w[1],r.pts[i+2]])}return W}
function cap(c,from,to,dir){const a0=Math.atan2(from[1]-c[1],from[0]-c[0]);const rr=Math.hypot(from[0]-c[0],from[1]-c[1]);const m=a0+Math.PI/2;const s=(Math.cos(m)*dir[0]+Math.sin(m)*dir[1])>0?1:-1;let d='';for(let k=1;k<=5;k++){const a=a0+s*Math.PI*k/6;d+=`L${f6(c[0]+Math.cos(a)*rr)} ${f6(c[1]+Math.sin(a)*rr)}`}return d+`L${f6(to[0])} ${f6(to[1])}`}
function qs(P){let s=`${f6(P[0][0])} ${f6(P[0][1])}`;for(let i=1;i<P.length-1;i++){s+=`Q${f6(P[i][0])} ${f6(P[i][1])} ${f6((P[i][0]+P[i+1][0])/2)} ${f6((P[i][1]+P[i+1][1])/2)}`}const l=P[P.length-1];return s+`L${f6(l[0])} ${f6(l[1])}`}
function inkPath(W,w){
  const n=W.length;
  if(n<2||(n===2&&dist(W[0],W[1])<w*.2)){const [x,y]=W[0],r=w*.55;return `M${f6(x-r)} ${f6(y)}a${f6(r)} ${f6(r)} 0 1 0 ${f6(2*r)} 0a${f6(r)} ${f6(r)} 0 1 0 ${f6(-2*r)} 0Z`}
  const cl=[0];for(let i=1;i<n;i++)cl.push(cl[i-1]+dist(W[i],W[i-1]));const tot=cl[n-1]||1e-12;
  const Lp=[],Rp=[];let d0=null,d1=null;
  for(let i=0;i<n;i++){const a=W[Math.max(0,i-1)],b=W[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy)||1e-12;dx/=d;dy/=d;if(i===0)d0=[-dx,-dy];if(i===n-1)d1=[dx,dy];
    const e=Math.max(0,Math.min(1,cl[i]/(w*1.6),(tot-cl[i])/(w*1.6)));const r=w/2*(.32+.68*W[i][2])*(.42+.58*Math.sqrt(e));
    Lp.push([W[i][0]-dy*r,W[i][1]+dx*r]);Rp.push([W[i][0]+dy*r,W[i][1]-dx*r])}
  const Rr=Rp.slice().reverse();
  return 'M'+qs(Lp)+cap(W[n-1],Lp[n-1],Rp[n-1],d1)+'L'+qs(Rr)+cap(W[0],Rp[0],Lp[0],d0)+'Z';
}
function inkD(r){const c=INKC.get(r.id);if(c&&c.rev===r.rev&&c.v===r.v)return c;const W=inkWorld(r);const o={rev:r.rev,v:r.v,W,d:inkPath(W,r.w)};INKC.set(r.id,o);return o}

/* ---------- hand-drawn shapes in screen space ---------- */
function rough2(P,seed,amp,closed){const R=rng(seed);let d='';for(let k=0;k<2;k++){const Q=P.map(p=>[p[0]+(R()*2-1)*amp,p[1]+(R()*2-1)*amp]);d+=catmull(Q,closed)}return d}
function circlePts(cx,cy,r,seed,pass){const R=rng(seed+pass*977);const a0=R()*Math.PI*2,over=pass?.18+R()*.2:.05;const n=Math.max(16,Math.min(56,Math.round(r/5)));const ph=[R()*6,R()*6,R()*6];const am=[.014+R()*.01,.008,.005];const P=[];for(let i=0;i<=n;i++){const t=a0+(Math.PI*2+over)*i/n;const rr=r*(1+am[0]*Math.sin(2*t+ph[0])+am[1]*Math.sin(3*t+ph[1])+am[2]*Math.sin(5*t+ph[2]))+(pass?1:-1)*.7;P.push([cx+Math.cos(t)*rr,cy+Math.sin(t)*rr])}return P}
const circleD=(cx,cy,r)=>`M${f1(cx-r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2*r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2*r)} 0Z`;
function zoneGeom(r){
  if(r.pts){const P=[];for(let i=0;i<r.pts.length;i+=2)P.push(llS(r.v,[r.pts[i],r.pts[i+1]]));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});return {poly:P,box:[x0,y0,x1,y1],top:P.reduce((a,b)=>b[1]<a[1]?b:a)}}
  const c=llS(r.v,r.ll);const e=llS(r.v,[r.ll[0],r.ll[1]+r.r/(111320*Math.cos(r.ll[0]*Math.PI/180))]);const rr=Math.max(2,dist(c,e));
  return {c,r:rr,box:[c[0]-rr,c[1]-rr,c[0]+rr,c[1]+rr],top:[c[0],c[1]-rr]};
}
function zoneInsideLL(r,ll){if(r.pts){const P=[];for(let i=0;i<r.pts.length;i+=2)P.push([r.pts[i+1],r.pts[i]]);return inPoly([ll[1],ll[0]],P)}return km(r.ll,ll)*1000<=r.r}
function cardBox(id){const c=CARD.get(id);if(!c||!c.vis)return null;const r=SK.get(id);const a=r&&r.rot?r.rot*Math.PI/180:0;if(!a)return [c.x,c.y,c.x+c.w,c.y+c.h];const cx=c.x+c.w/2,cy=c.y+c.h/2,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));const hw=(c.w*co+c.h*si)/2,hh=(c.w*si+c.h*co)/2;return [cx-hw,cy-hh,cx+hw,cy+hh]}
function endPt(e,v){
  if(e.ll)return {p:llS(v,e.ll),r:0};
  const s=SK.get(e.ref);
  if(s){if(!live(s)||s.v!==v)return null;
    if(s.t==='pin'&&s.st!=='idea'&&v==='sp'){const w=A.sOf(pinItemId(s.id));return w?{p:w,r:9}:null}
    const b=cardBox(s.id);if(!b)return null;
    if(s.t==='pin')return {p:llS(v,s.ll),r:12};
    return {p:[(b[0]+b[2])/2,(b[1]+b[3])/2],box:b};}
  const w=A.sOf(e.ref);return w?{p:w,r:9}:null;
}
function clipBox(c,b,to){const dx=to[0]-c[0],dy=to[1]-c[1];const hw=(b[2]-b[0])/2+4,hh=(b[3]-b[1])/2+4;const t=Math.min(Math.abs(dx)>1e-6?hw/Math.abs(dx):1e9,Math.abs(dy)>1e-6?hh/Math.abs(dy):1e9,1);return [c[0]+dx*t,c[1]+dy*t]}
function arrowGeom(r){
  const ea=endPt(r.a,r.v),eb=endPt(r.b,r.v);if(!ea||!eb)return null;
  let a=ea.p,b=eb.p;
  if(ea.box)a=clipBox(a,ea.box,b);if(eb.box)b=clipBox(b,eb.box,a);
  const L0=dist(a,b)||1;const ux=(b[0]-a[0])/L0,uy=(b[1]-a[1])/L0;
  if(ea.r)a=[a[0]+ux*ea.r,a[1]+uy*ea.r];if(eb.r)b=[b[0]-ux*eb.r,b[1]-uy*eb.r];
  const len=dist(a,b);const bend=(hash(r.id)%2?1:-1)*Math.min(60,len*.14);
  const cp_=[(a[0]+b[0])/2-uy*bend,(a[1]+b[1])/2+ux*bend];
  const S_=[];for(let i=0;i<=16;i++){const t=i/16,m=1-t;S_.push([m*m*a[0]+2*m*t*cp_[0]+t*t*b[0],m*m*a[1]+2*m*t*cp_[1]+t*t*b[1]])}
  return {a,b,c:cp_,S:S_,box:[Math.min(a[0],b[0],cp_[0]),Math.min(a[1],b[1],cp_[1]),Math.max(a[0],b[0],cp_[0]),Math.max(a[1],b[1],cp_[1])],mid:S_[8]};
}
function arrowD(g,seed,hand){
  const {a,b,c}=g;const dx=b[0]-c[0],dy=b[1]-c[1];const d=Math.hypot(dx,dy)||1;const ux=dx/d,uy=dy/d;const hl=Math.min(14,dist(a,b)*.4+4);
  const h1=[b[0]-hl*(ux*Math.cos(.45)-uy*Math.sin(.45)),b[1]-hl*(uy*Math.cos(.45)+ux*Math.sin(.45))],h2=[b[0]-hl*(ux*Math.cos(-.45)-uy*Math.sin(-.45)),b[1]-hl*(uy*Math.cos(-.45)+ux*Math.sin(-.45))];
  if(!hand)return {body:`M${f1(a[0])} ${f1(a[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`,head:`M${f1(h1[0])} ${f1(h1[1])}L${f1(b[0])} ${f1(b[1])}L${f1(h2[0])} ${f1(h2[1])}`};
  const R=rng(seed);const o=Math.min(2.2,1+dist(a,b)*.008);let body='';
  for(let k=0;k<2;k++){const j=()=>(R()*2-1)*o;body+=`M${f1(a[0]+j())} ${f1(a[1]+j())}Q${f1(c[0]+j()*2)} ${f1(c[1]+j()*2)} ${f1(b[0]+j())} ${f1(b[1]+j())}`}
  const j=()=>(R()*2-1)*1.2;
  return {body,head:`M${f1(h1[0]+j())} ${f1(h1[1]+j())}L${f1(b[0])} ${f1(b[1])}L${f1(h2[0]+j())} ${f1(h2[1]+j())}M${f1(h2[0]+j())} ${f1(h2[1]+j())}L${f1(b[0]+j())} ${f1(b[1]+j())}`};
}

/* ---------- drawing the layer ---------- */
const CARD=new Map(),ZG=new Map();let drawQ=0;
function changed(){if(drawQ)return;drawQ=requestAnimationFrame(()=>{drawQ=0;if(syncData()){A.build();}else redraw();refreshPanel();resolveNames()})}
function redraw(){
  pruneSel();
  const recs=viewRecs();
  gInk.textContent='';gZ.textContent='';ZG.clear();
  const keep=new Set();
  recs.forEach(r=>{
    const oth=C.mine&&r.by!==ME?' other':'';
    if(r.t==='ink'){const o=inkD(r);mk('path',{d:o.d,fill:INK[r.c],'data-id':r.id,class:'ink'+oth},gInk)}
    else if(r.t==='zone'||r.t==='arrow'){const g=mk('g',{class:'skz '+(r.t==='zone'?'zone':'arw')+((!r.hd||r.st!=='idea')?' clean':'')+oth,'data-id':r.id},gZ);ZG.set(r.id,g);
      if(r.t==='zone'){mk('path',{class:'fill',fill:`url(#hatch${r.c})`},g);mk('path',{class:'edge',fill:'none',stroke:r.st==='idea'?INK[r.c]:'#F4ECEA','stroke-width':r.st==='idea'?1.6:1.4,'stroke-dasharray':r.st==='idea'?(r.hd?'7 6':'6 5'):'2 4','stroke-linecap':'round'},g);const t=mk('text',{class:'lbl','text-anchor':'middle',fill:r.st==='idea'?INK[r.c]:'#F4ECEA'},g);t.textContent=(r.name||'Zone')+(r.purpose&&r.purpose!=='idea'?' · '+PURPOSE[r.purpose]:'')}
      else{const real=r.st!=='idea';const col=real?'#FF7734':INK[r.c];const sw=[1.6,2.4,3.6][r.sz];mk('path',{class:'body',fill:'none',stroke:col,'stroke-width':sw,'stroke-linecap':'round','stroke-dasharray':r.st==='c'?'5 6':''},g);mk('path',{class:'head',fill:'none',stroke:col,'stroke-width':sw,'stroke-linecap':'round','stroke-linejoin':'round'},g);if(r.label){const t=mk('text',{class:'lbl sklb'+(r.hd&&!real?'':' clean'),'text-anchor':'middle',fill:col},g);t.textContent=r.label}}}
    else{keep.add(r.id);let c=CARD.get(r.id);const key=r.id+':'+r.rev+':'+(C.edit&&C.edit.id===r.id?'e':'')+':'+(NAMES[r.by]||'')+oth;
      if(c&&c.key===key)return;
      if(c&&C.edit&&C.edit.id===r.id)return;
      if(c)c.el.remove();
      const el=document.createElement('div');el.className='sk'+oth;el.dataset.id=r.id;
      if(r.t==='note'&&r.col){const n=document.createElement('div');n.className=`skn col n${r.c}`;n.textContent=NICON[r.c]+' '+((r.text||'Empty note').split('\n')[0].slice(0,40));n.title=r.text||'';el.append(n);el.setAttribute('aria-label','Collapsed note: '+(r.text||'empty'))}
      else if(r.t==='note'){const n=document.createElement('div');n.className=`skn n${r.c}${r.hd?' hand':''}${c?'':' drop'}`;if(r.nw)n.style.width=r.nw+'px';n.style.setProperty('--rot',r.hd?((hash(r.id)%30)/10-1.5).toFixed(1)+'deg':'0deg');const tx=document.createElement('div');tx.className='tx';if(r.text)tx.textContent=r.text;else{tx.textContent='Empty note';tx.classList.add('ph')}n.append(tx);n.insertAdjacentHTML('beforeend',`<span class="ni" title="${NNAME[r.c]}">${NICON[r.c]}</span>${r.ai?'<span class="ai">Claude</span>':''}`);const na=document.createElement('span');na.className='na';na.dataset.by=r.by;na.textContent=iniOf(r.by);n.append(na);el.append(n);el.setAttribute('aria-label','Note: '+(r.text||'empty'))}
      else if(r.t==='text'){const t=document.createElement('div');t.className=`skt s${r.sz}${r.hd?'':' clean'}`;t.style.setProperty('--c',INK[r.c]);if(r.fs)t.style.fontSize=r.fs+'px';t.textContent=r.text||' ';el.append(t)}
      else if(r.t==='image'){const f=document.createElement('figure');f.className='ski';f.style.width=r.w+'px';const im=document.createElement('img');im.alt=r.text||'Image on the map';im.draggable=false;im.decoding='async';im.style.aspectRatio=String(1/r.ar);im.onerror=()=>f.classList.add('broken');im.src='/_blob/'+r.aid;f.append(im);if(r.text){const cap=document.createElement('figcaption');cap.textContent=r.text;f.append(cap)}el.append(f);el.setAttribute('aria-label','Image: '+(r.text||'no caption'))}
      else{const real=r.st!=='idea';if(real&&r.v==='sp'){if(c){c.el.remove();CARD.delete(r.id)}keep.delete(r.id);return}const p=document.createElement('div');p.className=`skp${real?' real '+r.st:''}${r.ai?' ai':''}`;p.innerHTML='<i></i><b></b><em>'+(r.ai?'Claude':'new')+'</em>';p.querySelector('b').textContent=r.name||'New pin';el.append(p)}
      L.append(el);c={el,key,x:0,y:0,w:el.offsetWidth,h:el.offsetHeight,vis:true};CARD.set(r.id,c)}
  });
  CARD.forEach((c,id)=>{if(!keep.has(id)&&!(C.edit&&C.edit.id===id)){c.el.remove();CARD.delete(id)}else{const r=SK.get(id);if(r)c.el.style.zIndex=String(Math.round(r.z%100000))}});
  // live strokes from other people
  LIVE.forEach(l=>{if(l.v===S.view&&l.W)mk('path',{d:inkPath(l.W,l.w),fill:INK[l.c],class:'live'},gInk)});
  if(DRAFT&&DRAFT.d)mk('path',{d:DRAFT.d,fill:INK[DRAFT.c],class:'draft'},gInk);
  placeSk();
}
function cardPos(r){const s=llS(r.v,r.ll);if(r.t==='pin')return r.st!=='idea'?[s[0]-7,s[1]-7]:[s[0]-10,s[1]-10];if(r.t==='text')return [s[0],s[1]-14];return s}
function placeSk(){
  CARD.forEach((c,id)=>{const r=SK.get(id);if(!r)return;const p=cardPos(r);c.x=p[0];c.y=p[1];if(!c.w){c.w=c.el.offsetWidth;c.h=c.el.offsetHeight}c.vis=!(p[0]>A.W()+40||p[1]>A.H()+40||p[0]+c.w<-40||p[1]+c.h<-40);c.el.style.transform=`translate(${f1(p[0])}px,${f1(p[1])}px)`+(r.rot?` rotate(${r.rot.toFixed(1)}deg)`:'')});
  ZG.forEach((g,id)=>{const r=SK.get(id);if(!r)return;const seed=hash(id);
    if(r.t==='zone'){const z=zoneGeom(r);const hand=r.hd&&r.st==='idea';let fd,ed;
      if(z.poly){fd=catmull(z.poly,true);ed=hand?rough2(z.poly,seed,1.3,true):fd}else{fd=circleD(z.c[0],z.c[1],z.r);ed=hand?catmull(circlePts(z.c[0],z.c[1],z.r,seed,0),false)+catmull(circlePts(z.c[0],z.c[1],z.r,seed,1),false):fd}
      g.children[0].setAttribute('d',fd);g.children[1].setAttribute('d',ed);const t=g.children[2];t.setAttribute('x',f1(z.top[0]));t.setAttribute('y',f1(z.top[1]-8))}
    else{const ag=arrowGeom(r);if(!ag){g.children[0].setAttribute('d','');g.children[1].setAttribute('d','');if(g.children[2])g.children[2].setAttribute('y',-99);return}const dd=arrowD(ag,seed,r.hd&&r.st==='idea');g.children[0].setAttribute('d',dd.body);g.children[1].setAttribute('d',dd.head);if(g.children[2]){g.children[2].setAttribute('x',f1(ag.mid[0]));g.children[2].setAttribute('y',f1(ag.mid[1]-8))}}});
  drawTop();placeBadge();pubCam();placeComments();
}

/* ---------- overlay: selection, previews, cursors, laser ---------- */
let PREV=null,MARQ=null,ERASER=null;
function boxOf(r){
  if(r.t==='zone')return zoneGeom(r).box;
  if(r.t==='arrow'){const g=arrowGeom(r);return g&&g.box}
  if(r.t==='ink'){const o=inkD(r);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;o.W.forEach(w=>{const s=toS(w);x0=Math.min(x0,s[0]);y0=Math.min(y0,s[1]);x1=Math.max(x1,s[0]);y1=Math.max(y1,s[1])});const h=r.w*cam().k/2;return [x0-h,y0-h,x1+h,y1+h]}
  if(r.t==='pin'&&r.st!=='idea'&&r.v==='sp'){const s=A.sOf(pinItemId(r.id));return s&&[s[0]-9,s[1]-9,s[0]+9,s[1]+9]}
  return cardBox(r.id);
}
function handles(){
  if(C.sel.size!==1||RO||!C.canvas)return null;const r=SK.get([...C.sel][0]);if(!live(r)||r.v!==S.view)return null;
  const can=(r.t==='note'&&!r.col)||r.t==='text'||r.t==='image'||r.t==='ink'||(r.t==='zone'&&r.pts);if(!can)return null;
  const b=boxOf(r);if(!b)return null;return {id:r.id,rz:[b[2]+6,b[3]+6],rt:[(b[0]+b[2])/2,b[1]-30],top:[(b[0]+b[2])/2,b[1]-6]};
}
function drawTop(){
  let h='';
  C.sel.forEach(id=>{const r=SK.get(id);if(!live(r)||r.v!==S.view)return;const b=boxOf(r);if(!b)return;h+=`<rect x="${f1(b[0]-6)}" y="${f1(b[1]-6)}" width="${f1(b[2]-b[0]+12)}" height="${f1(b[3]-b[1]+12)}" rx="8" fill="none" stroke="#FF7734" stroke-width="1.5"/>`;
    if(C.sel.size===1&&r.t==='zone'&&!r.pts&&!RO){const z=zoneGeom(r);h+=`<circle cx="${f1(z.c[0]+z.r)}" cy="${f1(z.c[1])}" r="6" fill="#1D1305" stroke="#FF7734" stroke-width="2"/>`}});
  if(C.sel.size>1){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;C.sel.forEach(id=>{const r=SK.get(id);if(!live(r)||r.v!==S.view)return;const b=boxOf(r);if(!b)return;x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3])});if(x1>x0)h+=`<rect x="${f1(x0-12)}" y="${f1(y0-12)}" width="${f1(x1-x0+24)}" height="${f1(y1-y0+24)}" rx="10" fill="none" stroke="#FF7734" stroke-width="1" stroke-dasharray="5 4" opacity=".8"/>`}
  const hd=handles();if(hd){h+=`<line x1="${f1(hd.top[0])}" y1="${f1(hd.top[1])}" x2="${f1(hd.rt[0])}" y2="${f1(hd.rt[1]+6)}" stroke="#FF7734" stroke-width="1.2"/><circle cx="${f1(hd.rt[0])}" cy="${f1(hd.rt[1])}" r="6" fill="#1D1305" stroke="#FF7734" stroke-width="2"/><rect x="${f1(hd.rz[0]-5)}" y="${f1(hd.rz[1]-5)}" width="10" height="10" rx="2.5" fill="#1D1305" stroke="#FF7734" stroke-width="2"/>`}
  if(PREV)h+=PREV;
  if(MARQ){const x=Math.min(MARQ[0],MARQ[2]),y=Math.min(MARQ[1],MARQ[3]);h+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.abs(MARQ[2]-MARQ[0]))}" height="${f1(Math.abs(MARQ[3]-MARQ[1]))}" fill="rgba(255,119,52,.08)" stroke="#FF7734" stroke-dasharray="4 3"/>`}
  if(ERASER)h+=`<circle cx="${f1(ERASER[0])}" cy="${f1(ERASER[1])}" r="10" fill="rgba(243,234,231,.12)" stroke="#F3EAE7" stroke-width="1"/>`;
  h+=peersSVG()+laserSVG();
  TOP.innerHTML=h;
}
function placeBadge(){
  if(S.view!=='americas'){BADGE.hidden=true;return}
  let n=0;SK.forEach(r=>{if(live(r)&&r.v==='sp'&&r.st!=='x')n++});
  if(!n){BADGE.hidden=true;return}
  const c=CITIES.find(x=>x.id==='sp');const s=A.sOf('sp');if(!s){BADGE.hidden=true;return}
  BADGE.hidden=false;BADGE.textContent=n+' sketch'+(n>1?'es':'')+' in São Paulo';BADGE.style.left=f1(s[0]+14)+'px';BADGE.style.top=f1(s[1]+12)+'px';BADGE.setAttribute('aria-label',`${n} sketches in São Paulo. Open the São Paulo map.`);
}
BADGE.onclick=()=>{A.setView('sp',()=>{A.fly(A.fitCam())})};

/* ---------- hit testing ---------- */
function hitTest(p,o={}){
  const tol=o.tol||10;const recs=viewRecs().reverse();
  if(C.sel.size===1&&!RO){const r=SK.get([...C.sel][0]);if(live(r)&&r.t==='zone'&&!r.pts&&r.v===S.view){const z=zoneGeom(r);if(dist(p,[z.c[0]+z.r,z.c[1]])<12)return {id:r.id,handle:true}}}
  if(!o.noHandles){const hd=handles();if(hd){if(dist(p,hd.rz)<11)return {id:hd.id,rz:true};if(dist(p,hd.rt)<11)return {id:hd.id,rt:true}}}
  for(const r of recs){if(!CARDT[r.t])continue;const b=cardBox(r.id);if(b&&p[0]>=b[0]-4&&p[0]<=b[2]+4&&p[1]>=b[1]-4&&p[1]<=b[3]+4)return {id:r.id}}
  if(o.atlas!==false){const pts=A.OV().pts;for(let i=pts.length-1;i>=0;i--){const q=pts[i];const s=toS(q.w);if(dist(p,s)<Math.max(13,q.r+6)){const id=q.g.dataset.id;if(id&&id[0]==='n'&&SK.has(id.slice(1)))return {id:id.slice(1)};return {atlas:id}}}}
  for(const r of recs){
    if(r.t==='arrow'){const g=arrowGeom(r);if(g&&polyD(p,g.S)<tol)return {id:r.id}}
    else if(r.t==='ink'){const o2=inkD(r);const P=o2.W.map(toS);if(polyD(p,P)<tol+r.w*cam().k/2)return {id:r.id}}}
  for(const r of recs){if(r.t!=='zone')continue;const z=zoneGeom(r);if(z.poly?polyD(p,z.poly.concat([z.poly[0]]))<tol:Math.abs(dist(p,z.c)-z.r)<tol)return {id:r.id,edge:true}}
  if(!o.edgeOnly)for(const r of recs){if(r.t!=='zone')continue;const z=zoneGeom(r);if(z.poly?inPoly(p,z.poly):dist(p,z.c)<z.r)return {id:r.id,inside:true}}
  return null;
}
function snapEnd(p,skip){
  const recs=viewRecs().reverse();
  for(const r of recs){if(r.id===skip||!CARDT[r.t])continue;const b=cardBox(r.id);if(b&&p[0]>=b[0]-14&&p[0]<=b[2]+14&&p[1]>=b[1]-14&&p[1]<=b[3]+14)return {ref:r.id}}
  const pts=A.OV().pts;let best=null,bd=24;pts.forEach(q=>{const d=dist(p,toS(q.w));if(d<bd){bd=d;best=q.g.dataset.id}});
  if(best){if(best[0]==='n'&&SK.has(best.slice(1)))return {ref:best.slice(1)};return {ref:best}}
  return {ll:sLL(p)};
}
const endName=e=>{if(!e)return '';if(e.ll)return 'a spot on the map';const s=SK.get(e.ref);if(s)return s.t==='pin'?(s.name||'a new pin'):s.t==='note'?'a note':KIND[s.t].toLowerCase();return ITEM[e.ref]?.name||A.CITY[e.ref]?.name||'a partner'};

/* ---------- pointer input ---------- */
const ptrs=new Map();let act=null,penSeen=false,spaceHeld=false,lastP=[0,0];
const xy=e=>{const R=A.R();return [e.clientX-R.left,e.clientY-R.top]};
let DRAFT=null;
function setCursorClass(){IN.className='cvin t-'+(C.cmode?'comment':C.tool)+(spaceHeld?' pan':'')}
IN.addEventListener('pointerdown',e=>{
  e.preventDefault();A.endIntro();if(document.activeElement!==IN)foc(IN);
  if(C.edit){finishEdit();}
  if(C.quick){closeQuick(true)}
  const p=xy(e);lastP=p;ptrs.set(e.pointerId,p);
  try{IN.setPointerCapture(e.pointerId)}catch(x){}
  if(C.cmode){act={k:'cpan',p0:p,cam0:{...cam()},moved:false};return}
  if(e.pointerType==='pen')penSeen=true;
  if(ptrs.size===2){cancelAct();const [a,b]=[...ptrs.values()];act={k:'pinch',d0:dist(a,b)||1,m0:[(a[0]+b[0])/2,(a[1]+b[1])/2],cam0:{...cam()}};stopFollow();return}
  if(ptrs.size>2)return;
  const tool=(spaceHeld||e.button===1)?'hand':C.tool;
  const touchPan=e.pointerType==='touch'&&tool==='select';
  if(tool==='hand'||(e.pointerType==='touch'&&penSeen&&tool!=='select')||(touchPan&&!hitTest(p))){act={k:'pan',p0:p,cam0:{...cam()},moved:false,tap:touchPan&&tool==='select'};IN.classList.add('grabbing');stopFollow();return}
  if(e.button===2)return;
  if(tool==='laser'){act={k:'laser'};laserAdd(p);return}
  if(RO&&tool!=='select')return;
  if(tool==='select'){
    const h=hitTest(p);
    if(h&&h.atlas){C.sel.clear();atlasPick(h.atlas);act={k:'none'};return}
    if(h&&h.handle){const r=SK.get(h.id);act={k:'radius',id:h.id,before:cp(r)};return}
    if(h&&h.rz){const r=SK.get(h.id);const b=boxOf(r);act={k:'resize',id:h.id,before:cp(r),anc:[b[0],b[1]],d0:Math.max(8,dist(p,[b[0],b[1]]))};return}
    if(h&&h.rt){const r=SK.get(h.id);const b=boxOf(r);const c=[(b[0]+b[2])/2,(b[1]+b[3])/2];act={k:'rotate',id:h.id,before:cp(r),c,a0:Math.atan2(p[1]-c[1],p[0]-c[0])};return}
    if(h&&h.id){
      const gid=SK.get(h.id)?.gid;
      if(e.shiftKey){if(C.sel.has(h.id)){C.sel.delete(h.id);if(gid)SK.forEach(r=>{if(r.gid===gid)C.sel.delete(r.id)})}else{C.sel.add(h.id);expandSel()}}else if(!C.sel.has(h.id)){C.sel.clear();C.sel.add(h.id);expandSel()}
      if(S.sel){S.sel=null;A.build()}
      refreshPanel();drawTop();if(RO){act={k:'none'};return}
      act={k:'move',p0:p,ids:[...C.sel],befores:[...C.sel].map(id=>cp(SK.get(id))),moved:false,dup:e.altKey};return}
    if(!e.shiftKey&&(C.sel.size||S.sel)){C.sel.clear();if(S.sel){S.sel=null;A.build()}refreshPanel()}
    act={k:'marq',p0:p,base:e.shiftKey?new Set(C.sel):new Set()};MARQ=[p[0],p[1],p[0],p[1]];drawTop();return}
  if(tool==='pin'){const r=base('pin',{ll:sLL(p),name:'',pt:'community',link:'',text:''});commit('add pin',[{before:null,after:r}]);selOnly(r.id);openQuick(r.id,true);setTool('select');return}
  if(tool==='note'){const r=base('note',{ll:sLL([p[0]-14,p[1]-14]),text:''});commit('add note',[{before:null,after:r}]);selOnly(r.id);setTool('select');requestAnimationFrame(()=>startEdit(r.id,true));return}
  if(tool==='text'){const r=base('text',{ll:sLL([p[0],p[1]+14]),text:''});commit('add text',[{before:null,after:r}]);selOnly(r.id);setTool('select');requestAnimationFrame(()=>startEdit(r.id,true));return}
  if(tool==='draw'){const pr=e.pointerType==='pen'&&e.pressure>0?e.pressure:.5;DRAFT={c:C.style.c,pts:[[p[0],p[1],pr]],w:SIZES[C.style.sz]/cam().k,t:performance.now(),d:'',id:newId(),sent:0};act={k:'draw'};draftUpdate();return}
  if(tool==='arrow'){act={k:'arrow',a:snapEnd(p),p0:p,p};return}
  if(tool==='zone'){act={k:'zone',p0:p,p,lasso:e.shiftKey,pts:[p]};return}
  if(tool==='eraser'){act={k:'erase',set:new Set(),last:p};eraseAt(p,p);return}
});
IN.addEventListener('pointermove',e=>{
  const p=xy(e);
  if(ptrs.has(e.pointerId))ptrs.set(e.pointerId,p);
  pubCursor(p);
  if(!act){hover(p);return}
  if(act.k==='pinch'){if(ptrs.size<2)return;const [a,b]=[...ptrs.values()];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];const [lo,hi]=A.limits();const k=Math.max(lo,Math.min(hi,act.cam0.k*dist(a,b)/act.d0));const wx=(act.m0[0]-act.cam0.x)/act.cam0.k,wy=(act.m0[1]-act.cam0.y)/act.cam0.k;A.setCam({k,x:m[0]-wx*k,y:m[1]-wy*k});return}
  if(act.k==='cpan'){const dx=p[0]-act.p0[0],dy=p[1]-act.p0[1];if(Math.abs(dx)+Math.abs(dy)>5)act.moved=true;if(act.moved)A.setCam({k:act.cam0.k,x:act.cam0.x+dx,y:act.cam0.y+dy});return}
  if(act.k==='resize'){const r=SK.get(act.id);if(!r)return;const sc=Math.max(.15,Math.min(8,dist(p,act.anc)/act.d0));scaleRec(r,act.before,sc,act.anc);INKC.delete(r.id);const c=CARD.get(r.id);if(c)c.key='';redraw();return}
  if(act.k==='rotate'){const r=SK.get(act.id);if(!r)return;let da=Math.atan2(p[1]-act.c[1],p[0]-act.c[0])-act.a0;if(e.shiftKey){const st=Math.PI/12;da=Math.round(da/st)*st}rotRec(r,act.before,da,act.c);INKC.delete(r.id);if(CARDT[r.t])placeSk();else redraw();return}
  if(act.k==='pan'){const dx=p[0]-act.p0[0],dy=p[1]-act.p0[1];if(Math.abs(dx)+Math.abs(dy)>4)act.moved=true;if(act.moved)A.setCam({k:act.cam0.k,x:act.cam0.x+dx,y:act.cam0.y+dy});return}
  if(act.k==='laser'){laserAdd(p);return}
  if(act.k==='move'){const dx=p[0]-act.p0[0],dy=p[1]-act.p0[1];if(!act.moved&&Math.abs(dx)+Math.abs(dy)<3)return;
    if(!act.moved&&act.dup){const ns=act.befores.map(b=>{const r=cp(b);r.id=newId();r.z=topZ()+1;r.at=Date.now();r.by=ME;r.st='idea';delete r.ai;return r});regroup(ns);commit('duplicate',ns.map(r=>({before:null,after:r})));C.sel=new Set(ns.map(r=>r.id));act.ids=ns.map(r=>r.id);act.befores=ns.map(cp)}
    act.moved=true;const k=cam().k;act.ids.forEach((id,i)=>{const b=act.befores[i];const r=SK.get(id);if(!r)return;Object.assign(r,shifted(b,dx/k,dy/k));INKC.delete(id)});redraw();return}
  if(act.k==='radius'){const r=SK.get(act.id);const z=zoneGeom(act.before);const scale=dist(p,z.c)/z.r;r.r=Math.max(20,act.before.r*scale);placeSk();return}
  if(act.k==='marq'){MARQ[2]=p[0];MARQ[3]=p[1];const x0=Math.min(MARQ[0],MARQ[2]),x1=Math.max(MARQ[0],MARQ[2]),y0=Math.min(MARQ[1],MARQ[3]),y1=Math.max(MARQ[1],MARQ[3]);C.sel=new Set(act.base);viewRecs().forEach(r=>{const b=boxOf(r);if(b&&b[0]<x1&&b[2]>x0&&b[1]<y1&&b[3]>y0)C.sel.add(r.id)});expandSel();drawTop();return}
  if(act.k==='draw'){const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];evs.forEach(ev=>{const q=xy(ev);const last=DRAFT.pts[DRAFT.pts.length-1];const now=ev.timeStamp||performance.now();const sp=dist(q,last)/Math.max(1,now-DRAFT.t);DRAFT.t=now;let pr;if(ev.pointerType==='pen'&&ev.pressure>0)pr=ev.pressure;else pr=Math.max(.25,Math.min(1,1-sp/3));pr=last[2]*.7+pr*.3;const sx=last[0]+(q[0]-last[0])*.65,sy=last[1]+(q[1]-last[1])*.65;if(dist([sx,sy],last)>.8)DRAFT.pts.push([sx,sy,pr])});draftUpdate();liveSend();return}
  if(act.k==='arrow'){act.p=p;const b=snapEnd(p,act.a.ref);const fake={id:'tmp',t:'arrow',v:S.view,a:act.a,b,hd:C.style.hd,st:'idea',c:C.style.c,sz:C.style.sz};const g=arrowGeom(fake);PREV=g?(()=>{const d=arrowD(g,7,C.style.hd);return `<path d="${d.body}" fill="none" stroke="${INK[C.style.c]}" stroke-width="${[1.6,2.4,3.6][C.style.sz]}" stroke-linecap="round"/><path d="${d.head}" fill="none" stroke="${INK[C.style.c]}" stroke-width="${[1.6,2.4,3.6][C.style.sz]}" stroke-linecap="round"/>`+(b.ref?`<circle cx="${f1(g.b[0])}" cy="${f1(g.b[1])}" r="5" fill="#FF7734"/>`:'')})():'';drawTop();return}
  if(act.k==='zone'){act.p=p;if(act.lasso||e.shiftKey){act.lasso=true;if(dist(p,act.pts[act.pts.length-1])>4)act.pts.push(p);PREV=`<path d="${catmull(act.pts,true)}" fill="url(#hatch${C.style.c})" stroke="${INK[C.style.c]}" stroke-width="1.6" stroke-dasharray="7 6"/>`}else{const r=dist(p,act.p0);PREV=`<path d="${circleD(act.p0[0],act.p0[1],r)}" fill="url(#hatch${C.style.c})" stroke="${INK[C.style.c]}" stroke-width="1.6" stroke-dasharray="7 6"/><text x="${f1(act.p0[0])}" y="${f1(act.p0[1]-r-8)}" text-anchor="middle" fill="${INK[C.style.c]}" style="font:600 12px var(--font)">${fmtKm(radiusM(act.p0,p))}</text>`}drawTop();return}
  if(act.k==='erase'){eraseAt(act.last,p);act.last=p;ERASER=p;drawTop();return}
});
function up(e){
  const p=ptrs.get(e.pointerId)||xy(e);ptrs.delete(e.pointerId);IN.classList.remove('grabbing');
  if(!act)return;const a=act;
  if(a.k==='pinch'){if(ptrs.size===0)act=null;return}
  act=null;
  if(a.k==='cpan'){if(!a.moved)commentAt(p);return}
  if(a.k==='resize'||a.k==='rotate'){const r=SK.get(a.id);if(r)commit(a.k==='resize'?'resize '+KIND[r.t].toLowerCase():'rotate '+KIND[r.t].toLowerCase(),[{before:a.before,after:cp(r)}]);refreshPanel();return}
  if(a.k==='pan'){if(!a.moved&&a.tap){const h=hitTest(p);if(h&&h.atlas){atlasPick(h.atlas)}else if(h&&h.id){selOnly(h.id)}else if(C.sel.size||S.sel){C.sel.clear();if(S.sel){S.sel=null;A.build()}refreshPanel();drawTop()}}return}
  if(a.k==='move'){if(a.moved){commit(a.ids.length>1?'move sketches':'move '+KIND[SK.get(a.ids[0]).t].toLowerCase(),a.ids.map((id,i)=>({before:a.befores[i],after:cp(SK.get(id))})));A.announce('Moved.')}return}
  if(a.k==='radius'){commit('resize zone',[{before:a.before,after:cp(SK.get(a.id))}]);refreshPanel();return}
  if(a.k==='marq'){MARQ=null;drawTop();refreshPanel();if(C.sel.size)A.announce(C.sel.size+' sketches selected.');return}
  if(a.k==='draw'){finishDraw();return}
  if(a.k==='arrow'){PREV=null;const b=snapEnd(a.p,a.a.ref);if(dist(a.p0,a.p)<12||(a.a.ref&&b.ref===a.a.ref)){drawTop();return}const r=base('arrow',{a:a.a,b,label:'',link:''});commit('add arrow',[{before:null,after:r}]);selOnly(r.id);setTool('select');A.announce(`Arrow from ${endName(r.a)} to ${endName(r.b)}.`);return}
  if(a.k==='zone'){PREV=null;let r;if(a.lasso&&a.pts.length>4){const pts=[];rdp(a.pts,2).forEach(q=>{const l=sLL(q);pts.push(l[0],l[1])});if(pts.length<6){drawTop();return}r=base('zone',{pts,name:'',purpose:'idea'})}else{const rr=dist(a.p0,a.p);if(rr<10){drawTop();return}r=base('zone',{ll:sLL(a.p0),r:Math.round(radiusM(a.p0,a.p)),name:'',purpose:'idea'})}commit('add zone',[{before:null,after:r}]);selOnly(r.id);setTool('select');A.announce('Zone added. Name it in the side panel.');if(!A.phone())setTimeout(()=>foc(pb.querySelector('[data-f=name]')),60);return}
  if(a.k==='erase'){ERASER=null;L.querySelectorAll('.erasing').forEach(e=>e.classList.remove('erasing'));gInk.querySelectorAll('.erasing').forEach(e=>e.classList.remove('erasing'));gZ.querySelectorAll('.erasing').forEach(e=>e.classList.remove('erasing'));if(a.set.size){commit(a.set.size>1?'erase sketches':'erase',[...a.set].map(id=>({before:cp(SK.get(id)),after:null})));A.announce(a.set.size+' sketch'+(a.set.size>1?'es':'')+' erased.')}drawTop();return}
}
IN.addEventListener('pointerup',up);IN.addEventListener('pointercancel',e=>{if(act&&act.k==='draw'){DRAFT=null;act=null;redraw()}up(e)});
IN.addEventListener('pointerleave',()=>{if(ROOM)pres({cur:null});if(!act&&ERASER){ERASER=null;drawTop()}});
IN.addEventListener('contextmenu',e=>e.preventDefault());
IN.addEventListener('wheel',e=>{stopFollow();A.wheel(e)},{passive:false});
IN.addEventListener('dblclick',e=>{const p=xy(e);const h=hitTest(p,{atlas:false});if(h&&h.id){const r=SK.get(h.id);if(RO)return;if(r.t==='note'&&r.col){commit('expand note',[{before:cp(r),after:Object.assign(cp(r),{col:false})}]);selOnly(r.id)}else if(r.t==='note'||r.t==='text'){selOnly(r.id);startEdit(r.id,false)}else if(r.t==='image'){selOnly(r.id);foc(pb.querySelector('[data-f=text]'))}else if(r.t==='pin'){selOnly(r.id);openQuick(r.id,false)}else if(r.t==='arrow'||r.t==='zone'){selOnly(r.id);const i=pb.querySelector(r.t==='arrow'?'[data-f=label]':'[data-f=name]');i&&i.focus()}return}A.dbl(e)});
function cancelAct(){if(act&&act.k==='draw'){DRAFT=null;redraw()}if(act&&act.k==='move'){act.ids.forEach((id,i)=>{SK.set(id,act.befores[i]);INKC.delete(id)});redraw()}if(act&&(act.k==='resize'||act.k==='rotate'||act.k==='radius')){SK.set(act.id,act.before);INKC.delete(act.id);const c=CARD.get(act.id);if(c)c.key='';redraw()}act=null;PREV=null;MARQ=null;drawTop()}
function hover(p){if(C.cmode)return;if(C.tool==='eraser'){ERASER=p;drawTop();return}if(C.tool!=='select'||spaceHeld)return;const h=hitTest(p,{atlas:true});IN.classList.toggle('over',!!(h&&h.id&&!RO))}
const radiusM=(a,b)=>km(sLL(a),sLL(b))*1000;
const fmtKm=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?1:0)+' km';
function shifted(b,dx,dy){const v=b.v;const mv=ll=>{const w=ll2w(v,ll);return w2ll(v,[w[0]+dx,w[1]+dy])};const o={};
  if(b.ll)o.ll=mv(b.ll);
  if(b.pts){const step=b.t==='ink'?3:2;const P=b.pts.slice();for(let i=0;i<P.length;i+=step){const m=mv([P[i],P[i+1]]);P[i]=m[0];P[i+1]=m[1]}o.pts=P}
  if(b.t==='arrow'){o.a=b.a.ll?{ll:mv(b.a.ll)}:b.a;o.b=b.b.ll?{ll:mv(b.b.ll)}:b.b}
  return o}
function mapPts(b,fn){const step=b.t==='ink'?3:2;const P=b.pts.slice();for(let i=0;i<P.length;i+=step){const w=fn(ll2w(b.v,[P[i],P[i+1]]));const l=w2ll(b.v,w);P[i]=l[0];P[i+1]=l[1]}return P}
function scaleRec(r,b,s,anc){
  const cl=(x,lo,hi)=>Math.round(Math.max(lo,Math.min(hi,x))*10)/10;
  if(r.t==='note')r.nw=cl((b.nw||176)*s,100,480);
  else if(r.t==='text')r.fs=cl((b.fs||(b.hd?[21,28,42]:[14,18,28])[b.sz])*s,10,160);
  else if(r.t==='image')r.w=cl(b.w*s,40,1200);
  else if(b.pts){const aw=toW(anc);r.pts=mapPts(b,w=>[aw[0]+(w[0]-aw[0])*s,aw[1]+(w[1]-aw[1])*s]);if(r.t==='ink')r.w=b.w*s}
}
function rotRec(r,b,da,c){
  if(CARDT[r.t]){let d=((b.rot||0)+da*180/Math.PI)%360;if(d>180)d-=360;if(d<-180)d+=360;r.rot=Math.round(d*10)/10;if(!r.rot)delete r.rot;return}
  if(b.pts){const cw=toW(c);const co=Math.cos(da),si=Math.sin(da);r.pts=mapPts(b,w=>{const x=w[0]-cw[0],y=w[1]-cw[1];return [cw[0]+x*co-y*si,cw[1]+x*si+y*co]})}
}
function eraseAt(a,b){const n=Math.max(1,Math.ceil(dist(a,b)/5));for(let i=0;i<=n;i++){const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];const h=hitTest(p,{atlas:false,edgeOnly:true,tol:10});if(h&&h.id&&!act.set.has(h.id)){act.set.add(h.id);const c=CARD.get(h.id);if(c)c.el.classList.add('erasing');gInk.querySelector(`[data-id="${h.id}"]`)?.classList.add('erasing');ZG.get(h.id)?.classList.add('erasing')}}}
function draftUpdate(){if(!DRAFT)return;const W=DRAFT.pts.map(q=>{const w=toW(q);return [w[0],w[1],q[2]]});DRAFT.d=inkPath(W,DRAFT.w);let el=gInk.querySelector('.draft');if(!el)el=mk('path',{class:'draft',fill:INK[DRAFT.c]},gInk);el.setAttribute('d',DRAFT.d)}
function finishDraw(){const d=DRAFT;DRAFT=null;if(!d)return;let P=d.pts;let eps=.6;let s=rdp(P,eps);while(s.length>150&&eps<40){eps*=1.6;s=rdp(P,eps)}const pts=[];s.forEach(q=>{const l=sLL(q);pts.push(l[0],l[1],Math.round(q[2]*100)/100)});const r=base('ink',{id:d.id,pts,w:d.w});liveSend(true);commit('draw',[{before:null,after:r}]);}
function expandSel(){const g=new Set();C.sel.forEach(id=>{const r=SK.get(id);if(r&&r.gid)g.add(r.gid)});if(!g.size)return;SK.forEach(r=>{if(live(r)&&r.gid&&g.has(r.gid)&&r.v===S.view)C.sel.add(r.id)})}
const newGid=()=>'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6).replace(/[^a-z0-9]/g,'0');
function group(){if(RO)return;const ids=[...C.sel].filter(id=>live(SK.get(id)));if(ids.length<2){A.announce('Select two or more sketches to group them.');return}const gid=newGid();commit('group',ids.map(id=>{const r=SK.get(id);return {before:cp(r),after:Object.assign(cp(r),{gid})}}));A.announce(ids.length+' sketches grouped. They now move together.');refreshPanel()}
function ungroup(){if(RO)return;const ids=[...C.sel].filter(id=>{const r=SK.get(id);return live(r)&&r.gid});if(!ids.length)return;commit('ungroup',ids.map(id=>{const r=SK.get(id);const a=cp(r);delete a.gid;return {before:cp(r),after:a}}));A.announce('Ungrouped.');refreshPanel()}
function regroup(list){const m={};list.forEach(r=>{if(r.gid){m[r.gid]=m[r.gid]||newGid();r.gid=m[r.gid]}})}
function selOnly(id){C.sel.clear();C.sel.add(id);expandSel();if(S.sel){S.sel=null;A.build()}refreshPanel();drawTop()}
function atlasPick(id){C.sel.clear();S.sel=id;A.build();refreshPanel();drawTop();const it=ITEM[id]||A.CITY[id];if(it)A.announce(it.name+' selected.')}

/* ---------- editing notes and text ---------- */
function startEdit(id,created){
  const r=SK.get(id);const c=CARD.get(id);if(!r||!c||RO)return;
  C.edit={id,created,before:cp(r)};
  c.el.classList.add('editing');const host=r.t==='note'?c.el.querySelector('.skn'):c.el.querySelector('.skt');
  const tx=host.querySelector('.tx');const ta=document.createElement('textarea');ta.value=r.text||'';ta.rows=1;ta.setAttribute('aria-label',r.t==='note'?'Note text':'Text');ta.placeholder=r.t==='note'?'Write a note':'Label';
  if(tx)tx.replaceWith(ta);else{host.textContent='';host.append(ta)}
  if(r.t==='note'&&DICT){const m=document.createElement('button');m.type='button';m.className='mic';m.innerHTML=ICON.mic;m.setAttribute('aria-label','Dictate');m.onpointerdown=ev=>ev.preventDefault();m.onclick=()=>toggleDict(ta,m);host.append(m)}
  const fit=()=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px';if(r.t==='text'){ta.style.width='0';ta.style.width=Math.max(180,ta.scrollWidth+8)+'px'}c.w=c.el.offsetWidth;c.h=c.el.offsetHeight;drawTop();placeSk()};
  ta.addEventListener('input',()=>{r.text=ta.value.slice(0,r.t==='note'?1000:200);fit()});
  ta.addEventListener('keydown',ev=>{if(ev.key==='Escape'||(ev.key==='Enter'&&(r.t==='text'||ev.ctrlKey||ev.metaKey))){ev.preventDefault();ev.stopPropagation();finishEdit()}});
  ta.addEventListener('blur',()=>setTimeout(()=>{if(C.edit&&C.edit.id===id&&!C.dict)finishEdit()},80));
  fit();foc(ta);ta.setSelectionRange(ta.value.length,ta.value.length);
}
function finishEdit(){
  const e=C.edit;if(!e)return;C.edit=null;stopDict();
  const r=SK.get(e.id);const c=CARD.get(e.id);if(c){c.el.remove();CARD.delete(e.id)}
  if(!r){redraw();return}
  r.text=(r.text||'').replace(/\s+$/,'');
  if(!r.text.trim()){
    if(e.created){const u=UNDO[UNDO.length-1];if(u&&u.changes.length===1&&u.changes[0].after&&u.changes[0].after.id===e.id)UNDO.pop();put({...e.before,del:true});C.sel.delete(e.id);syncBar();refreshPanel();return}
    commit('delete '+r.t,[{before:e.before,after:null}]);C.sel.delete(e.id);return}
  if(e.created){const u=UNDO[UNDO.length-1];if(u&&u.changes[0]&&u.changes[0].after&&u.changes[0].after.id===e.id){u.changes[0].after=cp(r);put(cp(r));return}}
  if(!commit('edit '+r.t,[{before:e.before,after:cp(r)}]))redraw();
  A.announce((r.t==='note'?'Note':'Text')+' saved'+(r.v==='sp'&&r.ll?' near '+(distOf(r.ll)||'São Paulo'):'')+'.');
}
/* dictation */
let dictTA=null,dictBase='',dictBtn=null;
function toggleDict(ta,btn){if(C.dict){stopDict();return}if(!DICT)return;dictTA=ta;dictBtn=btn;dictBase=ta.value?ta.value.replace(/\s*$/,' '):'';C.dict=true;btn&&btn.classList.add('on');try{DICT.start().catch(err=>{C.dict=false;btn&&btn.classList.remove('on');if(err&&err.code==='not_granted')DICT=null})}catch(err){C.dict=false}}
function stopDict(){if(!C.dict)return;C.dict=false;dictBtn&&dictBtn.classList.remove('on');try{DICT&&DICT.stop()}catch(e){}}

/* ---------- pin quick card ---------- */
const norm=x=>(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function dups(name,skip){const n=norm(name);if(n.length<3)return [];const o=[];ITEMS.forEach(i=>{if(i.cv===skip)return;const m=norm(i.name);if(m===n||(n.length>4&&(m.includes(n)||n.includes(m))))o.push({atlas:i.id,name:i.name,st:STL[i.st]})});SK.forEach(r=>{if(live(r)&&r.t==='pin'&&r.id!==skip&&r.st==='idea'){const m=norm(r.name);if(m&&(m===n||(n.length>4&&(m.includes(n)||n.includes(m)))))o.push({pin:r.id,name:r.name,st:'idea on the canvas'})}});return o.slice(0,3)}
const dupHTML=d=>d.length?'Already here: '+d.map(x=>`<b>${esc(x.name)}</b> (${esc(x.st)}) <button type="button" data-use="${x.atlas?'a:'+x.atlas:'p:'+x.pin}">Use this instead</button>`).join('; '):'';
function openQuick(id,created){
  const r=SK.get(id);if(!r)return;C.quick={id,created,pt:r.pt};
  Q.innerHTML=`<label>Name<input name="n" autocomplete="off" placeholder="Venue, community or creator" value="${esc(r.name)}"></label><div class="dup" aria-live="polite"></div><div class="ty" role="group" aria-label="Type">${Object.keys(TYPE).map(t=>`<button type="button" data-qt="${t}" aria-pressed="${r.pt===t}">${TYPE[t]}</button>`).join('')}</div><label>Link<input name="l" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(r.link)}"></label><div class="qa"><button type="submit" class="btn hot">Save</button><button type="button" class="btn" data-q="x">Cancel</button></div><p class="note" style="margin:0">Saved as an idea. Make it real from the side panel.</p>`;
  Q.hidden=false;placeQuick();const n=Q.querySelector('[name=n]');setTimeout(()=>{if(C.quick&&C.quick.id===id){foc(n);n.select()}},0);Q.querySelector('.dup').innerHTML=dupHTML(dups(r.name,id));
}
function placeQuick(){if(!C.quick||Q.hidden)return;const r=SK.get(C.quick.id);if(!live(r)){C.quick=null;Q.hidden=true;return}const s=llS(r.v,r.ll);const W=A.W(),H=A.H();const w=Q.offsetWidth||270,h=Q.offsetHeight||230;let x=s[0]+22,y=s[1]-30;if(x+w>W-8)x=s[0]-22-w;if(x<8)x=8;if(y+h>H-8)y=H-8-h;if(y<8)y=8;Q.style.left=x+'px';Q.style.top=y+'px'}
function closeQuick(save){
  const q=C.quick;if(!q)return;C.quick=null;const n=Q.querySelector('[name=n]'),l=Q.querySelector('[name=l]');Q.hidden=true;const r=SK.get(q.id);if(!live(r))return;
  let name=r.name,link=r.link,pt=r.pt;if(save&&n){name=n.value.trim().slice(0,80);link=l.value.trim().slice(0,300);pt=q.pt}
  if(q.created){const u=UNDO[UNDO.length-1];const last=u&&u.changes.length===1&&u.changes[0].after&&u.changes[0].after.id===q.id;
    if(!save||!name){if(last)UNDO.pop();put({...cp(r),del:true});C.sel.delete(q.id);syncBar();refreshPanel();return}
    const after={...cp(r),name,link,pt};if(last)u.changes[0].after=cp(after);put(after);A.announce(`Pin added: ${name}. Make it real from the side panel.`);foc(IN);return}
  if(save)commit('edit pin',[{before:cp(r),after:{...cp(r),name:name||r.name,link,pt}}]);
  foc(IN);
}
Q.addEventListener('submit',e=>{e.preventDefault();closeQuick(true)});
Q.addEventListener('click',e=>{const t=e.target.closest('[data-qt]');if(t&&C.quick){C.quick.pt=t.dataset.qt;Q.querySelectorAll('[data-qt]').forEach(b=>b.setAttribute('aria-pressed',b===t));return}
  if(e.target.closest('[data-q=x]')){closeQuick(false);return}
  const u=e.target.closest('[data-use]');if(u&&C.quick)useInstead(C.quick.id,u.dataset.use,true)});
Q.addEventListener('input',e=>{if(e.target.name==='n'&&C.quick){Q.querySelector('.dup').innerHTML=dupHTML(dups(e.target.value,C.quick.id))}});
Q.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const q=C.quick;closeQuick(!(q&&q.created&&!Q.querySelector('[name=n]').value.trim()))}});
function useInstead(pinId,target,fromQuick){
  const r=SK.get(pinId);if(!r)return;if(fromQuick){C.quick=null;Q.hidden=true}
  const b=cp(r);commit('merge pin',[{before:b,after:null}]);C.sel.clear();
  if(target.startsWith('a:')){const id=target.slice(2);A.announce('Using '+(ITEM[id]?.name||'the existing partner')+'.');atlasPick(id)}else{selOnly(target.slice(2))}
}

/* ---------- tools, style, toolbar ---------- */
function setTool(t){if(t==='image'){pickImage();return}if(RO&&!['select','hand','laser'].includes(t))return;C.tool=t;if(t!=='select'&&C.edit)finishEdit();setCursorClass();syncBar();syncStyle();if(t==='laser'&&S.presenting)IN.hidden=false}
function syncBar(){
  if(!C.canvas&&!S.presenting)return;
  BAR.querySelectorAll('[data-tool]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.tool===C.tool);b.disabled=(RO&&!['select','hand','laser'].includes(b.dataset.tool))||(b.dataset.tool==='image'&&!ASSETS)});const ib=BAR.querySelector('[data-tool=image]');if(ib)ib.dataset.tip=ASSETS?TIP.image:'Images need edit access to the Atlas';
  const u=BAR.querySelector('[data-a=undo]'),r=BAR.querySelector('[data-a=redo]');if(u){u.disabled=!UNDO.length||RO;r.disabled=!REDO.length||RO}
}
BAR.innerHTML=TOOLS.map(([id,k,n])=>`<button type="button" data-tool="${id}" class="${PRIMARY.includes(id)?'':'x'}" aria-label="${n}" aria-keyshortcuts="${k}" data-tip="${esc(TIP[id])}" aria-pressed="false">${ICON[id]}<span class="k">${k}</span></button>`).join('')+`<button type="button" class="more" data-a="more" aria-label="More tools" aria-expanded="false">${ICON.more}</button><hr><button type="button" class="x" data-a="undo" aria-label="Undo" data-tip="Undo · Ctrl Z">${ICON.undo}</button><button type="button" class="x" data-a="redo" aria-label="Redo" data-tip="Redo · Shift Ctrl Z">${ICON.redo}</button>`;
BAR.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault()});
BAR.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tool){setTool(b.dataset.tool);if(BAR.classList.contains('open')&&A.phone()){BAR.classList.remove('open');BAR.querySelector('[data-a=more]').setAttribute('aria-expanded','false')}return}
  if(b.dataset.a==='undo')undo();if(b.dataset.a==='redo')redo();if(b.dataset.a==='more'){const o=BAR.classList.toggle('open');b.setAttribute('aria-expanded',o)}});
function styleTargets(){return [...C.sel].map(id=>SK.get(id)).filter(r=>live(r)&&r.t!=='pin')}
function syncStyle(){
  const sel=styleTargets();const show=(C.canvas&&!RO)&&(['draw','note','text','arrow','zone'].includes(C.tool)||(C.tool==='select'&&sel.length>0));
  STY.hidden=!show;if(!show)return;
  const noteMode=C.tool==='note'||(C.tool==='select'&&sel.length&&sel.every(r=>r.t==='note'));
  const cur=sel.length?sel[0]:null;const c=cur?cur.c:C.style.c,sz=cur?cur.sz:C.style.sz,hd=cur?cur.hd:C.style.hd;
  STY.innerHTML=`<div class="sw" role="group" aria-label="Color">${(noteMode?NOTE:INK).map((col,i)=>`<button type="button" data-sc="${i}" style="background:${col}" aria-pressed="${c===i}" aria-label="${noteMode?NNAME[i]:INAME[i]}" title="${noteMode?NNAME[i]:INAME[i]}">${noteMode?NICON[i]:''}</button>`).join('')}</div>${noteMode?'':`<div class="sz" role="group" aria-label="Size">${['S','M','L'].map((s,i)=>`<button type="button" data-ss="${i}" aria-pressed="${sz===i}" aria-label="Size ${s}">${s}</button>`).join('')}</div>`}<button type="button" class="hd" data-sh aria-pressed="${hd}">Hand-drawn</button>`;
}
STY.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault()});
STY.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const sel=styleTargets();const patch={};
  if(b.dataset.sc!==undefined)patch.c=+b.dataset.sc;if(b.dataset.ss!==undefined)patch.sz=+b.dataset.ss;if(b.dataset.sh!==undefined){const cur=sel.length?sel[0].hd:C.style.hd;patch.hd=!cur}
  Object.assign(C.style,patch);saveUI();
  if(sel.length&&!(C.tool!=='select'&&!sel.length))commit('restyle',sel.map(r=>({before:cp(r),after:Object.assign(cp(r),patch)})));
  syncStyle()});

/* ---------- keyboard ---------- */
function key(e,typing){
  if(typing)return false;
  const k=e.key,lk=k.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&lk==='z'){e.preventDefault();if(!RO)(e.shiftKey?redo:undo)();return true}
  if(mod&&lk==='y'){e.preventDefault();if(!RO)redo();return true}
  if(mod&&lk==='a'){e.preventDefault();C.sel=new Set(viewRecs().filter(r=>!C.mine||r.by===ME).map(r=>r.id));drawTop();refreshPanel();syncStyle();A.announce(C.sel.size+' sketches selected.');return true}
  if(mod&&lk==='d'){e.preventDefault();duplicate();return true}
  if(mod&&lk==='g'){e.preventDefault();e.shiftKey?ungroup():group();return true}
  if(mod||e.altKey)return false;
  const ae=document.activeElement;const onCanvas=!ae||ae===document.body||ae===IN;
  if(k===' '&&onCanvas){e.preventDefault();if(!spaceHeld){spaceHeld=true;setCursorClass()}return true}
  if((k==='Delete'||k==='Backspace')&&C.sel.size&&!RO){e.preventDefault();delSel();return true}
  if(k==='Escape'){if(act){cancelAct();return true}if(C.sel.size||S.sel){C.sel.clear();if(S.sel){S.sel=null;A.build()}refreshPanel();drawTop();syncStyle();return true}if(C.tool!=='select'){setTool('select');return true}return false}
  if(k==='Enter'&&onCanvas){
    if(C.sel.size===1&&!RO){const r=SK.get([...C.sel][0]);if(r.t==='note'&&r.col){e.preventDefault();commit('expand note',[{before:cp(r),after:Object.assign(cp(r),{col:false})}]);return true}if(r.t==='note'||r.t==='text'){e.preventDefault();startEdit(r.id,false);return true}const mr=pb.querySelector('[data-cv=real],[data-f=purpose]');if(mr){e.preventDefault();mr.focus();return true}}
    if(!C.sel.size&&['pin','note','text'].includes(C.tool)&&!RO){e.preventDefault();createAtCenter(C.tool);return true}return false}
  if((k==='['||k===']')&&C.sel.size&&!RO){e.preventDefault();order(k===']'?1:-1);return true}
  if(k.startsWith('Arrow')&&C.sel.size&&!RO&&onCanvas){e.preventDefault();const s=e.shiftKey?10:1;const d={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[k];const kk=cam().k;commit('nudge',[...C.sel].map(id=>{const r=SK.get(id);return {before:cp(r),after:Object.assign(cp(r),shifted(r,d[0]/kk,d[1]/kk))}}));return true}
  const t=TOOLS.find(x=>x[1].toLowerCase()===lk);if(t){e.preventDefault();setTool(t[0]);return true}
  return false;
}
document.addEventListener('keyup',e=>{if(e.key===' '&&spaceHeld){spaceHeld=false;setCursorClass()}});
function createAtCenter(t){const p=[A.W()/2,A.H()/2];if(t==='pin'){const r=base('pin',{ll:sLL(p),name:'',pt:'community',link:'',text:''});commit('add pin',[{before:null,after:r}]);selOnly(r.id);openQuick(r.id,true)}else{const r=base(t,{ll:sLL(t==='note'?[p[0]-88,p[1]-30]:p),text:''});commit('add '+t,[{before:null,after:r}]);selOnly(r.id);requestAnimationFrame(()=>startEdit(r.id,true))}setTool('select')}
function delSel(){const ids=[...C.sel].filter(id=>live(SK.get(id)));if(!ids.length)return;commit(ids.length>1?'delete sketches':'delete '+KIND[SK.get(ids[0]).t].toLowerCase(),ids.map(id=>({before:cp(SK.get(id)),after:null})));C.sel.clear();A.announce(ids.length+' deleted. Press Ctrl Z to undo.');refreshPanel();drawTop();syncStyle()}
function duplicate(){if(RO||!C.sel.size)return;const off=24/cam().k;const ns=[...C.sel].map(id=>{const b=SK.get(id);const r=Object.assign(cp(b),shifted(b,off,off));r.id=newId();r.z=topZ()+1;r.at=Date.now();r.by=ME;r.st='idea';delete r.ai;return r});regroup(ns);ns.forEach((r,i)=>r.z+=i);commit('duplicate',ns.map(r=>({before:null,after:r})));C.sel=new Set(ns.map(r=>r.id));refreshPanel();drawTop()}
function order(dir){const all=viewRecs(true);const ids=[...C.sel];const mx=Math.max(...all.map(r=>r.z)),mn=Math.min(...all.map(r=>r.z));commit(dir>0?'bring forward':'send back',ids.map((id,i)=>{const r=SK.get(id);return {before:cp(r),after:Object.assign(cp(r),{z:dir>0?mx+1+i:mn-1-i})}}))}

/* ---------- paste ---------- */
document.addEventListener('paste',e=>{
  if(!C.canvas||RO||S.presenting)return;const ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  const p=lastP[0]?lastP:[A.W()/2,A.H()/2];
  const img=[...(e.clipboardData&&e.clipboardData.files||[])].find(f=>/^image\/(png|jpeg|gif|webp)$/.test(f.type));if(img){e.preventDefault();addImage(img,p);return}
  const t=(e.clipboardData&&e.clipboardData.getData('text/plain')||'').trim();if(!t)return;e.preventDefault();
  if(/^https:\/\/\S+$/i.test(t)&&t.length<300){let host='';try{host=new URL(t).hostname.replace(/^www\./,'')}catch(x){}const r=base('pin',{ll:sLL(p),name:host.slice(0,80)||'Link',pt:'community',link:t,text:''});commit('paste link',[{before:null,after:r}]);selOnly(r.id);openQuick(r.id,false);A.announce('Link pin added.')}
  else{const r=base('note',{ll:sLL(p),text:t.slice(0,1000)});commit('paste note',[{before:null,after:r}]);selOnly(r.id);A.announce('Note added from the clipboard.')}
});

/* ---------- images ---------- */
let ASSETS=null;
const FI=Object.assign(document.createElement('input'),{type:'file',accept:'image/png,image/jpeg,image/gif,image/webp',hidden:true});FI.setAttribute('aria-hidden','true');stage.append(FI);
FI.addEventListener('change',()=>{const f=FI.files&&FI.files[0];if(f)addImage(f,[A.W()/2,A.H()/2])});
function pickImage(){if(!C.canvas)return;if(!ASSETS||RO){C.ai='Adding images needs edit access to the Atlas.';refreshPanel();return}FI.value='';FI.click()}
function imgSize(file){return new Promise(res=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>{res([im.naturalWidth||4,im.naturalHeight||3]);URL.revokeObjectURL(u)};im.onerror=()=>{res([4,3]);URL.revokeObjectURL(u)};im.src=u})}
async function addImage(file,p){
  if(!C.canvas)return;if(!ASSETS||RO){C.ai='Adding images needs edit access to the Atlas.';refreshPanel();return}
  if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)){C.ai='Use a PNG, JPEG, GIF or WebP image.';refreshPanel();return}
  if(file.size>32*1024*1024){C.ai='That image is over 32 MB. Try a smaller one.';refreshPanel();return}
  const [iw,ih]=await imgSize(file);const ar=Math.max(.05,Math.min(20,ih/iw));const w=Math.round(Math.min(280,Math.max(140,iw/4)));
  const ll=sLL([p[0]-w/2,p[1]-w*ar/2]);const v=S.view;
  C.ai='Uploading the image…';refreshPanel();
  try{const res=await ASSETS.upload(file,{type:file.type});if(!/^[A-Za-z0-9_-]{8,64}$/.test(res.id||''))throw {code:'upstream_error'};
    const r=Object.assign(base('image',{ll,aid:res.id,w,ar,text:''}),{v});commit('add image',[{before:null,after:r}]);C.ai='';if(S.view===v)selOnly(r.id);A.announce('Image added. Give it a caption in the side panel.')}
  catch(e){const c=e&&e.code;C.ai=c==='too_large'?'That image is too large.':c==='unsupported_type'?(e.message||'That file type is not supported.'):c==='quota_or_state'?'The Atlas is out of space for images.':c==='rate_limited'?'Too many uploads at once; try again in a moment.':(c==='not_granted'||c==='capability_disabled'||c==='capability_removed')?'Adding images is not available here.':'The image could not be uploaded.';if(c==='not_granted'||c==='capability_disabled'||c==='capability_removed')ASSETS=null}
  refreshPanel();syncBar();
}
stage.addEventListener('dragover',e=>{if(!C.canvas||RO||!ASSETS)return;if(![...(e.dataTransfer&&e.dataTransfer.types||[])].includes('Files'))return;e.preventDefault();e.dataTransfer.dropEffect='copy';stage.classList.add('dropping')});
stage.addEventListener('dragleave',e=>{if(!stage.contains(e.relatedTarget))stage.classList.remove('dropping')});
stage.addEventListener('drop',e=>{stage.classList.remove('dropping');if(!C.canvas||RO||!ASSETS)return;const f=[...(e.dataTransfer&&e.dataTransfer.files||[])].find(f=>/^image\//.test(f.type));if(!f)return;e.preventDefault();addImage(f,xy(e))});

/* ---------- comments: threads pinned to sketches, partners and map spots ---------- */
let CM=null,CA=null,THREADS=[];
function anchorAt(p){
  const h=hitTest(p,{noHandles:true});
  if(h&&h.id){const r=SK.get(h.id);return {anchor:'sk:'+r.id,label:(KIND[r.t]+': '+labelOf(r)).slice(0,120),detail:`A ${KIND[r.t].toLowerCase()} on the ${r.v==='sp'?'São Paulo':'Americas'} canvas${r.ll&&r.v==='sp'?', near '+(distOf(r.ll)||'São Paulo'):''}.`}}
  if(h&&h.atlas){const it=ITEM[h.atlas]||A.CITY[h.atlas];return {anchor:'pt:'+h.atlas,label:(it?it.name:'Partner').slice(0,120),detail:it&&ITEM[h.atlas]?`${tl(it)} in the Atlas, ${STL[it.st]}.`:'A city in the Atlas.'}}
  const ll=sLL(p);const where=S.view==='sp'?(distOf(ll)||'São Paulo'):'the Americas map';return {anchor:`ll:${S.view}:${ll[0].toFixed(5)},${ll[1].toFixed(5)}`,label:('Map spot · '+where).slice(0,120),detail:`A spot on the ${S.view==='sp'?'São Paulo':'Americas'} map at ${ll[0].toFixed(4)}, ${ll[1].toFixed(4)}.`};
}
function anchorPos(a){
  if(typeof a!=='string')return null;
  if(a.startsWith('sk:')){if(document.body.classList.contains('sk-off'))return null;const r=SK.get(a.slice(3));if(!live(r)||r.v!==S.view||C.hidden.has(r.id))return null;const b=boxOf(r);return b?[b[2],b[1]]:null}
  if(a.startsWith('pt:')){const s=A.sOf(a.slice(3));return s?[s[0]+8,s[1]-8]:null}
  const m=/^ll:(sp|americas):(-?[\d.]+),(-?[\d.]+)$/.exec(a);if(m&&m[1]===S.view){const l=LLv([+m[2],+m[3]]);return l?llS(S.view,l):null}
  return null;
}
const docPt=p=>{const R=A.R();return {x:R.left+p[0]+scrollX,y:R.top+p[1]+scrollY}};
function placeComments(){
  if(!CA)return;const map={};const W=A.W(),H=A.H();
  THREADS.forEach(t=>{const p=anchorPos(t.anchor);map[t.id]=p&&p[0]>=-4&&p[1]>=-4&&p[0]<=W+4&&p[1]<=H+4?docPt(p):null});
  if(C.composing&&C.composeAt){const p=anchorPos(C.composeAt);map.composer=p?docPt(p):null}
  try{CA.placed(map)}catch(e){}
}
function commentAt(p){if(!CA)return;const an=anchorAt(p);C.composeAt=an.anchor;CA.compose(an.anchor,docPt(anchorPos(an.anchor)||p),{label:an.label,detail:an.detail}).catch(()=>{})}
function commentOn(anchor,label,detail){if(!CA)return;const p=anchorPos(anchor)||[A.W()/2,A.H()/2];C.composeAt=anchor;CA.compose(anchor,docPt(p),{label:label.slice(0,120),detail}).catch(()=>{})}
function revealAnchor(a){
  if(typeof a!=='string')return;
  if(a.startsWith('sk:')){const r=SK.get(a.slice(3));if(!live(r))return;const go=()=>{if(C.canvas)selOnly(r.id);focusOn(r)};r.v===S.view?go():A.setView(r.v,go);return}
  if(a.startsWith('pt:')){const id=a.slice(3);if(ITEM[id]||A.CITY[id]){if(C.canvas){const it=ITEM[id];const v=it&&it.city==='sp'&&it.ll?'sp':'americas';const f=()=>{atlasPick(id);const w=A.wOf(id);if(w){const c=cam();A.fly({k:c.k,x:A.W()/2-w[0]*c.k,y:A.H()/2-w[1]*c.k},450)}};v===S.view?f():A.setView(v,f)}else A.go(id)}return}
  const m=/^ll:(sp|americas):(-?[\d.]+),(-?[\d.]+)$/.exec(a);if(m){const l=LLv([+m[2],+m[3]]);if(!l)return;const f=()=>{const w=ll2w(m[1],l);const c=cam();A.fly({k:c.k,x:A.W()/2-w[0]*c.k,y:A.H()/2-w[1]*c.k},450)};m[1]===S.view?f():A.setView(m[1],f)}
}
A.panelEl.addEventListener('click',e=>{if(!C.cmode||!CA)return;const el=e.target.closest('#pbody *');if(!el)return;e.preventDefault();e.stopPropagation();try{const [anchor,at]=CA.domAnchor(el,e);C.composeAt=null;CA.compose(anchor,at,{label:(el.textContent||'Side panel').trim().slice(0,100)}).catch(()=>{})}catch(x){}},true);

/* ---------- side panel ---------- */
const typeIcon=t=>({pin:ICON.pin,note:ICON.note,ink:ICON.draw,arrow:ICON.arrow,zone:ICON.zone,text:ICON.text,image:ICON.image})[t];
function labelOf(r){if(r.t==='pin')return r.name||'New pin';if(r.t==='note'||r.t==='text')return (r.text||'').split('\n')[0].slice(0,60)||'Empty '+r.t;if(r.t==='zone')return r.name||'Unnamed zone';if(r.t==='arrow')return r.label||`${endName(r.a)} → ${endName(r.b)}`;if(r.t==='image')return r.text||'Image';return 'Ink stroke'}
function stt(st){return `<span class="stt ${st==='idea'?'':st}"><i></i>${SST[st]}</span>`}
function nearestItem(r){const s=cardBox(r.id);if(!s)return null;const c=[s[0],s[1]];let best=null,bd=90;A.OV().pts.forEach(q=>{const d=dist(c,toS(q.w));if(d<bd){bd=d;best=q.g.dataset.id}});return best}
function insideZone(r){return ITEMS.filter(i=>i.ll&&(r.v==='americas'||i.city==='sp')&&zoneInsideLL(r,i.ll))}
function panelHTML(){
  const v=S.view;const place=v==='sp'?'São Paulo':'Americas';
  const all=viewRecs(true);const sel=[...C.sel].map(id=>SK.get(id)).filter(r=>live(r)&&r.v===v);
  let h=`<div class="cvp"><p class="eb">Canvas · ${place}</p>`;
  if(sel.length===1)h+=selHTML(sel[0]);
  else if(sel.length>1){const notes=sel.filter(r=>r.t==='note');h+=`<h2>${sel.length} sketches selected</h2><p class="lead">${esc(Object.entries(sel.reduce((a,r)=>(a[KIND[r.t]]=(a[KIND[r.t]]||0)+1,a),{})).map(([k,n])=>n+' '+k.toLowerCase()+(n>1?'s':'')).join(', '))}</p>${sel.every(r=>r.gid&&r.gid===sel[0].gid)?'<p class="note">These sketches are grouped: they select and move together.</p>':''}${RO?'':`<div class="acts">${sel.every(r=>r.gid&&r.gid===sel[0].gid)?'<button class="btn" data-cv="ungroup">Ungroup</button>':'<button class="btn hot" data-cv="group">Group</button>'}${sel.some(r=>r.gid)&&!sel.every(r=>r.gid&&r.gid===sel[0].gid)?'<button class="btn" data-cv="ungroup">Ungroup</button>':''}<button class="btn" data-cv="dup">Duplicate</button><button class="btn" data-cv="del">Delete</button></div>`}${notes.length&&SAMPLE&&!RO?aiBox('notes',notes.length):''}`}
  else{
    const at=S.sel&&(ITEM[S.sel]||A.CITY[S.sel]);
    if(at){const it=ITEM[S.sel];h+=`<h2>${esc(at.name)}</h2>${it?`<span class="stt ${it.st==='v'?'v':it.st==='c'?'':'c'}"><i></i>${esc(STL[it.st])}</span><p class="note">${esc(tl(it))}${it.city?' · '+esc(cityName(it.city)):''}</p>`:'<p class="note">City</p>'}${RO?'':`<div class="acts"><button class="btn hot" data-cv="noteat">Add a note here</button><button class="btn" data-cv="arrowfrom">Connect from here</button>${CA?'<button class="btn" data-cv="commentpt">Comment</button>':''}</div>`}${notesHTML(S.sel)}<p class="note" style="margin-top:10px"><button class="lnk" style="border:0;background:none;padding:0;color:var(--teal);text-decoration:underline" data-cv="explore">Open in Explore</button></p>`}
    else h+=`<h2>Sketch the plan together</h2><p class="lead">Drop pins, notes, arrows and zones right on the map. Sketches are hand-drawn ideas; verified Atlas data stays crisp. “Make it real” turns a sketch into data.</p>${RO?'<p class="note">You can look and use the laser. Ask the Atlas owner for Contributor access to sketch.</p>':`<div class="keys">${TOOLS.map(([id,k,n])=>`<span><kbd>${k}</kbd>${n}</span>`).join('')}<span><kbd>Ctrl Z</kbd>Undo</span><span><kbd>Enter</kbd>Make it real</span><span><kbd>Ctrl G</kbd>Group</span><span><kbd>Shift</kbd>Snap rotation</span></div>${(DICT||ASSETS)?`<div class="acts">${ASSETS?'<button class="btn" data-cv="image">Add image</button>':''}${DICT?'<button class="btn" data-cv="voice">Voice note</button>':''}</div>`:''}${ASSETS?'<p class="note" style="margin-top:8px">Or drop a venue photo or flyer straight onto the map, or paste one.</p>':''}${CA?'<p class="note" style="margin-top:8px">To comment, turn on comment mode and click any sketch, partner or spot on the map; the pin follows the map.</p>':''}`}`;
  }
  if(C.ai)h+=`<p class="note" role="status" style="margin-top:12px">${esc(C.ai)}</p>`;
  if(dbErr)h+=`<p class="note" style="color:#FF7734">${esc(dbErr)}</p>`;
  const shown=C.mine?all.filter(r=>r.by===ME):all;
  h+=`<h3>Layers<small>${C.mine?shown.length+' of '+all.length:all.length} in ${place}</small></h3><div class="fl2" role="group" aria-label="Whose sketches"><button data-cvmine="0" aria-pressed="${!C.mine}">Everyone's</button><button data-cvmine="1" aria-pressed="${C.mine}">My sketches</button></div>`;
  if(!shown.length)h+=`<p class="note">${C.mine&&all.length?'You have not sketched here yet.':'Nothing sketched here yet.'}</p>`;
  else h+=(RO?'':'<p class="note" style="margin:4px 0">Drag rows to reorder.</p>')+shown.slice().reverse().map(r=>`<div class="lyr${C.sel.has(r.id)?' on':''}${C.hidden.has(r.id)||r.st==='x'?' off':''}" data-lid="${r.id}" draggable="${RO?'false':'true'}"><button data-cvsel="${r.id}" aria-pressed="${C.sel.has(r.id)}">${typeIcon(r.t)}<span>${esc(labelOf(r))}${r.st!=='idea'?' · '+SST[r.st]:''}${r.gid?'<em class="gtag">group</em>':''}</span><small>${esc(iniOf(r.by))}</small></button><button class="ey" data-cveye="${r.id}" aria-pressed="${!C.hidden.has(r.id)}" aria-label="${C.hidden.has(r.id)?'Show':'Hide'} ${esc(labelOf(r))}">${ICON.eye}</button></div>`).join('');
  h+=`<h3>Export</h3><div class="acts">${DL?`<button class="btn" data-cvx="png">PNG of this view</button><button class="btn" data-cvx="svg">SVG</button><button class="btn" data-cvx="json">All sketches (JSON)</button>`:`<button class="btn" data-cvx="copy">Copy all sketches as JSON</button>`}</div>`;
  return h+'</div>';
}
function aiBox(kind,n){return `<div class="ai"><b>Ask Claude</b><p class="note">${kind==='zone'?'Suggest co-hosts and venues that operate inside this zone. They arrive as ideas to check, never as verified partners.':`Turn ${n>1?'these '+n+' notes':'this note'} into partner cards. They arrive as idea pins to check.`}</p><div class="acts" style="margin-top:8px"><button class="btn" data-cvai="${kind}" ${C.aiBusy?'disabled':''}>${C.aiBusy?'Asking Claude…':kind==='zone'?'Suggest co-hosts in this zone':'Turn notes into partner cards'}</button></div></div>`}
function selHTML(r){
  const by=`<p class="note">Added by ${esc(nameOf(r.by))} ${ago(r.at)}${r.ub&&r.ub!==r.by?`, last edited by ${esc(nameOf(r.ub))} ${ago(r.up)}`:''}.</p>`;
  const dis=RO?'disabled':'';
  let h=`<h2>${esc(KIND[r.t])}</h2>${stt(r.st)}${r.ai?' <span class="note">· Suggested by Claude, check before trusting it</span>':''}${by}`;
  const acts=[];
  if(r.t==='pin'){
    h+=`<label class="cvf">Name<input data-f="name" value="${esc(r.name)}" ${dis} autocomplete="off"></label><div class="dup" aria-live="polite">${dupHTML(dups(r.name,r.id))}</div><div class="cvf">Type<div class="ty">${Object.keys(TYPE).map(t=>`<button data-pt="${t}" aria-pressed="${r.pt===t}" ${dis}>${TYPE[t]}</button>`).join('')}</div></div><label class="cvf">Link (a public page that proves it)<input data-f="link" type="url" inputmode="url" value="${esc(r.link)}" placeholder="https://" ${dis}></label><label class="cvf">Why it matters<textarea data-f="text" ${dis}>${esc(r.text)}</textarea></label>`;
    if(r.st==='idea'){h+=`<p class="note" style="margin-top:10px">Make it real adds it to the Atlas as a partner marked “To check”: it shows in Explore, Search and the Plan co-host list.</p>`;acts.push(`<button class="btn hot" data-cv="real" ${!r.name.trim()?'disabled':''}>Make it real</button>`)}
    else if(r.st==='c'){h+=`<p class="note" style="margin-top:10px">In the Atlas as “To check”. Verify it once a public page confirms it.</p>`;acts.push(`<button class="btn hot" data-cv="verify" ${https(r.link)?'':'disabled'}>Verify${https(r.link)?'':' (add a link first)'}</button>`,`<button class="btn" data-cv="unreal">Back to idea</button>`,`<button class="btn" data-cv="open">Open partner</button>`)}
    else if(r.st==='v'){acts.push(`<button class="btn" data-cv="unverify">Mark to check</button>`,`<button class="btn" data-cv="open">Open partner</button>`)}
  }
  if(r.t==='note'){
    h+=`<label class="cvf">Text<textarea data-f="text" ${dis}>${esc(r.text)}</textarea></label><div class="cvf">Color<div class="sws">${NOTE.map((c,i)=>`<button data-nc="${i}" aria-pressed="${r.c===i}" ${dis}><i style="background:${c}">${NICON[i]}</i>${NNAME[i]}</button>`).join('')}</div></div>`;
    if(r.ref){const it=ITEM[r.ref]||A.CITY[r.ref];h+=`<p class="note" style="margin-top:10px">Attached to <b>${esc(it?it.name:'a partner')}</b>; it shows in that partner's details.</p>`;acts.push(`<button class="btn" data-cv="detach">Detach</button>`)}
    else{const n=nearestItem(r);const it=n&&(ITEM[n]||A.CITY[n]);h+=`<p class="note" style="margin-top:10px">${it?`Make it real attaches it to <b>${esc(it.name)}</b>, the nearest ${ITEM[n]?'partner':'city'}.`:'Move the note next to a partner or city to attach it.'}</p>`;acts.push(`<button class="btn hot" data-cv="attach" data-ref="${esc(n||'')}" ${it?'':'disabled'}>Make it real</button>`)}
  }
  if(r.t==='text')h+=`<label class="cvf">Text<input data-f="text" value="${esc(r.text)}" ${dis}></label>`;
  if(r.t==='image')h+=`<div class="cvf"><img src="/_blob/${esc(r.aid)}" alt="" style="width:100%;max-height:220px;object-fit:contain;border-radius:10px;background:#110C04"></div><label class="cvf">Caption<input data-f="text" value="${esc(r.text)}" placeholder="Rooftop at sunset, fits 150" ${dis}></label><p class="note" style="margin-top:8px">Drag the square handle to resize and the round one to rotate. <a href="/_blob/${esc(r.aid)}" target="_blank" rel="noopener">Open full size</a></p>`;
  if(r.t==='note'&&!RO)acts.push(`<button class="btn" data-cv="${r.col?'expand':'collapse'}">${r.col?'Expand':'Collapse'}</button>`);
  if(r.gid&&!RO)acts.push(`<button class="btn" data-cv="ungroup">Ungroup</button>`);
  if(CA)acts.push(`<button class="btn" data-cv="comment">${ICON.comment.replace('<svg','<svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;vertical-align:-3px;margin-right:6px"')}Comment</button>`);
  if(r.t==='arrow'){
    const a=itemOfEnd(r.a),b=itemOfEnd(r.b);
    h+=`<p class="note" style="margin-top:8px">From <b>${esc(endName(r.a))}</b> to <b>${esc(endName(r.b))}</b>.</p><label class="cvf">Label<input data-f="label" value="${esc(r.label)}" placeholder="co-host? intro via…" ${dis}></label><label class="cvf">Evidence link<input data-f="link" type="url" value="${esc(r.link)}" placeholder="https://" ${dis}></label>`;
    if(r.st==='idea'){h+=`<p class="note" style="margin-top:10px">${a&&b?'Make it real adds a dashed, suggested connection to Connect mode.':'Connect two partners (or pins you made real) to turn this into a connection.'}</p>`;acts.push(`<button class="btn hot" data-cv="real" ${a&&b?'':'disabled'}>Make it real</button>`)}
    else if(r.st==='c'){acts.push(`<button class="btn hot" data-cv="verify" ${https(r.link)?'':'disabled'}>Confirm${https(r.link)?'':' (add evidence first)'}</button>`,`<button class="btn" data-cv="unreal">Back to idea</button>`)}
    else acts.push(`<button class="btn" data-cv="unverify">Mark suggested</button>`);
  }
  if(r.t==='zone'){
    const size=r.pts?'Freeform area':'Radius '+fmtKm(r.r);const ins=insideZone(r);
    h+=`<label class="cvf">Name<input data-f="name" value="${esc(r.name)}" placeholder="Mixer zone" ${dis}></label><label class="cvf">Make it real as<select data-f="purpose" ${dis}>${Object.entries(PURPOSE).map(([k,n])=>`<option value="${k}" ${r.purpose===k?'selected':''}>${n}</option>`).join('')}</select></label><p class="note" style="margin-top:8px">${size}${r.ll?` around ${r.ll[0].toFixed(4)}, ${r.ll[1].toFixed(4)}`:''}.</p>`;
    if(r.purpose==='ad'){h+=`<p class="note">Copies the center and radius${r.pts?' (or the polygon)':''} in the format ad platforms take for location targeting.</p>`;acts.push(`<button class="btn hot" data-cv="copyad">Copy for ads</button>`)}
    if(r.purpose==='event'){h+=`<p class="note">The ${r.v==='sp'?'São Paulo ':''}Plan venue list now shows the venues inside this area first.</p>`;if(r.v==='sp')acts.push(`<button class="btn" data-cv="plan">Open Plan</button>`)}
    if(ins.length)h+=`<h3>Inside this zone<small>${ins.length}</small></h3>`+ins.slice(0,12).map(i=>`<button class="row" data-cvpick="${i.id}"><i style="background:${A.COLOR[i.t]}"></i><span><b>${esc(i.name)}</b><span class="sub">${esc(tl(i))} · ${esc(STL[i.st])}</span></span><small></small></button>`).join('');
  }
  if(r.t==='ink')h+=`<p class="note" style="margin-top:8px">${INAME[r.c]} ink, size ${['S','M','L'][r.sz]}. Ink stays a sketch; you can move or delete it.</p>`;
  if(r.ai&&!RO)acts.unshift(`<button class="btn" data-cv="keep">Keep idea</button>`);
  if(!RO){
    if(r.st==='x')acts.push(`<button class="btn" data-cv="restore">Restore</button>`);else if(r.st==='idea')acts.push(`<button class="btn" data-cv="archive">Archive</button>`);
    acts.push(`<button class="btn" data-cv="fwd" aria-label="Bring forward">Forward</button><button class="btn" data-cv="back" aria-label="Send back">Back</button><button class="btn" data-cv="dup">Duplicate</button><button class="btn" data-cv="del">Delete</button>`);
  }
  h+=`<div class="acts">${acts.join('')}</div>`;
  if(SAMPLE&&!RO&&r.t==='zone')h+=aiBox('zone');
  if(SAMPLE&&!RO&&r.t==='note')h+=aiBox('notes',1);
  return h;
}
function notesHTML(id){
  const ns=[];SK.forEach(r=>{if(live(r)&&r.t==='note'&&r.ref===id&&r.st!=='x')ns.push(r)});if(!ns.length)return '';
  return `<h3>Notes from the canvas<small>${ns.length}</small></h3><div class="nts">${ns.sort((a,b)=>a.at-b.at).map(r=>`<div class="nt1" style="background:${NOTE[r.c]}">${esc(r.text)}<small>${NICON[r.c]} ${esc(nameOf(r.by))} · ${ago(r.at)}</small></div>`).join('')}</div>`;
}
function refreshPanel(){
  syncStyle();
  if(S.mode!=='canvas')return;
  const ae=document.activeElement;if(ae&&pb.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  const top=A.panelEl.scrollTop;const fsel=ae&&pb.contains(ae)?(ae.dataset.cvsel?'[data-cvsel="'+ae.dataset.cvsel+'"]':ae.dataset.cv?'[data-cv="'+ae.dataset.cv+'"]':null):null;
  pb.innerHTML=panelHTML();A.panelEl.scrollTop=top;if(fsel)foc(pb.querySelector(fsel))
}
let dragId=null;
pb.addEventListener('dragstart',e=>{const row=e.target.closest&&e.target.closest('.lyr[data-lid]');if(!row||RO)return;dragId=row.dataset.lid;try{e.dataTransfer.setData('text/plain',labelOf(SK.get(dragId)||{t:'ink'}));e.dataTransfer.effectAllowed='move'}catch(x){}});
pb.addEventListener('dragover',e=>{if(!dragId)return;const row=e.target.closest&&e.target.closest('.lyr[data-lid]');pb.querySelectorAll('.dropa,.dropb').forEach(x=>x.classList.remove('dropa','dropb'));if(!row||row.dataset.lid===dragId)return;e.preventDefault();const r=row.getBoundingClientRect();row.classList.add(e.clientY<r.top+r.height/2?'dropa':'dropb')});
pb.addEventListener('dragend',()=>{dragId=null;pb.querySelectorAll('.dropa,.dropb').forEach(x=>x.classList.remove('dropa','dropb'))});
pb.addEventListener('drop',e=>{if(!dragId)return;const row=e.target.closest&&e.target.closest('.lyr[data-lid]');const id=dragId;dragId=null;if(!row||row.dataset.lid===id)return;e.preventDefault();const above=row.classList.contains('dropa');pb.querySelectorAll('.dropa,.dropb').forEach(x=>x.classList.remove('dropa','dropb'));
  const list=viewRecs(true).filter(r=>r.id!==id).sort((a,b)=>b.z-a.z);const i=list.findIndex(r=>r.id===row.dataset.lid);if(i<0)return;const X=list[i];let z;
  if(above){const U=list[i-1];z=U?(X.z+U.z)/2:X.z+1}else{const D=list[i+1];z=D?(X.z+D.z)/2:X.z-1}
  const r=SK.get(id);if(!r)return;commit('reorder',[{before:cp(r),after:Object.assign(cp(r),{z})}]);A.announce(labelOf(r)+' moved '+(above?'above ':'below ')+labelOf(X)+'.')});
let fieldBefore=null;
pb.addEventListener('focusin',e=>{const f=e.target.dataset&&e.target.dataset.f;if(f&&C.sel.size===1){fieldBefore=cp(SK.get([...C.sel][0]))}});
pb.addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.f;if(!f||!fieldBefore||RO)return;const r=SK.get(fieldBefore.id);if(!r)return;const max={name:r.t==='zone'?60:80,link:300,text:r.t==='note'?1000:r.t==='text'?200:400,label:80}[f]||80;if(f==='purpose')return;r[f]=e.target.value.slice(0,max);if(f==='name'&&r.t==='pin'){const d=pb.querySelector('.dup');if(d)d.innerHTML=dupHTML(dups(r.name,r.id));const mr=pb.querySelector('[data-cv=real]');if(mr)mr.disabled=!r.name.trim()}
  const c=CARD.get(r.id);if(c){c.key='';}redraw()});
pb.addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.f;if(!f||!fieldBefore||RO)return;const r=SK.get(fieldBefore.id);if(!r)return;
  if(f==='purpose'){r.purpose=PURPOSE[e.target.value]?e.target.value:'idea';r.st=r.purpose==='idea'?'idea':'c';if(!r.name&&r.purpose!=='idea')r.name=PURPOSE[r.purpose]}
  const b=fieldBefore;fieldBefore=cp(r);commit('edit '+KIND[r.t].toLowerCase(),[{before:b,after:cp(r)}]);
  if(f==='purpose'){A.announce(r.purpose==='idea'?'Zone is an idea again.':`Zone is now an ${PURPOSE[r.purpose].toLowerCase()}.`);const keep=document.activeElement;requestAnimationFrame(()=>{keep&&keep.blur&&keep.blur();refreshPanel()})}});
pb.addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.f)setTimeout(()=>{const ae=document.activeElement;if(!(ae&&pb.contains(ae)&&ae.dataset&&ae.dataset.f))refreshPanel()},0)});
pb.addEventListener('click',e=>{
  if(S.mode!=='canvas')return;const t=e.target;
  const s=t.closest('[data-cvsel]');if(s){const id=s.dataset.cvsel;C.sel.clear();C.sel.add(id);expandSel();if(S.sel){S.sel=null;A.build()}const r=SK.get(id);if(r&&r.st==='x')redraw();focusOn(r);refreshPanel();drawTop();syncStyle();return}
  const mn=t.closest('[data-cvmine]');if(mn){C.mine=mn.dataset.cvmine==='1';redraw();refreshPanel();return}
  const ey=t.closest('[data-cveye]');if(ey){const id=ey.dataset.cveye;C.hidden.has(id)?C.hidden.delete(id):C.hidden.add(id);redraw();refreshPanel();return}
  const pk=t.closest('[data-cvpick]');if(pk){atlasPick(pk.dataset.cvpick);return}
  const x=t.closest('[data-cvx]');if(x){exportAs(x.dataset.cvx,x);return}
  const ai=t.closest('[data-cvai]');if(ai){askClaude(ai.dataset.cvai);return}
  const pt=t.closest('[data-pt]');if(pt&&C.sel.size===1){const r=SK.get([...C.sel][0]);commit('edit pin',[{before:cp(r),after:Object.assign(cp(r),{pt:pt.dataset.pt})}]);return}
  const nc=t.closest('[data-nc]');if(nc&&C.sel.size===1){const r=SK.get([...C.sel][0]);commit('recolor note',[{before:cp(r),after:Object.assign(cp(r),{c:+nc.dataset.nc})}]);return}
  const u=t.closest('[data-use]');if(u&&C.sel.size===1){useInstead([...C.sel][0],u.dataset.use,false);return}
  const b=t.closest('[data-cv]');if(!b)return;const a=b.dataset.cv;const one=C.sel.size===1?SK.get([...C.sel][0]):null;
  if(a==='dup')return duplicate();if(a==='del')return delSel();
  if(a==='group')return group();if(a==='ungroup')return ungroup();
  if(a==='image')return pickImage();
  if(a==='commentpt'&&S.sel){const it=ITEM[S.sel]||A.CITY[S.sel];commentOn('pt:'+S.sel,it?it.name:'Partner',it&&ITEM[S.sel]?`${tl(it)} in the Atlas.`:'A city in the Atlas.');return}
  if(a==='fwd')return order(1);if(a==='back')return order(-1);
  if(a==='explore'){S.mode='explore';A.render();return}
  if(a==='noteat'){const w=A.sOf(S.sel);const p=w||[A.W()/2,A.H()/2];const ref=S.sel;const r=base('note',{ll:sLL([p[0]+16,p[1]+12]),text:'',ref,st:'c'});S.sel=null;A.build();commit('add note',[{before:null,after:r}]);selOnly(r.id);requestAnimationFrame(()=>startEdit(r.id,true));return}
  if(a==='arrowfrom'){setTool('arrow');A.announce('Drag from the partner to what it connects to.');return}
  if(a==='voice'){const p=[A.W()/2,A.H()/2];const r=base('note',{ll:sLL([p[0]-88,p[1]-30]),text:''});commit('add note',[{before:null,after:r}]);selOnly(r.id);redraw();startEdit(r.id,true);const ta=CARD.get(r.id)?.el.querySelector('textarea');const m=CARD.get(r.id)?.el.querySelector('.mic');if(ta)toggleDict(ta,m);return}
  if(a==='plan'){S.mode='plan';S.planCity='sp';A.render();A.fly(A.camFor());return}
  if(!one)return;const before=cp(one),after=cp(one);
  if(a==='real'){if(one.t==='pin'){if(!one.name.trim())return;after.st='c';A.ignite(pinItemId(one.id));commit('make it real',[{before,after}]);A.announce(`${one.name} added to the Atlas as To check.`)}else if(one.t==='arrow'){after.st='c';commit('make it real',[{before,after}]);A.announce('Suggested connection added to Connect.')}return}
  if(a==='verify'){after.st='v';commit('verify',[{before,after}]);A.announce('Verified.');return}
  if(a==='unverify'){after.st='c';commit('unverify',[{before,after}]);return}
  if(a==='unreal'){after.st='idea';commit('back to idea',[{before,after}]);return}
  if(a==='attach'){const ref=b.dataset.ref;if(!ref)return;after.ref=ref;after.st='c';commit('attach note',[{before,after}]);A.announce('Note attached to '+((ITEM[ref]||A.CITY[ref])?.name||'the partner')+'.');return}
  if(a==='detach'){delete after.ref;after.st='idea';commit('detach note',[{before,after}]);return}
  if(a==='archive'){after.st='x';commit('archive',[{before,after}]);C.sel.clear();A.announce('Archived. Find it at the bottom of Layers.');return}
  if(a==='restore'){after.st='idea';commit('restore',[{before,after}]);return}
  if(a==='open'){C.sel.clear();S.mode='explore';A.go(pinItemId(one.id));return}
  if(a==='keep'){delete after.ai;commit('keep idea',[{before,after}]);return}
  if(a==='copyad'){A.copy(adText(one),b);return}
  if(a==='collapse'||a==='expand'){after.col=a==='collapse';if(!after.col)delete after.col;commit(a+' note',[{before,after}]);return}
  if(a==='comment'){commentOn('sk:'+one.id,KIND[one.t]+': '+labelOf(one),`A ${KIND[one.t].toLowerCase()} on the ${one.v==='sp'?'São Paulo':'Americas'} canvas.`);return}
});
function adText(r){if(r.pts){const P=[];for(let i=0;i<r.pts.length;i+=2)P.push(r.pts[i].toFixed(5)+', '+r.pts[i+1].toFixed(5));return `${r.name||'Zone'} (polygon)\n${P.join('\n')}`}return `${r.name||'Zone'}\nCenter: ${r.ll[0].toFixed(5)}, ${r.ll[1].toFixed(5)}\nRadius: ${(r.r/1000).toFixed(2)} km (${(r.r/1609.34).toFixed(2)} mi)`}
function focusOn(r){if(!r)return;const b=boxOf(r);if(b&&b[0]>40&&b[1]>40&&b[2]<A.W()-40&&b[3]<A.H()-40)return;let ll=r.ll;if(!ll&&r.pts)ll=[r.pts[0],r.pts[1]];if(!ll&&r.t==='arrow')ll=r.a.ll||r.b.ll;if(!ll)return;const w=ll2w(r.v,ll);const c=cam();A.fly({k:c.k,x:A.W()/2-w[0]*c.k,y:A.H()/2-w[1]*c.k},450)}

/* ---------- exports ---------- */
const IMGDATA={};
function allJSON(){const recs=[...SK.values()].filter(live);return JSON.stringify({app:'Five Degrees Atlas',exported:new Date().toISOString(),sketches:recs},null,1)}
function wrap(ctx,text,w){const out=[];String(text).split('\n').forEach(par=>{let line='';par.split(/\s+/).forEach(word=>{const t=line?line+' '+word:word;if(ctx.measureText(t).width>w&&line){out.push(line);line=word}else line=t});out.push(line)});return out}
async function exportSVG(){
  const w=Math.round(A.W()),h=Math.round(A.H());
  const cssAll=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n').replace(/\]\]>/g,'')+'\n*{animation:none!important;transition:none!important}';
  const m=svg.cloneNode(true);m.setAttribute('width',w);m.setAttribute('height',h);m.removeAttribute('class');
  const ctx=document.createElement('canvas').getContext('2d');let cards='';
  for(const r of viewRecs()){if(r.t!=='image'||IMGDATA[r.aid])continue;try{const b=await (await fetch('/_blob/'+r.aid)).blob();if(b.size<8e6&&/^image\//.test(b.type))IMGDATA[r.aid]=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)})}catch(e){}}
  viewRecs().forEach(r=>{const c=CARD.get(r.id);if(!c||!c.vis)return;
    if(r.t==='note'){ctx.font=r.hd?'600 20px Caveat, cursive':'500 14px sans-serif';const lines=wrap(ctx,r.text||'',152).slice(0,14);const lh=r.hd?21:19;const hh=Math.max(60,lines.length*lh+34);cards+=`<g transform="translate(${f1(c.x)} ${f1(c.y)})"><rect width="176" height="${hh}" rx="4" fill="${NOTE[r.c]}"/><text x="12" y="${r.hd?28:26}" fill="#1D1305" style="font:${r.hd?'600 20px Caveat,cursive':'500 14px sans-serif'}">${lines.map((l,i)=>`<tspan x="12" dy="${i?lh:0}">${esc(l)}</tspan>`).join('')}</text><text x="12" y="${hh-6}" fill="#1D1305" opacity=".55" style="font:700 11px sans-serif">${NICON[r.c]}</text></g>`}
    else if(r.t==='text')cards+=`<text x="${f1(c.x)}" y="${f1(c.y+24)}" fill="${INK[r.c]}" style="font:600 ${[21,28,42][r.sz]}px Caveat,cursive">${esc(r.text)}</text>`;
    else if(r.t==='image'){cards+=`<g transform="translate(${f1(c.x)} ${f1(c.y)})"><rect width="${f1(c.w)}" height="${f1(c.h)}" rx="3" fill="#F3EAE7"/>${IMGDATA[r.aid]?`<image href="${IMGDATA[r.aid]}" x="6" y="6" width="${f1(r.w-12)}" height="${f1((r.w-12)*r.ar)}" preserveAspectRatio="xMidYMid slice"/>`:`<rect x="6" y="6" width="${f1(r.w-12)}" height="${f1((r.w-12)*r.ar)}" fill="#D2C3C1"/>`}${r.text?`<text x="10" y="${f1(c.h-10)}" fill="#1D1305" style="font:600 16px Caveat,cursive">${esc(r.text)}</text>`:''}</g>`}
    else if(r.t==='pin'){const s=llS(r.v,r.ll);cards+=`<circle cx="${f1(s[0])}" cy="${f1(s[1])}" r="8" fill="#1D1305" stroke="#F3EAE7" stroke-width="2" stroke-dasharray="3 2.5"/><text x="${f1(s[0]+16)}" y="${f1(s[1]+6)}" fill="#F3EAE7" style="font:700 18px Caveat,cursive">${esc(r.name)}</text>`}});
  const ser=new XMLSerializer().serializeToString(m);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style><![CDATA[${cssAll}]]></style><rect width="100%" height="100%" fill="#1D1305"/>${ser}${cards}<text x="${w-16}" y="${h-14}" text-anchor="end" fill="#907975" style="font:600 12px sans-serif">Five Degrees Atlas · ${S.view==='sp'?'São Paulo':'Americas'} · ${new Date().toLocaleDateString('en-US')}</text></svg>`;
}
async function exportAs(kind,btn){
  const old=btn.textContent;const done=t=>{btn.textContent=t;setTimeout(()=>{btn.textContent=old},1800)};
  const name=`5D-Atlas-${S.view==='sp'?'Sao-Paulo':'Americas'}-sketches`;
  try{
    if(kind==='copy'){A.copy(allJSON(),btn);return}
    if(kind==='json'){await DL.save({filename:name+'.json',data:allJSON()});done('Saved');return}
    const s=await exportSVG();
    if(kind==='svg'){await DL.save({filename:name+'.svg',data:s});done('Saved');return}
    btn.textContent='Rendering…';
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await img.decode();
    const cv=document.createElement('canvas');cv.width=img.width*2;cv.height=img.height*2;const g=cv.getContext('2d');g.scale(2,2);g.drawImage(img,0,0);
    const blob=await new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('png')),'image/png'));
    await DL.save({filename:name+'.png',data:blob});done('Saved');
  }catch(e){const c=e&&e.code;done(c==='declined'?'Not saved':c==='rate_limited'?'Try again in a moment':kind==='png'?'PNG not available here; try SVG':'Could not save')}
}

/* ---------- Ask Claude ---------- */
async function askClaude(kind){
  if(!SAMPLE||C.aiBusy)return;
  const sel=[...C.sel].map(id=>SK.get(id)).filter(live);
  const city=S.view==='sp'?'São Paulo, Brazil':'the Americas';
  const known=ITEMS.filter(i=>S.view!=='sp'||i.city==='sp').map(i=>`${i.name} (${tl(i)})`).slice(0,70).join('; ');
  let prompt,place;
  if(kind==='zone'){const z=sel.find(r=>r.t==='zone');if(!z)return;
    const dists=S.view==='sp'?[...new Set(A.DIST.filter(d=>zoneInsideLL(z,[d.c[1],d.c[0]])).map(d=>d.name))]:[];const ins=insideZone(z).map(i=>i.name);
    prompt=`Five Degrees (5D) is an app for real-life connection. It launches in each city with an in-person Activation Week: a free mixer, a paid tester workshop or hackathon, and a demo day with talks and live music. Audience: founders, builders, creators and business owners.\n\nA teammate drew a zone on the ${city} map named "${z.name||'Zone'}"${z.purpose!=='idea'?` (purpose: ${PURPOSE[z.purpose]})`:''}. ${z.pts?'It is a freeform area':`Center ${z.ll[0].toFixed(4)}, ${z.ll[1].toFixed(4)}, radius ${fmtKm(z.r)}`}${dists.length?`, covering the districts ${dists.join(', ')}`:''}.\nAlready inside it: ${ins.join(', ')||'nothing yet'}.\nAlready in the Atlas (do not repeat): ${known}.\n\nSuggest up to 5 co-hosts or venues that operate inside or right next to this zone: tech or creator communities, coworking spaces, bars or venues that host events, or creators. Prefer real, well-known names. Say plainly in "why" if you are not sure it is still active.\nReply with JSON only, no prose: {"ideas":[{"name":"...","type":"community|creator|space|company","why":"one short sentence"}]}`;
    place=i=>{const g=zoneGeom(z);const c=g.c||[(g.box[0]+g.box[2])/2,(g.box[1]+g.box[3])/2];const rr=g.r?g.r*.55:Math.min(g.box[2]-g.box[0],g.box[3]-g.box[1])*.3;const a=-Math.PI/2+i*2*Math.PI/5;return sLL([c[0]+Math.cos(a)*rr,c[1]+Math.sin(a)*rr])}}
  else{const notes=sel.filter(r=>r.t==='note');if(!notes.length)return;
    prompt=`Five Degrees (5D) is an app for real-life connection that launches in each city with an in-person Activation Week (mixer, tester workshop, demo day). These are a teammate's planning notes from the ${city} map:\n${notes.map((n,i)=>`${i+1}. ${n.text.replace(/\s+/g,' ').slice(0,400)}`).join('\n')}\nAlready in the Atlas (do not repeat): ${known}.\n\nTurn the notes into partner cards: only for specific communities, venues, creators or companies the notes name or clearly point to. At most 5.\nReply with JSON only, no prose: {"ideas":[{"name":"...","type":"community|creator|space|company","why":"one short sentence, from the note"}]}`;
    const b=cardBox(notes[0].id)||[A.W()/2,A.H()/2,A.W()/2,A.H()/2];const left=b[2]+260>A.W();place=i=>sLL([left?b[0]-200:b[2]+40,b[1]+10+i*46])}
  C.aiBusy=true;C.ai='Asking Claude…';refreshPanel();
  try{
    let out;
    if(typeof SAMPLE.json==='function')out=await SAMPLE.json(prompt,{modelTier:'default'});
    else{const r=await SAMPLE(prompt,{modelTier:'default'});const m=(r.text||'').match(/\{[\s\S]*\}/);out=m?JSON.parse(m[0]):null}
    const list=Array.isArray(out)?out:(out&&(out.ideas||out.cards||out.partners||out.suggestions));const arr=(Array.isArray(list)?list:[]).filter(x=>x&&typeof x.name==='string'&&x.name.trim()).slice(0,5);
    if(!arr.length){C.ai='Claude had no suggestions this time.';return}
    const z0=topZ();const recs=arr.map((x,i)=>base('pin',{ll:place(i),name:x.name.trim().slice(0,80),pt:TYPE[x.type]?x.type:'community',link:'',text:typeof x.why==='string'?x.why.slice(0,400):'',ai:true,z:z0+1+i}));
    commit('Claude ideas',recs.map(r=>({before:null,after:r})));C.ai=`Claude suggested ${recs.length} idea${recs.length>1?'s':''}, drawn as gold-tagged pins. Check each one before you make it real.`;A.announce(C.ai);
  }catch(e){const c=e&&e.code;C.ai=c==='not_granted'?'Claude is not available here.':c==='rate_limited'?'Claude is busy; try again in a minute.':'Claude could not answer this time.';if(c==='not_granted')SAMPLE=null}
  finally{C.aiBusy=false;refreshPanel()}
}

/* ---------- live room: cursors, Follow, live ink, laser ---------- */
let PEERS=[];
const PCOL=['#FF7734','#F2C27B','#9E9EFF','#7FD1B9','#F08FB5','#D2C3C1'];
const hexOk=c=>typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c);
const pres=p=>{if(ROOM)ROOM.presence(p).catch(()=>{})};
const peerId=p=>p.by||(typeof p.presence?.uid==='string'&&p.presence.uid.length<80?p.presence.uid:null);
const peerIds=()=>PEERS.map(peerId).filter(Boolean);
const peerCol=p=>hexOk(p.presence?.who?.c)?p.presence.who.c:PCOL[hash(p.peer)%PCOL.length];
let curT=0;
function pubCursor(p){if(!ROOM)return;const now=performance.now();if(now-curT<40)return;curT=now;pres({v:S.view,cur:sLL(p)})}
let camT=0,camPending=0;
function pubCam(){if(!ROOM)return;const now=performance.now();if(now-camT<120){clearTimeout(camPending);camPending=setTimeout(pubCam,130);return}camT=now;const c=sLL([A.W()/2,A.H()/2]);pres({v:S.view,cam:[c[0],c[1],Math.round(cam().k/A.fitCam().k*1000)/1000]})}
function peersSVG(){
  let h='';PEERS.forEach(p=>{if(p.sameTab||p.kind!=='viewer')return;const pr=p.presence||{};if(pr.v!==S.view)return;const l=LLv(pr.cur);if(!l)return;const s=llS(S.view,l);if(s[0]<-20||s[1]<-20||s[0]>A.W()+20||s[1]>A.H()+20)return;const col=peerCol(p);const id=peerId(p);const nm=(id&&NAMES[id])||'Someone';
    h+=`<g transform="translate(${f1(s[0])} ${f1(s[1])})"><path d="M0 0L0 15L4.2 11.4L7 17.6L9.4 16.6L6.7 10.6H12Z" fill="${col}" stroke="#1D1305" stroke-width="1.2" stroke-linejoin="round"/><rect x="13" y="14" rx="9" height="18" width="${Math.min(160,nm.length*6.6+16)}" fill="${col}"/><text x="21" y="27" fill="#1D1305" style="font:700 11px var(--font)">${esc(nm.slice(0,22))}</text></g>`});
  return h;
}
function drawPeers(){
  if(C.canvas){const av=ST.querySelector('.av');if(av){const others=PEERS.filter(p=>!p.isMe&&p.kind==='viewer');av.innerHTML=others.slice(0,6).map(p=>{const id=peerId(p);const nm=(id&&NAMES[id])||'Someone';return `<button type="button" data-follow="${esc(p.peer)}" class="${C.follow===p.peer?'fol':''}" style="background:${peerCol(p)}" aria-label="${C.follow===p.peer?'Stop following ':'Follow '}${esc(nm)}" title="${C.follow===p.peer?'Following ':'Follow '}${esc(nm)}">${esc(initials(id&&NAMES[id])||'··')}</button>`}).join('')+(others.length>6?`<span style="padding-left:8px">+${others.length-6}</span>`:'');const fl=ST.querySelector('.fl');if(fl)fl.textContent=C.follow?'Following':''}}
  drawTop();
}
ST.addEventListener('click',e=>{const f=e.target.closest('[data-follow]');if(f){C.follow===f.dataset.follow?stopFollow():startFollow(f.dataset.follow);return}const ey=e.target.closest('[data-eye]');if(ey){C.show=!C.show;saveUI();vis();syncST();return}});
function startFollow(peer){C.follow=peer;C.lastFollow='';pres({follow:{of:peer}});followTick();drawPeers();const p=PEERS.find(x=>x.peer===peer);const id=p&&peerId(p);A.announce('Following '+((id&&NAMES[id])||'someone')+'. Pan or zoom to stop.')}
function stopFollow(){if(!C.follow)return;C.follow=null;pres({follow:null});drawPeers()}
function followTick(){
  if(!C.follow)return;const p=PEERS.find(x=>x.peer===C.follow);if(!p){stopFollow();return}const pr=p.presence||{};
  const v=pr.v==='sp'?'sp':pr.v==='americas'?'americas':null;if(!v)return;
  if(v!==S.view){if(!C.switching){C.switching=true;A.setView(v,()=>{C.switching=false;C.lastFollow='';followTick()})}return}
  const c=pr.cam;if(!Array.isArray(c)||c.length!==3||!LLv([c[0],c[1]])||!num(c[2],.05,100))return;const key=c.join();if(key===C.lastFollow)return;C.lastFollow=key;
  const w=ll2w(v,[c[0],c[1]]);const k=A.fitCam().k*c[2];const [lo,hi]=A.limits();const kk=Math.max(lo,Math.min(hi,k));A.fly({k:kk,x:A.W()/2-w[0]*kk,y:A.H()/2-w[1]*kk},250);
}
let liveT=0;
function liveSend(final){if(!ROOM||!DRAFT&&!final)return;const d=DRAFT;const now=performance.now();if(!final&&now-liveT<60)return;liveT=now;if(!d)return;
  let s=d.pts;if(s.length>110){let eps=1;s=rdp(s,eps);while(s.length>110&&eps<30){eps*=1.6;s=rdp(d.pts,eps)}}
  const pts=[];s.forEach(q=>{const l=sLL(q);pts.push(l[0],l[1],Math.round(q[2]*100)/100)});
  ROOM.emit('ink',{id:d.id,v:S.view,c:d.c,w:d.w,pts}).catch(()=>{})}
function liveIn(m){const d=m.data;if(!d||typeof d!=='object'||typeof d.id!=='string'||!ID_RE.test(d.id))return;const pts=flat(d.pts,3,140);if(!pts||!num(d.w,1e-9,1e3))return;const v=d.v==='sp'?'sp':'americas';const W=[];for(let i=0;i<pts.length;i+=3){const w=ll2w(v,[pts[i],pts[i+1]]);W.push([w[0],w[1],pts[i+2]])}if(SK.has(d.id))return;LIVE.set(d.id,{v,c:[0,1,2,3,4].includes(d.c)?d.c:0,w:d.w,W,t:Date.now()});redraw()}
setInterval(()=>{let ch=false;const now=Date.now();LIVE.forEach((l,id)=>{if(now-l.t>4000){LIVE.delete(id);ch=true}});if(ch)redraw()},1500);
const LAS=new Map();let lasRaf=0;
function laserAdd(p){const now=performance.now();const l=sLL(p);let t=LAS.get('me');if(!t){t={col:'#FF7734',pts:[]};LAS.set('me',t)}t.pts.push([l[0],l[1],now]);laserLoop();if(ROOM&&now-(laserAdd.t||0)>40){laserAdd.t=now;ROOM.emit('laser',{v:S.view,p:l}).catch(()=>{})}}
function laserIn(m){const d=m.data;if(!d||d.v!==S.view)return;const l=LLv(d.p);if(!l)return;const p=PEERS.find(x=>x.peer===m.peer);let t=LAS.get(m.peer);if(!t){t={col:p?peerCol(p):'#F2C27B',pts:[]};LAS.set(m.peer,t)}t.pts.push([l[0],l[1],performance.now()]);laserLoop()}
function laserSVG(){const now=performance.now();let h='';LAS.forEach(t=>{t.pts=t.pts.filter(q=>now-q[2]<800);for(let i=1;i<t.pts.length;i++){const a=llS(S.view,t.pts[i-1]),b=llS(S.view,t.pts[i]);const o=1-(now-t.pts[i][2])/800;h+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${t.col}" stroke-width="${f1(2+o*4)}" stroke-linecap="round" opacity="${o.toFixed(2)}"/>`}const l=t.pts[t.pts.length-1];if(l&&now-l[2]<800){const s=llS(S.view,l);h+=`<circle cx="${f1(s[0])}" cy="${f1(s[1])}" r="5" fill="${t.col}" opacity="${(1-(now-l[2])/800).toFixed(2)}"/>`}});return h}
function laserLoop(){if(lasRaf)return;const step=()=>{lasRaf=0;drawTop();let any=false;const now=performance.now();LAS.forEach(t=>{if(t.pts.some(q=>now-q[2]<800))any=true});if(any)lasRaf=requestAnimationFrame(step)};lasRaf=requestAnimationFrame(step)}

/* ---------- mode switching, visibility, present ---------- */
function vis(){document.body.classList.toggle('sk-off',!(S.presenting?C.presShow:C.show))}
function syncST(){
  if(!C.canvas){ST.hidden=true;return}
  ST.hidden=false;
  ST.innerHTML=`<span class="sv"><i></i><span></span></span><span class="fl"></span><span class="av"></span><button type="button" class="eye" data-eye aria-pressed="${C.show}" aria-label="${C.show?'Hide':'Show'} sketches">${ICON.eye}Sketches</button>`;
  status();drawPeers();
}
function sync(){
  const on=S.mode==='canvas'&&!S.presenting;const was=C.canvas;C.canvas=on;
  document.body.classList.toggle('canvas',on);
  IN.hidden=!(on||(S.presenting&&C.tool==='laser')||C.cmode);BAR.hidden=!on;
  if(!on){STY.hidden=true;COACH.hidden=true;if(C.edit)finishEdit();if(C.quick)closeQuick(true);if(was){C.sel.clear();if(act)cancelAct()}}
  syncST();setCursorClass();syncBar();syncStyle();vis();
  COACH.hidden=!(on&&C.coach&&!RO);
  if(on&&!was){foc(IN);resolveNames()}
}
COACH.innerHTML=`<div><b>Try it in 30 seconds.</b> <span class="keys">Press <kbd>P</kbd> and click the map to pin a partner, <kbd>N</kbd> for a sticky note, then <kbd>A</kbd> and drag from one to the other to connect them.</span><span class="touch">Pick a tool below and tap the map: pin a partner, add a note, then drag an arrow between them.</span></div><div class="r"><span class="note"><span class="keys">Everything saves, and Ctrl Z always undoes.</span><span class="touch">Everything saves for the team.</span></span><button type="button">Got it</button></div>`;
COACH.querySelector('button').onclick=()=>{C.coach=false;saveUI();COACH.hidden=true;foc(IN)};
function present(on){if(C.tool==='laser')C.tool='select';if(on)C.presShow=false;['pSk','pLaser'].forEach(id=>{const b=document.getElementById(id);b&&b.setAttribute('aria-pressed','false')});vis();sync()}
function presentKey(e){const lk=e.key.toLowerCase();if(lk==='k'){togglePresLaser();return true}if(lk==='s'){togglePresSketches();return true}return false}
function togglePresLaser(){const on=C.tool!=='laser';C.tool=on?'laser':'select';IN.hidden=!on;setCursorClass();const b=document.getElementById('pLaser');b&&b.setAttribute('aria-pressed',on)}
function togglePresSketches(){C.presShow=!C.presShow;vis();const b=document.getElementById('pSk');b&&b.setAttribute('aria-pressed',C.presShow)}
const pc=document.querySelector('.pres .pc');
if(pc){pc.insertAdjacentHTML('afterbegin',`<button class="btn tog" id="pSk" aria-pressed="false" title="Show sketches · S">Sketches</button><button class="btn tog" id="pLaser" aria-pressed="false" title="Laser pointer · K">Laser</button>`);document.getElementById('pSk').onclick=togglePresSketches;document.getElementById('pLaser').onclick=togglePresLaser}
function eventZones(city){if(city!=='sp')return [];const o=[];SK.forEach(r=>{if(live(r)&&r.t==='zone'&&r.v==='sp'&&r.purpose==='event'&&r.st!=='x')o.push({name:r.name||'Event area',inside:ll=>zoneInsideLL(r,ll)})});return o}
addEventListener('resize',()=>{placeQuick()});

/* ---------- capabilities ---------- */
(async()=>{
  const use=n=>(window.claude&&typeof window.claude.use==='function')?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  USER=await use('user');
  if(USER){try{const me=await USER.me();if(me.id){const old=ME;ME=me.id;SK.forEach(r=>{if(r.by===old)r.by=ME;if(r.ub===old)r.ub=ME})}MYNAME=me.name||'';if(hexOk(me.color))MYCOLOR=me.color}catch(e){}try{canWrite=await USER.can('data.write')}catch(e){}if(canWrite===false){RO=true;applyRO()}}
  DB=await use('db');
  if(DB&&!RO){/* writes allowed */}
  if(DB){loadT=setTimeout(()=>{if(!loaded){offline=true;status()}},10000);
    try{DB.collection('sketches').onSnapshot(onSnap,e=>{clearTimeout(loadT);if(e&&(e.code==='revoked'||e.code==='not_granted'))DB=null;else offline=true;status()})}catch(e){DB=null}}
  status();refreshPanel();
  ROOM=await use('room');
  if(ROOM){ROOM.onPeers(ch=>{PEERS=ch.peers.slice();followTick();drawPeers();resolveNames()},()=>{});ROOM.on('ink',m=>{if(!m.sameTab)liveIn(m)},()=>{});ROOM.on('laser',m=>{if(!m.sameTab)laserIn(m)},()=>{});pres({v:S.view,who:{c:MYCOLOR,t:T0},uid:ME})}
  DL=await use('downloads');
  DICT=await use('dictation');
  if(DICT){try{DICT.onPartial(({text})=>{if(dictTA&&C.dict){dictTA.value=dictBase+text;dictTA.dispatchEvent(new Event('input'))}});DICT.onFinal(({text})=>{if(dictTA){dictBase=dictBase+text+' ';dictTA.value=dictBase;dictTA.dispatchEvent(new Event('input'))}});DICT.onState(({state})=>{if(state==='idle'){C.dict=false;dictBtn&&dictBtn.classList.remove('on')}})}catch(e){DICT=null}}
  SAMPLE=await use('sample');
  ASSETS=await use('assets');syncBar();
  CM=await use('comments');
  if(CM&&typeof CM.customAnchors==='function'){try{CA=await CM.customAnchors({
    mode:on=>{C.cmode=!!on;if(!on){THREADS=[];C.composing=false}if(act&&C.cmode)cancelAct();sync();placeComments()},
    threads:list=>{THREADS=Array.isArray(list)?list.slice(0,256):[];placeComments()},
    reveal:id=>{const t=THREADS.find(x=>x.id===id);if(t)revealAnchor(t.anchor)},
    composing:open=>{C.composing=!!open;if(!open)C.composeAt=null;placeComments()},
    move:(id,at)=>{const R=A.R();const p=[at.x-scrollX-R.left,at.y-scrollY-R.top];if(p[0]<0||p[1]<0||p[0]>A.W()||p[1]>A.H())return null;const an=anchorAt(p);return {anchor:an.anchor,at:docPt(anchorPos(an.anchor)||p),label:an.label,detail:an.detail}}
  })}catch(e){CA=null}}
  resolveNames();refreshPanel();
})();

return {sync,redraw,place:placeSk,panelHTML,key,notesHTML,eventZones,present,presentKey,refresh:refreshPanel,isOn:()=>C.canvas,setTool,hidden:()=>!(S.presenting?C.presShow:C.show)};
};
