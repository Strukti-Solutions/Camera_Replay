// Desenho da quadra da home, ponto a ponto, em canvas. Roda só na geração das
// imagens (scripts/cena/gerar.mjs), nunca no site. A geometria (medidas, lente,
// posição das câmeras) vem de app/componentes/cena/geometria.ts.
import {
  ALTURA_BOTAO as ALT_BOT, ALTURA_CAMERA as ALT_CAM, AUMENTO as G, QUADRAS, equipamento, lente, suave,
} from "../../app/componentes/cena/geometria";

const V={s:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],d:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],x:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],n:a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}};
const acaso=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const ruido=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),p=acaso(i,j),q2=acaso(i+1,j),r=acaso(i,j+1),s=acaso(i+1,j+1);return p+(q2-p)*a+(r-p)*b+(p-q2-r+s)*a*b};
const NOITE=[8,18,29];
// Linhas pintadas no chão: [x1, z1, x2, z2], círculos [x, z, raio] e pontos [x, z].
const LINHAS={
 society:{seg:[[-25,-15,25,-15],[-25,15,25,15],[-25,-15,-25,15],[25,-15,25,15],[0,-15,0,15],[-25,-8,-18,-8],[-25,8,-18,8],[-18,-8,-18,8],[25,-8,18,-8],[25,8,18,8],[18,-8,18,8]],circ:[[0,0,4.2]],ponto:[[0,0],[-16,0],[16,0]]},
 beach:{seg:[[-8,-4,8,-4],[-8,4,8,4],[-8,-4,-8,4],[8,-4,8,4]],circ:[],ponto:[]},
 padel:{seg:[[-10,-5,10,-5],[-10,5,10,5],[-10,-5,-10,5],[10,-5,10,5],[-6.95,-5,-6.95,5],[6.95,-5,6.95,5],[-6.95,0,6.95,0]],circ:[],ponto:[]}};
// Do formato da geometria para os nomes curtos que o desenho usa.
const curta=(tipo)=>{const q=QUADRAS[tipo],piso=tipo==='volei'?'beach':tipo;return{piso,L:q.comprimento,W:q.largura,poste:q.poste,olha:q.miras,luzes:q.luzes,lin:q.linha,rede:q.rede,...LINHAS[piso]}};
const lenteCurta=(q,W,H,formato)=>{const l=lente(q,W,H,formato);return{f:l.frente,r:l.direita,u:l.cima,F:l.foco,cx:l.cx,cy:l.cy,C:l.olho,p:(x,y,z)=>l.projeta([x,y,z])}};
const equipCurto=(q)=>{const e=equipamento(q);return{px:e.px,pz:e.pz,n:e.normal,lat:e.lateral,bot:e.botao,cams:e.cameras.map(c=>({d:c.direcao,h:c.plana,rr:c.lado,uu:c.cima,ce:c.centro}))}};
function chao3d(ctx,tipo,c,k,W,H,cel,vis){
 const iv=vis.createImageData(W,H),DV=iv.data,mira=c.olha.map(o=>{const a=o[0]-c.poste[0],b=o[2]-c.poste[1],l=Math.hypot(a,b);return[a/l,b/l]}),alc=c.olha.length>1?.62:.42;
 const im=ctx.createImageData(W,H),D=im.data,{f,r,u,F,cx,cy,C}=k,hx=c.L/2,hz=c.W/2,esc=c.L/50;
 const refl=[[-hx*.62,-hz*.7],[hx*.62,-hz*.7],[-hx*.62,hz*.7],[hx*.62,hz*.7]],s2=1/(2*(hx*.42)**2);
 const fino=(x,z,q0,pe)=>(ruido(x*q0,z*q0*1.35)-.5)/(1+(pe*q0*1.3)**2);
 const areia=(x,z)=>ruido(x*1.1,z*1.1)*.55+ruido(x*2.9+9,z*2.9)*.3+ruido(x*8,z*8+5)*.05;
 for(let j=0,o=0;j<H;j++)for(let i=0;i<W;i++,o+=4){
  const X=(i-cx)/F,Y=(cy-j)/F,dx=f[0]+X*r[0]+Y*u[0],dy=f[1]+X*r[1]+Y*u[1],dz=f[2]+X*r[2]+Y*u[2];
  let R=NOITE[0],G=NOITE[1],B=NOITE[2];
  if(dy<-.012){const t=-C[1]/dy,x=C[0]+t*dx,z=C[2]+t*dz,ax=Math.abs(x),az=Math.abs(z),fora=Math.hypot(Math.max(0,ax-hx),Math.max(0,az-hz))/esc;
   if(fora<16){
    const pe=t/F*1.15,perto=1/(1+pe*pe*(tipo==='society'?90:700));let a,b,e,luz=.34;
    for(const l of refl)luz+=.36*Math.exp(-((x-l[0])**2+(z-l[1])**2)*s2);
    if(tipo==='society'){const st2=Math.floor((x+100)/5)%2?1.09:.91,m=st2*(.86+.28*ruido(x*.55,z*.55))*(1+(ruido(x*7,z*13)-.5)*.75*perto+(ruido(x*2.3,z*3.1)-.5)*.2+fino(x,z,26,pe)*.62+fino(x,z,64,pe)*.6);a=44*m;b=132*m;e=72*m}
    else if(tipo==='beach'){const h=areia(x,z),g=(areia(x+.16,z-.09)-h)*(1.5*perto+.5),m=.86+.12*ruido(x*.5,z*.5)+g*.72+fino(x,z,31,pe)*.2+fino(x,z,85,pe)*.26;a=206*m;b=170*m;e=118*m}
    else{const den=ax<hx&&az<hz,gr=fino(x,z,17,pe)*.3+fino(x,z,70,pe)*.34,ar=Math.max(0,ruido(x*2.1,z*2.1)-.52)*.55;if(den){const m=.93+gr;a=26*m+ar*70;b=104*m+ar*60;e=190*m+ar*30}else{const m=.8+gr*.6;a=52*m;b=66*m;e=82*m}}
    // linhas, suavizadas pelo tamanho do ponto na tela
    let ln=0;const w=c.lin/2,px=pe*.75;
    if(fora<.5){for(const s of c.seg){const h=s[1]===s[3],q1=h?Math.abs(z-s[1]):Math.abs(x-s[0]),q0=h?x:z,lo=h?s[0]:s[1],hi=h?s[2]:s[3];if(q0<lo-w||q0>hi+w)continue;const pf=h?pe*Math.min(3,Math.abs(1/dy)*.6):px;const v=(w-q1)/pf+.5;if(v>ln)ln=v}
     for(const q0 of c.circ){const v=(w-Math.abs(Math.hypot(x-q0[0],z-q0[1])-q0[2]))/(pe*1.3)+.5;if(v>ln)ln=v}
     for(const q0 of c.ponto){const v=(.22-Math.hypot(x-q0[0],z-q0[1]))/(pe*1.3)+.5;if(v>ln)ln=v}}
    if(ln>0){ln=Math.min(1,ln)*(tipo==='beach'?.94:.92);const L=tipo==='beach'?[0,92,205]:[240,246,244];a+=(L[0]-a)*ln;b+=(L[1]-b)*ln;e+=(L[2]-e)*ln}
    {const vx=x-c.poste[0],vz=z-c.poste[1],vl=Math.hypot(vx,vz)||1;let q0=0;for(const m of mira)q0=Math.max(q0,suave(alc,alc+.2,(vx*m[0]+vz*m[1])/vl));q0*=suave(0,2,vl)*(1-suave(1,4,fora))*(cel?1:suave(W*.33,W*.51,i));DV[o]=95;DV[o+1]=227;DV[o+2]=232;DV[o+3]=92*q0}
    let v=luz*(1-suave(.6,tipo==='padel'?7:10,fora));
    v*=cel?suave(H*.16,H*.26,j):(.16+.84*suave(W*.245,W*.562,i+(j/H)*W*.06));
    v=Math.min(1.12,v);R+=(a*v-R*Math.min(1,v));G+=(b*v-G*Math.min(1,v));B+=(e*v-B*Math.min(1,v))}}
  const gr=(acaso(i,j)-.5)*3;D[o]=R+gr;D[o+1]=G+gr;D[o+2]=B+gr;D[o+3]=255}
 ctx.putImageData(im,0,0);vis.putImageData(iv,0,0)}
function traco(ctx,k,ps,m,cor,min=.6){const q0=ps.map(p=>k.p(...p));ctx.strokeStyle=cor;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=Math.max(min,m*q0[0][2]);ctx.beginPath();q0.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}
function tubo(ctx,k,ps,m,min){traco(ctx,k,ps,m,'#5d7185',min);const d=ps.map(p=>[p[0]-m*.12,p[1]+m*.1,p[2]]);traco(ctx,k,d,m*.66,'#c9d5de',min*.6);traco(ctx,k,ps.map(p=>[p[0]-m*.2,p[1]+m*.16,p[2]]),m*.25,'#ffffff',min*.25)}
function malha(ctx,k,A,B,C2,D2,nu,nv,cor,min){const m=(p,q2,t)=>p.map((v,i)=>v+(q2[i]-v)*t);for(let i=0;i<=nu;i++)traco(ctx,k,[m(A,B,i/nu),m(D2,C2,i/nu)],.012,cor,min);for(let i=0;i<=nv;i++)traco(ctx,k,[m(A,D2,i/nv),m(B,C2,i/nv)],.012,cor,min)}
function plano(ctx,k,ps,cor){ctx.fillStyle=cor;ctx.beginPath();ps.map(p=>k.p(...p)).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.fill()}
function trave(ctx,k,x,s){const a=2.6,h=2.3,p=1.5,f2=x+s*p;const n='rgba(226,236,242,.3)';
 malha(ctx,k,[f2,0,-a],[f2,0,a],[f2,h*.72,a],[f2,h*.72,-a],22,9,n,.5);malha(ctx,k,[x,h,-a],[x,h,a],[f2,h*.72,a],[f2,h*.72,-a],22,6,n,.5);
 for(const z of[-a,a])malha(ctx,k,[x,0,z],[f2,0,z],[f2,h*.72,z],[x,h,z],6,9,n,.5);
 traco(ctx,k,[[f2,0,-a],[f2,h*.72,-a],[f2,h*.72,a],[f2,0,a]],.05,'#9fb2c2');tubo(ctx,k,[[x,0,-a],[x,h,-a],[x,h,a],[x,0,a]],.14,2)}
function redeMeio(ctx,k,c,alt){const z=c.W/2+(alt>1?.7:0),b=alt>1.2?alt-1:.04;
 malha(ctx,k,[0,b,-z],[0,b,z],[0,alt,z],[0,alt,-z],alt>1?84:92,alt>1?10:9,'rgba(214,226,236,.34)',.5);
 for(const s of[-z,z])tubo(ctx,k,[[0,0,s],[0,alt+.06,s]],.09,1.8);
 if(alt>1.2)traco(ctx,k,[[0,b,-z],[0,b,z]],.05,'#e9eff3',1);traco(ctx,k,[[0,alt,-z],[0,alt,z]],.09,'#fff',1.8)}
function vidros(ctx,k,c,frente){const X=c.L/2,Z=c.W/2,ed='rgba(190,215,232,.55)',g=(a,b)=>{plano(ctx,k,[[...a],[...b],[b[0],3,b[2]],[a[0],3,a[2]]],frente?'rgba(170,215,240,.035)':'rgba(150,205,238,.09)');traco(ctx,k,[a,[a[0],3,a[2]],[b[0],3,b[2]],b],.05,frente?'rgba(190,215,232,.38)':ed,1)};
 const tela=(a,b,y0,y1)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])*3.4);malha(ctx,k,[a[0],y0,a[2]],[b[0],y0,b[2]],[b[0],y1,b[2]],[a[0],y1,a[2]],n,Math.round((y1-y0)*3.4),frente?'rgba(170,192,208,.08)':'rgba(170,192,208,.17)',.5)};
 const fundo=x=>{for(let i=0;i<5;i++)g([x,0,-Z+i*2],[x,0,-Z+i*2+2]);tela([x,0,-Z],[x,0,Z],3,4);traco(ctx,k,[[x,0,-Z],[x,4,-Z],[x,4,Z],[x,0,Z]],.09,'#33495f',1.6)};
 const lado=z=>{for(const s of[-1,1]){g([s*X,0,z],[s*(X-2),0,z]);g([s*(X-2),0,z],[s*(X-4),0,z]);traco(ctx,k,[[s*X,3,z],[s*(X-4),3,z]],.08,'#33495f',1.4)}if(!frente)tela([-X+4,0,z],[X-4,0,z],0,3)};
 if(frente){fundo(-X);lado(Z)}else{lado(-Z);fundo(X)}}
function postes(ctx,k,c,W,cel){const hz=c.W/2;for(const[X,h0]of c.luzes){const h=h0,z=-hz-c.L*.07,[px,py,e]=k.p(X,h,z);
  traco(ctx,k,[[X,0,z],[X,h,z]],.16,'#1c3046',1.8);const R2=Math.min(W*.2,c.L*.16*e),g=ctx.createRadialGradient(px,py,0,px,py,R2);g.addColorStop(0,'rgba(214,236,255,.5)');g.addColorStop(.18,'rgba(170,212,245,.16)');g.addColorStop(1,'rgba(120,180,230,0)');ctx.fillStyle=g;ctx.fillRect(px-R2,py-R2,R2*2,R2*2);
  const l=c.L*(c.L===50?.0085:.013)*e;ctx.fillStyle='#f3faff';for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)ctx.fillRect(px+i*l*1.5-l*.6,py+j*l*1.1-l,l*1.2,l*.75)}}
// Câmeras e botão num modelo 3D: metal, plástico e vidro com os refletores, a sombra e o reflexo do chão.
let MAT=0;
function modelo(e,x,y,z){let m=0,dx=x-e.px,dz=z-e.pz,rp=Math.hypot(dx,dz),D=Math.max(rp-.062,y-ALT_CAM-.62);
 const u=(d,q0)=>{if(d<D){D=d;m=q0}};
 u(Math.max(Math.hypot(dx+.058,dz-.052)-.013,y-ALT_CAM+.04),2);u(Math.max(rp-.07,Math.abs(y-ALT_CAM-.62)-.016),6);
 for(const h of[ALT_CAM-.0,ALT_BOT+.12,ALT_BOT-.12,2.7])u(Math.max(rp-.072,Math.abs(y-h)-.018),6);
 if(y>3.3)for(const q0 of e.cams){const a0=x-q0.ce[0],b0=y-q0.ce[1],c0=z-q0.ce[2],a=(a0*q0.d[0]+b0*q0.d[1]+c0*q0.d[2])/G,b=(a0*q0.rr[0]+b0*q0.rr[1]+c0*q0.rr[2])/G,w=(a0*q0.uu[0]+b0*q0.uu[1]+c0*q0.uu[2])/G,rc=Math.hypot(b,w);
  if(rc>.3&&Math.abs(a)>.5){u(rc*G*.6,1);continue}
  const vx=rc-.05,vy=Math.abs(a)-.138;u((Math.min(Math.max(vx,vy),0)+Math.hypot(Math.max(vx,0),Math.max(vy,0))-.012)*G,1);
  u(Math.max(Math.abs(rc-.076)-.0045,Math.abs(a-.03)-.182,-w-.012)*G,1);
  u(Math.max(rc-.054,Math.abs(a-.152)-.006)*G,2);u((Math.hypot(b,w-.006,a-.142)-.027)*G,3);
  u(Math.max(rc-.03,Math.abs(a+.158)-.014)*G,6);
  // braço até o poste e o cabo
  const hx=dx*q0.h[0]+dz*q0.h[2],hs=dx*q0.h[2]-dz*q0.h[0],hy=y-(ALT_CAM-.045*G),t=Math.min(.27*G,Math.max(0,hx));u(Math.hypot(hx-t,hs,hy)-.021,6);
  const s1=Math.min(1,Math.max(0,(hx-.05)/.2)),cy2=y-(ALT_CAM-.05-.13*Math.sin(Math.PI*Math.min(1,s1)));u(Math.hypot(hs-.02,cy2*.75,Math.max(0,-hx+.05,hx-.25))-.008,2)}
 if(y<2){const a0=x-e.bot[0],b=y-e.bot[1],c0=z-e.bot[2],a=a0*e.n[0]+c0*e.n[2],l=a0*e.lat[0]+c0*e.lat[2];
  const qx=Math.abs(l)-.092,qy=Math.abs(b)-.122,qz=Math.abs(a+.02)-.05;u(Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-.012,6);
  const rb=Math.hypot(l,b-.012);u(Math.hypot(rb-.07,a-.044)-.0105,5);
  const vx=rb-.04,vy=Math.abs(a-.05)-.022;u(Math.min(Math.max(vx,vy),0)+Math.hypot(Math.max(vx,0),Math.max(vy,0))-.013,4);
  u(Math.max(Math.abs(l)-.05,Math.abs(b+.093)-.006,Math.abs(a-.043)-.003),1)}
 MAT=m;return D}
function equip3d(ctx,tipo,c,k,e,W,H){
 const{f,r,u,F,cx,cy,C}=k,caixa=(p,q0)=>{const o=k.p(...p);return[o[0]-q0*o[2],o[1]-q0*o[2],o[0]+q0*o[2],o[1]+q0*o[2]]},zonas=[caixa([e.px,ALT_CAM,e.pz],.78),caixa(e.bot,.24)],po=k.p(e.px,ALT_CAM,e.pz),lp=.1*po[2];zonas.push([po[0]-lp,0,po[0]+lp,H]);
 const im=ctx.createImageData(W,H),D=im.data,feito=new Uint8Array(W*H),dist=Math.hypot(e.px-C[0],e.pz-C[2]),chao=tipo==='society'?[34,96,56]:tipo==='beach'?[150,120,78]:[26,74,132];
 // principal: o refletor no alto deste poste; os do fundo fazem o contorno; o chão devolve cor por baixo
 const L1=V.n([-.45,.86,.42]),L2=V.n([.55,.42,-.72]),L3=V.n([-.8,.25,-.35]);
 const cor=[[132,146,158],[214,221,226],[17,21,26],[10,16,24],[1,92,196],[70,226,232],[40,50,61]],bri=[.5,.35,.5,1.5,.75,.2,.3],exp=[26,34,40,120,60,20,22];
 for(const zo of zonas){const x0=Math.max(0,Math.floor(zo[0])),x1=Math.min(W-1,Math.ceil(zo[2])),y0=Math.max(0,Math.floor(zo[1])),y1=Math.min(H-1,Math.ceil(zo[3]));
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const id=j*W+i;if(feito[id])continue;feito[id]=1;
  const X=(i-cx)/F,Y=(cy-j)/F,v=V.n([f[0]+X*r[0]+Y*u[0],f[1]+X*r[1]+Y*u[1],f[2]+X*r[2]+Y*u[2]]);let t=dist-1.3,fim=dist*1.25+1.6,perto=9,tp=0,hit=false;
  for(let q0=0;q0<70&&t<fim;q0++){const d=modelo(e,C[0]+v[0]*t,C[1]+v[1]*t,C[2]+v[2]*t),px=t/F;if(d/px<perto){perto=d/px;tp=t}if(d<px*.12){hit=true;tp=t;break}t+=Math.max(d*.9,px*.2)}
  const al=hit?1:Math.max(0,1-perto/.95);if(al<=.02)continue;
  const p=[C[0]+v[0]*tp,C[1]+v[1]*tp,C[2]+v[2]*tp],h=.0016;modelo(e,...p);const m=MAT,g=(a,b,q0)=>modelo(e,p[0]+a,p[1]+b,p[2]+q0);
  const n=V.n([g(h,0,0)-g(-h,0,0),g(0,h,0)-g(0,-h,0),g(0,0,h)-g(0,0,-h)]);
  let so=1;for(let q0=.03,w=0;w<9&&q0<.7;w++){const d=modelo(e,p[0]+n[0]*.006+L1[0]*q0,p[1]+n[1]*.006+L1[1]*q0,p[2]+n[2]*.006+L1[2]*q0);so=Math.min(so,Math.max(.12,9*d/q0));q0+=Math.max(.025,d)}
  const oc=Math.min(1,Math.max(.35,modelo(e,p[0]+n[0]*.05,p[1]+n[1]*.05,p[2]+n[2]*.05)/.05)),d1=Math.max(0,V.d(n,L1))*so,d2=Math.max(0,V.d(n,L2)),d3=Math.max(0,V.d(n,L3)),b0=Math.max(0,-n[1])*.5+.12;
  const esp=L=>{const hh=V.n([L[0]-v[0],L[1]-v[1],L[2]-v[2]]);return Math.max(0,V.d(n,hh))**exp[m]},s1=esp(L1)*so+esp(L2)*1.1,fr=(1-Math.max(0,-V.d(n,v)))**3;
  const gasto=m===0||m===6?.9+.2*ruido(p[0]*60+p[2]*60,p[1]*7):m===1?.95+.08*ruido(p[0]*40+7,p[1]*40+p[2]*40):1,o=id*4;
  for(let q0=0;q0<3;q0++){const frio=[.92,.98,1.06][q0];let q1=cor[m][q0]*gasto*((d1*.82+d2*.5+d3*.16)*frio+.13*oc)+chao[q0]*b0*oc*(cor[m][q0]/255)*.9+s1*bri[m]*200*frio+fr*([30,52,78][q0])*(m===2||m===3?1:.7)*oc;if(m===5)q1=cor[5][q0]*.8+30;if(m===4)q1+=cor[4][q0]*.22;D[o+q0]=255*(1-Math.exp(-q1/170))+(acaso(i,j+q0)-.5)*7}
  D[o+3]=255*al}}
 ctx.putImageData(im,0,0)}

// As camadas de uma cena: `fundo` (chão, luzes e o que fica atrás), `rede`
// (rede ou gol, que a bola cruza), `frente` (vidro e poste) e `luz` (o chão que
// as câmeras veem, aceso quando o botão é apertado).
export function camadas(tipo,formato,W,H){
 const q=QUADRAS[tipo],c=curta(tipo),cel=formato==='alta',k=lenteCurta(q,W,H,formato),e=equipCurto(q),t=c.piso;
 const nova=()=>{const x=document.createElement('canvas');x.width=W;x.height=H;return x};
 const fundo=nova(),rede=nova(),frente=nova(),luz=nova(),apar=nova(),b=fundo.getContext('2d'),r=rede.getContext('2d'),f=frente.getContext('2d');
 chao3d(b,t,c,k,W,H,cel,luz.getContext('2d'));postes(b,k,c,W,cel);
 if(t==='society'){b.globalAlpha=cel?1:.35;trave(b,k,-25,-1);b.globalAlpha=1;trave(r,k,25,1)}
 else{if(t==='padel')vidros(b,k,c,false);redeMeio(r,k,c,c.rede)}
 if(t==='padel')vidros(f,k,c,true);
 equip3d(apar.getContext('2d'),t,c,k,e,W,H);f.drawImage(apar,0,0);
 // Véu atrás do texto, no computador.
 if(!cel)for(const x of[b,r,f]){const g=x.createLinearGradient(W*.21,0,W*.545,H*.1);g.addColorStop(0,'rgba(8,18,29,.9)');g.addColorStop(.55,'rgba(8,18,29,.5)');g.addColorStop(1,'rgba(8,18,29,0)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over'}
 const parada=nova(),p=parada.getContext('2d');for(const x of[fundo,rede,frente])p.drawImage(x,0,0);
 return{parada,rede,frente,luz}}
