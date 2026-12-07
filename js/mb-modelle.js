// Magnetbau: 65 Bauanleitungen für echte Magnetbausteine. Modell = {id, name, thema, th, steps, d}, Schritt = 1–4 Teile.
// Bausatz-Grenzen: 80 Quadrate, 45 Dreiecke, 20 lange Spitzen, 20 rechtwinklige Dreiecke, 10 halbe Quadrate, 4 Fenster, 4 Türen, 3 Fahrgestelle.
// Jeder Schritt hält (Kante an Boden, Fahrgestell oder älterem Teil), nichts durchdringt sich, Schwerpunkt über der Standfläche.
import { Q, T, pyr, car, fin, HC, X, Y, Z, Zh, add, mul } from './mb-render.js';

const MODELLE=(()=>{
const R3=Math.sqrt(3)/2, TL=Math.hypot(1.6,.5,.5), TH=Math.sqrt(TL*TL-.25), S2=Math.SQRT1_2;
const k=(cs,i)=>cs[i%cs.length];
const nrm=a=>mul(a,1/Math.hypot(...a));
/* Grundteile */
const W=(c,x,y,z,t='sq')=>Q(t,c,[x,y,z],X,Z);          // Wand entlang x (Ebene y)
const V=(c,x,y,z,t='sq')=>Q(t,c,[x,y,z],Y,Z);          // Wand entlang y (Ebene x)
const F=(c,x,y,z)=>Q('sq',c,[x,y,z],X,Y);              // flach (Boden, Decke)
const HW=(c,x,y,z)=>Q('half',c,[x,y,z],X,Zh);          // halbes Quadrat stehend, Ebene y
const HV=(c,x,y,z)=>Q('half',c,[x,y,z],Y,Zh);          // halbes Quadrat stehend, Ebene x
const GX=(c,x,y,z)=>T('tri',c,[x,y,z],[x+1,y,z],[x+.5,y,z+R3]);   // Dreieck stehend, Ebene y
const GY=(c,x,y,z)=>T('tri',c,[x,y,z],[x,y+1,z],[x,y+.5,z+R3]);   // Dreieck stehend, Ebene x
const roofX=(c,x,y,z)=>[Q('sq',c,[x,y,z],X,[0,.5,R3]),Q('sq',c,[x,y+1,z],X,[0,-.5,R3])]; // Satteldach, First entlang x
/* Zelle 1×1: Wände vorn (y), rechts (x+1), hinten (y+1), links (x) */
const cell=(cs,x,y,z,ts=[])=>[W(k(cs,0),x,y,z,ts[0]||'sq'),V(k(cs,1),x+1,y,z,ts[1]||'sq'),W(k(cs,2),x,y+1,z,ts[2]||'sq'),V(k(cs,3),x,y,z,ts[3]||'sq')];
/* lange Spitze an Kante p–q, Spitze in Richtung d */
const tall=(c,p,q,d)=>T('tall',c,p,q,add(mul(add(p,q),.5),mul(nrm(d),TH)));
const tri=(c,p,q,d)=>T('tri',c,p,q,add(mul(add(p,q),.5),mul(nrm(d),R3)));
/* Pyramide liegend (Spitze in x-Richtung d) auf einer senkrechten Fläche in Ebene x */
const pyrSide=(cs,x,y,z,d)=>{const a=[x+d*S2,y+.5,z+.5],P=[[x,y,z],[x,y+1,z],[x,y+1,z+1],[x,y,z+1]];return P.map((p,i)=>T('tri',k(cs,i),p,P[(i+1)%4],a))};
/* Rampe: oben an Kante (x,y..y+1,z), fällt in Richtung d um 0,5 je Quadrat */
const rampX=(c,x,y,z,d=1)=>Q('sq',c,[x,y,z],Y,[d*R3,0,-.5]);
const rampY=(c,x,y,z,d=1)=>Q('sq',c,[x,y,z],X,[0,d*R3,-.5]);
/* Bande senkrecht auf der Rampenkante (Ebene y bzw. x) – halbes Quadrat oder ganzes Quadrat */
const bandeX=(c,x,y,z,d=1,t='half')=>{const h=t==='half'?.5:1;return Q(t,c,[x,y,z],[d*R3,0,-.5],[d*.5*h,0,R3*h])};
const bandeY=(c,x,y,z,d=1,t='half')=>{const h=t==='half'?.5:1;return Q(t,c,[x,y,z],[0,d*R3,-.5],[0,d*.5*h,R3*h])};
/* Sechseck (Seite 1) */
const hexP=(cx,cy,a0=0)=>[0,1,2,3,4,5].map(i=>[cx+Math.cos(a0+i*Math.PI/3),cy+Math.sin(a0+i*Math.PI/3)]);
const hexRing=(cs,cx,cy,z,ts=[],a0=0)=>{const p=hexP(cx,cy,a0);return p.map((a,i)=>{const b=p[(i+1)%6];return Q(ts[i]||'sq',k(cs,i),[a[0],a[1],z],[b[0]-a[0],b[1]-a[1],0],Z)})};
const hexTall=(cs,cx,cy,z,a0=0)=>{const p=hexP(cx,cy,a0),h=Math.sqrt(TH*TH-.75);return p.map((a,i)=>{const b=p[(i+1)%6];return T('tall',k(cs,i),[a[0],a[1],z],[b[0],b[1],z],[cx,cy,z+h])})};
const hexFin=(c,cx,cy,i,a0=0)=>{const p=hexP(cx,cy,a0)[i],u=[p[0]-cx,p[1]-cy];return T('rt',c,[p[0],p[1],0],[p[0],p[1],1],[p[0]+u[0],p[1]+u[1],0])};
/* Teile in Schritte zu höchstens n aufteilen */
const chunk=(a,n=4)=>{const r=[];for(let i=0;i<a.length;i+=n)r.push(a.slice(i,i+n));return r};
/* Körper aus gleichseitigen Dreiecken (Kante 1), auf eine Fläche gelegt */
function polyeder(verts,cs){
  const n=verts.length,f=[];const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let l=j+1;l<n;l++)if([d(verts[i],verts[j]),d(verts[j],verts[l]),d(verts[i],verts[l])].every(x=>Math.abs(x-1)<1e-6))f.push([i,j,l]);
  const [a,b,c]=f[0].map(i=>verts[i]),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  let nn=nrm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);const ce=mul(add(add(a,b),c),1/3);if(nn[0]*ce[0]+nn[1]*ce[1]+nn[2]*ce[2]<0)nn=mul(nn,-1);
  const t=[0,0,-1],ax=[nn[1]*t[2]-nn[2]*t[1],nn[2]*t[0]-nn[0]*t[2],nn[0]*t[1]-nn[1]*t[0]],sn=Math.hypot(...ax),co=nn[0]*t[0]+nn[1]*t[1]+nn[2]*t[2];
  const kx=sn<1e-9?[1,0,0]:mul(ax,1/sn),ang=Math.atan2(sn,co);
  const rot=p=>{const kv=kx[0]*p[0]+kx[1]*p[1]+kx[2]*p[2],cr=[kx[1]*p[2]-kx[2]*p[1],kx[2]*p[0]-kx[0]*p[2],kx[0]*p[1]-kx[1]*p[0]];return[0,1,2].map(i=>p[i]*Math.cos(ang)+cr[i]*Math.sin(ang)+kx[i]*kv*(1-Math.cos(ang)))};
  let P=verts.map(rot);const zm=Math.min(...P.map(p=>p[2]));P=P.map(p=>[p[0],p[1],+(p[2]-zm).toFixed(6)]);
  return f.map(ix=>ix.map(i=>P[i])).sort((A,B)=>A.reduce((s,p)=>s+p[2],0)-B.reduce((s,p)=>s+p[2],0)).map((v,i)=>T('tri',k(cs,i),...v));
}
/* kleines Auto (Fahrgestell + Kabine + Motorhaube), Front in +x */
function auto(x,y,c1,c2,fenster=true,licht=null){
  const s=[[car(x,y,c1)],
    [V(c1,x,y,HC),W(c2,x,y,HC,fenster?'win':'sq'),W(c2,x,y+1,HC,fenster?'win':'sq')],
    [HW(c1,x+1,y,HC),HW(c1,x+1,y+1,HC),HV(c1,x+2,y,HC)],
    [F(c2,x+1,y,HC+.5),HV(c2,x+1,y,HC+.5)],
    [F(c1,x,y,HC+1)]];
  if(licht)s[4].push(GY(licht,x+1,y,HC+1));
  return s}

const M=[];
const m=(id,name,thema,th,steps,d)=>M.push({id,name,thema,th,steps,d});
const a=R3;

/* ───────── Matchbox: Garagen, Tunnel, Rampen ───────── */
m('garage','Kleine Garage','Matchbox',-.9,[
  [V('b',1,0,0),W('r',0,0,0)],[W('r',0,1,0)],[F('y',0,0,1)],pyr('tri',0,0,1,'or',.707)]);

m('tunnel','Autotunnel','Matchbox',-.5,[
  [W('g',0,0,0),W('g',0,1,0),F('b',0,0,1)],[W('t',1,0,0),W('t',1,1,0),F('b',1,0,1)],
  [W('g',2,0,0),W('g',2,1,0),F('b',2,0,1)],[GY('y',0,0,1),GY('y',3,0,1)]]);

m('waschanlage','Waschanlage','Matchbox',-.55,[
  [W('t',0,0,0),V('b',0,0,0,'door'),W('t',0,1,0)],[W('t',1,0,0,'win'),W('t',1,1,0,'win'),V('b',2,0,0,'door')],
  [GY('y',0,0,1),GY('y',2,0,1)],roofX('k',0,0,1),roofX('k',1,0,1)]);

m('tankstelle','Tankstelle','Matchbox',-.6,[
  [V('r',0,0,0),V('r',2,0,0),F('y',0,0,1),F('y',1,0,1)],
  [W('b',2,0,0,'door'),W('b',2,1,0),V('b',3,0,0)],[F('y',2,0,1)],
  [T('tall','g',[3,0,1],[3,1,1],[3,.5,1+TH])]]);

m('bruecke','Brücke mit Rampen','Matchbox',-.45,[
  [V('r',2*a,0,0),V('r',2*a+2,0,0),F('b',2*a,0,1),F('b',2*a+1,0,1)],
  [rampX('y',2*a,0,1,-1),rampX('y',a,0,.5,-1),HV('o',a,0,0)],
  [rampX('y',2*a+2,0,1,1),rampX('y',3*a+2,0,.5,1),HV('o',3*a+2,0,0)],
  [HW('g',2*a,0,1),HW('g',2*a+1,0,1),HW('g',2*a,1,1),HW('g',2*a+1,1,1)]]);

m('garagendach','Garagen mit Dachparkplatz','Matchbox',-.75,[
  [W('b',0,1,0),V('r',0,0,0),V('r',1,0,0)],[W('b',1,1,0),W('b',2,1,0),V('r',2,0,0),V('r',3,0,0)],
  [F('y',0,0,1),F('y',1,0,1),F('y',2,0,1)],
  [rampX('g',3,0,1,1),HV('o',3+a,0,0)],[rampX('g',3+a,0,.5,1)],
  [HW('t',0,1,1),HW('t',1,1,1),HW('t',2,1,1)],[GY('k',0,0,1)]]);

/* Parkhaus: 2 Decks 4×2, Rampe vorn (Boden → Deck 1), Rampe hinten (Deck 1 → Deck 2) */
{const b=3-2*a;
m('parkhaus','Parkhaus mit zwei Rampen','Matchbox',-.75,[
  [W('b',0,2,0),W('b',1,2,0),V('b',0,0,0),V('b',0,1,0)],[W('b',2,2,0),W('b',3,2,0),V('b',4,1,0)],
  [F('t',0,0,1),F('t',1,0,1),F('t',0,1,1),F('t',1,1,1)],[F('t',2,0,1),F('t',3,0,1),F('t',2,1,1),F('t',3,1,1)],
  [F('o',3,-1,1),W('k',3,-1,0),V('k',4,-1,0)],
  [rampX('y',3,-1,1,-1),HV('k',3-a,-1,0),rampX('y',3-a,-1,.5,-1)],
  [bandeX('r',3,-1,1,-1),bandeX('r',3-a,-1,.5,-1)],
  [W('p',0,2,1),W('p',1,2,1),V('p',0,0,1),V('p',0,1,1)],[W('p',2,2,1),V('p',4,1,1)],
  [F('o',3,2,1),W('k',3,3,0),V('k',4,2,0)],
  [V('k',3-a,2,0),HV('k',3-a,2,1)],
  [F('g',0,0,2),F('g',1,0,2),F('g',0,1,2),F('g',1,1,2)],[F('g',2,0,2),F('g',3,0,2),F('g',2,1,2),F('g',3,1,2)],
  [W('k',b-1,3,0),W('k',b-1,3,1),F('o',b-1,2,2)],
  [rampX('y',b,2,2,1),rampX('y',3-a,2,1.5,1)],
  [bandeX('r',b,3,2,1),bandeX('r',3-a,3,1.5,1)],
  [GY('b',0,0,2),GY('b',0,1,2)]],3);}

/* ───────── Murmelbahnen (nur aus normalen Steinen) ───────── */
m('kugelrutsche','Kleine Kugelrutsche','Murmelbahn',-.5,[
  cell('b',0,0,0),[F('y',0,0,1),V('r',0,0,1)],
  [rampX('g',1,0,1,1),HV('o',1+a,0,0)],[bandeX('t',1,0,1,1),bandeX('t',1,1,1,1)],
  [rampX('g',1+a,0,.5,1)],[bandeX('t',1+a,0,.5,1),bandeX('t',1+a,1,.5,1)],
  [F('y',1+2*a,0,0),V('r',2+2*a,0,0)]]);

m('kugelbahn','Lange Kugelbahn','Murmelbahn',-.45,[
  cell('b',0,0,0),cell('t',0,0,1),[F('y',0,0,2),V('r',0,0,2),W('r',0,0,2),W('r',0,1,2)],
  [V('o',1+a,0,0),HV('o',1+a,0,1),rampX('g',1,0,2,1)],[bandeX('k',1,0,2,1),bandeX('k',1,1,2,1)],
  [V('o',1+2*a,0,0),rampX('g',1+a,0,1.5,1)],[bandeX('k',1+a,0,1.5,1),bandeX('k',1+a,1,1.5,1)],
  [HV('o',1+3*a,0,0),rampX('g',1+2*a,0,1,1)],[bandeX('k',1+2*a,0,1,1),bandeX('k',1+2*a,1,1,1)],
  [rampX('g',1+3*a,0,.5,1)],[bandeX('k',1+3*a,0,.5,1),bandeX('k',1+3*a,1,.5,1)],
  [F('y',1+4*a,0,0),V('r',2+4*a,0,0)]]);

/* Große Kugelbahn: drei Türme, zwei Kurven, Ecken mit rechtwinkligen Dreiecken als Prellbock */
{const t2=1+2*a;
m('kugelturm','Große Kugelbahn mit Kurven','Murmelbahn',-.9,[
  cell('b',0,0,0),cell('t',0,0,1),cell('b',0,0,2),[F('y',0,0,3),V('r',0,0,3),W('r',0,0,3),W('r',0,1,3)],
  cell('p',t2,0,0),cell('k',t2,0,1),[F('y',t2,0,2),V('r',t2+1,0,2),T('rt','r',[t2+1,0,2],[t2,0,2],[t2+1,0,3])],
  [V('o',1+a,0,0),V('o',1+a,0,1),HV('o',1+a,0,2)],
  [rampX('g',1,0,3,1),rampX('g',1+a,0,2.5,1)],
  [bandeX('t',1,0,3,1,'sq'),bandeX('t',1+a,0,2.5,1,'sq')],[bandeX('t',1,1,3,1,'sq'),bandeX('t',1+a,1,2.5,1,'sq')],
  cell('b',t2,t2,0),[F('y',t2,t2,1),W('r',t2,t2+1,1),T('rt','r',[t2+1,t2+1,1],[t2+1,t2,1],[t2+1,t2+1,2])],
  [W('o',t2,1+a,0),HW('o',t2,1+a,1)],
  [rampY('g',t2,1,2,1),rampY('g',t2,1+a,1.5,1)],
  [bandeY('t',t2,1,2,1,'sq'),bandeY('t',t2,1+a,1.5,1,'sq')],[bandeY('t',t2+1,1,2,1,'sq'),bandeY('t',t2+1,1+a,1.5,1,'sq')],
  [HV('o',t2-a,t2,0),rampX('g',t2,t2,1,-1),rampX('g',t2-a,t2,.5,-1)],
  [bandeX('k',t2,t2,1,-1),bandeX('k',t2-a,t2,.5,-1),bandeX('k',t2,t2+1,1,-1),bandeX('k',t2-a,t2+1,.5,-1)],
  [F('y',0,t2,0),V('r',0,t2,0)]],3);}

/* ───────── Fahrzeuge ───────── */
m('rennauto','Rennauto','Fahrzeuge',-.6,[
  [car(0,0,'r')],[HW('r',0,0,HC),HW('r',0,1,HC),HV('r',0,0,HC)],[F('y',0,0,HC+.5)],
  [Q('sq','r',[1,0,HC+.5],Y,[a,0,-.5])],[GY('t',1,0,HC+.5),Q('half','k',[0,0,HC+.5],Y,[-.5*Math.cos(.35),0,.5*Math.sin(.35)])]]);

m('bus','Bus','Fahrzeuge',-.55,[
  [car(0,0,'y'),car(2,0,'y')],[W('o',0,0,HC),W('o',0,1,HC),V('o',0,0,HC)],
  [W('o',1,0,HC,'win'),W('o',1,1,HC,'win')],[W('o',2,0,HC,'win'),W('o',2,1,HC,'win')],
  [W('o',3,0,HC,'door'),W('o',3,1,HC),V('t',4,0,HC)],
  [F('y',0,0,HC+1),F('y',1,0,HC+1),F('y',2,0,HC+1),F('y',3,0,HC+1)]]);

m('zug','Zug mit zwei Wagen','Fahrzeuge',-.5,[
  [car(4,0,'r')],[V('r',4,0,HC),W('r',4,0,HC,'win'),W('r',4,1,HC,'win')],
  [HW('b',5,0,HC),HW('b',5,1,HC),HV('b',6,0,HC)],[F('b',5,0,HC+.5),HV('r',5,0,HC+.5),F('y',4,0,HC+1)],
  pyr('tri',5,0,HC+.5,'k',.707),[T('tri','y',[6,0,HC],[6,1,HC],[6+Math.sqrt(.75-HC*HC),.5,0])],
  [car(2,0,'b')],[W('g',2,0,HC),W('g',2,1,HC),V('g',2,0,HC)],[W('g',3,0,HC,'door'),W('g',3,1,HC,'door')],
  [F('y',2,0,HC+1),F('y',3,0,HC+1)],
  [car(0,0,'g')],[HW('o',0,0,HC),HW('o',1,0,HC),HV('o',0,0,HC)],[HW('o',0,1,HC),HW('o',1,1,HC)],
  pyr('tri',0,0,HC+.5,'p',.707),pyr('tri',1,0,HC+.5,'t',.707)]);

m('flugzeug','Flugzeug','Fahrzeuge',-.6,[
  [W('b',0,0,0),V('b',0,0,0),W('b',0,1,0)],[W('b',1,0,0,'win'),W('b',1,1,0,'win')],[W('b',2,0,0,'win'),W('b',2,1,0,'win')],
  [F('t',0,0,1),F('t',1,0,1),F('t',2,0,1)],pyrSide('r',3,0,0,1),
  [F('y',1,-1,0),F('y',2,-1,0),F('y',1,1,0),F('y',2,1,0)],
  [T('rt','o',[1,-1,0],[2,-1,0],[1,-2,0]),T('rt','o',[1,2,0],[2,2,0],[1,3,0])],
  [T('rt','o',[0,0,1],[0,1,1],[-1,0,1]),T('tall','r',[0,0,1],[0,1,1],[0,.5,1+TH])]]);

m('schiff','Dampfer','Fahrzeuge',-.55,[
  [W('r',0,0,0),V('r',0,0,0),W('r',0,1,0)],[W('r',1,0,0),W('r',1,1,0)],[W('r',2,0,0),W('r',2,1,0)],
  [Q('sq','r',[3,0,0],[a,.5,0],Z),Q('sq','r',[3,1,0],[a,-.5,0],Z)],
  [F('t',0,0,1),F('t',1,0,1),F('t',2,0,1),T('tri','t',[3,0,1],[3,1,1],[3+a,.5,1])],
  [W('y',0,0,1,'win'),W('y',1,0,1,'win'),V('y',0,0,1)],[W('y',0,1,1),W('y',1,1,1),V('y',2,0,1)],
  [F('y',0,0,2),F('y',1,0,2)],cell('k',1,0,2)]);

/* ───────── Baustelle ───────── */
m('kipplaster','Kipplaster','Baustelle',-.6,[
  [car(0,0,'y')],[V('o',1,0,HC),W('o',1,0,HC),W('o',1,1,HC)],[V('o',2,0,HC,'win'),F('o',1,0,HC+1)],
  [HW('r',0,0,HC),HW('r',0,1,HC),HV('r',0,0,HC)],pyr('tri',0,0,HC+.5,'y',.707)]);

{const dx=Math.sqrt(1-(HC+.5)**2);
m('bagger','Kleiner Bagger','Baustelle',-.6,[
  [car(0,0,'y')],[V('o',0,0,HC),W('o',0,0,HC,'win'),W('o',0,1,HC)],[V('o',1,0,HC,'win'),F('y',0,0,HC+1)],
  [F('y',1,0,HC)],[Q('half','o',[2,.25,HC],[a,0,.5],[0,.5,0])],
  [Q('half','o',[2+a,.25,HC+.5],[dx,0,-(HC+.5)],[0,.5,0]),Q('half','r',[2+a+dx,.25,0],X,[0,.5,0])],
  [GY('r',0,0,HC+1)]]);}

{const z0=HC,yy=[[0,z0],[1,z0],[1.5,z0+a],[1,z0+2*a],[0,z0+2*a],[-.5,z0+a]],C=[.5,z0+a];
 const face=(i,c)=>{const p=yy[i],q=yy[(i+1)%6];return Q('sq',c,[0,p[0],p[1]],X,[0,q[0]-p[0],q[1]-p[1]])};
 const cap=(x,i,c)=>{const p=yy[i],q=yy[(i+1)%6];return T('tri',c,[x,C[0],C[1]],[x,p[0],p[1]],[x,q[0],q[1]])};
m('betonmischer','Betonmischer','Baustelle',-.6,[
  [car(0,0,'b')],[face(0,'o'),face(1,'y'),face(5,'y')],[face(2,'o'),face(3,'y'),face(4,'o')],
  [cap(0,0,'r'),cap(0,1,'r'),cap(0,2,'r')],[cap(0,3,'r'),cap(0,4,'r'),cap(0,5,'r')],
  [cap(1,0,'r'),cap(1,1,'r'),cap(1,2,'r')],[cap(1,3,'r'),cap(1,4,'r'),cap(1,5,'r')],
  [W('b',1,0,HC),W('b',1,1,HC),V('b',2,0,HC,'win')],[F('b',1,0,HC+1)]]);}

m('kran','Baukran','Baustelle',-.5,[
  cell('y',0,0,0),[fin(0,0,-1,-1,'r'),fin(1,0,1,-1,'r'),fin(1,1,1,1,'r'),fin(0,1,-1,1,'r')],
  cell('o',0,0,1),cell('y',0,0,2),cell('o',0,0,3),[F('r',0,0,4)],
  [F('y',1,0,4),F('r',-1,0,4)],[V('b',-1,0,3),T('tri','y',[2,0,4],[2,1,4],[2+a,.5,4])],
  [HV('t',2,0,3.5)],pyr('tri',0,0,4,'r',.707)]);

/* ───────── Feuerwehr und Polizei ───────── */
m('polizeiauto','Polizeiauto','Feuerwehr & Polizei',-.6,auto(0,0,'b','t',true,'b'));

{const xc=1+Math.sqrt(4-.25),U=[(xc-1)/2,0,.25];
m('leiterwagen','Feuerwehr mit Leiter','Feuerwehr & Polizei',-.55,[
  [car(0,0,'r'),car(2,0,'r')],
  [HW('r',0,0,HC),HW('r',1,0,HC),HV('r',0,0,HC)],[HW('r',0,1,HC),HW('r',1,1,HC),HV('r',2,0,HC)],
  [F('y',0,0,HC+.5),F('y',1,0,HC+.5)],
  [W('r',xc,0,HC,'door'),W('r',xc,1,HC,'door'),V('r',xc,0,HC)],[V('r',xc+1,0,HC,'win'),F('r',xc,0,HC+1)],
  [Q('half','y',[1,.25,HC+.5],U,[0,.5,0])],[Q('half','y',[1+U[0],.25,HC+.75],U,[0,.5,0])],
  [GY('b',xc+1,0,HC+1)]]);}

m('polizeistation','Polizeistation mit Auto','Feuerwehr & Polizei',-.6,[
  [W('b',0,0,0,'door'),V('b',0,0,0),W('b',0,1,0)],[W('b',1,0,0,'win'),W('b',1,1,0),V('b',2,0,0)],
  [F('t',0,0,1),F('t',1,0,1)],
  [W('t',0,0,1,'win'),V('t',0,0,1),W('t',0,1,1)],[W('t',1,0,1,'win'),W('t',1,1,1),V('t',2,0,1)],
  [F('b',0,0,2),F('b',1,0,2)],pyr('tri',0,0,2,'bt',.707),
  ...auto(0,-1.6,'b','t',false,'b')]);

m('feuerwache','Feuerwache mit Turm und Auto','Feuerwehr & Polizei',-.6,[
  [W('r',0,0,0,'door'),V('r',0,0,0),V('r',0,1,0)],[W('r',1,0,0,'door'),W('r',2,0,0,'door'),V('r',3,0,0)],
  [W('r',0,2,0),W('r',1,2,0),W('r',2,2,0),V('r',3,1,0)],
  [F('y',0,0,1),F('y',1,0,1),F('y',2,0,1)],[F('y',0,1,1),F('y',1,1,1),F('y',2,1,1)],
  [W('o',0,0,1,'win'),W('o',1,0,1,'win'),W('o',2,0,1,'win')],[V('o',0,0,1),V('o',0,1,1),V('o',3,0,1),V('o',3,1,1)],
  [W('o',0,2,1),W('o',1,2,1),W('o',2,2,1)],
  [F('r',0,0,2),F('r',1,0,2),F('r',2,0,2)],[F('r',0,1,2),F('r',1,1,2),F('r',2,1,2)],
  [W('t',3,0,0),W('t',3,1,0),V('t',4,0,0)],[W('t',3,0,1),W('t',3,1,1),V('t',4,0,1)],
  cell('t',3,0,2),cell('t',3,0,3,['win']),pyr('tall',3,0,4,'r',1.6),pyr('tri',0,0,2,'bt',.707),
  [car(0,-1.6,'r')],[V('r',1,-1.6,HC),W('r',1,-1.6,HC),W('r',1,-.6,HC),V('r',2,-1.6,HC)],
  [HW('y',0,-1.6,HC),HW('y',0,-.6,HC),HV('y',0,-1.6,HC)],[F('r',1,-1.6,HC+1),GY('b',2,-1.6,HC+1)]],3);

/* ───────── Häuser, Burgen, Türme ───────── */
m('haeuschen','Häuschen','Häuser & Burgen',-.55,[
  [W('k',0,0,0,'door'),V('b',1,0,0)],[W('b',0,1,0),V('b',0,0,0,'win')],
  [GY('o',0,0,1),GY('o',1,0,1)],roofX('r',0,0,1)]);

m('turm','Turm','Häuser & Burgen',-.5,[cell('b',0,0,0,['door']),cell('t',0,0,1,['win']),pyr('tall',0,0,2,'pr',1.6)]);

m('zirkuszelt','Zirkuszelt','Häuser & Burgen',-.5,[
  ...chunk(hexRing('ry',0,0,0,['door']),3),...chunk(hexTall('ry',0,0,1),3)]);

m('haus2','Haus mit zwei Etagen und Baum','Häuser & Burgen',-.55,[
  [W('b',0,0,0,'door'),V('b',0,0,0),W('b',0,1,0)],[W('b',1,0,0,'win'),W('b',1,1,0),V('b',2,0,0)],
  [F('y',0,0,1),F('y',1,0,1)],
  [W('t',0,0,1,'win'),V('t',0,0,1),W('t',0,1,1)],[W('t',1,0,1,'win'),W('t',1,1,1),V('t',2,0,1)],
  [GY('o',0,0,2),GY('o',2,0,2)],roofX('r',0,0,2),roofX('r',1,0,2),pyr('tall',3.2,0,0,'g',1.6)]);

m('leuchtturm','Leuchtturm','Häuser & Burgen',-.5,[
  ...chunk(hexRing('r',0,0,0,['door']),3),...chunk(hexRing('y',0,0,1),3),...chunk(hexRing('r',0,0,2),3),
  ...chunk(hexRing('y',0,0,3,['win','','','win']),3),...chunk(hexTall('r',0,0,4),3)]);

m('hochhaus','Hochhaus','Häuser & Burgen',-.55,[
  ...[0,1,2,3,4].flatMap(z=>{const c=z%2?'t':'b',t0=z===0?'door':'sq',t1=z===0?'door':z>0?'win':'sq';
    return[[W(c,0,0,z,t0),W(c,1,0,z,z===0?'door':z===2||z===4?'win':'sq'),V(c,0,0,z),V(c,0,1,z)],[W(c,0,2,z),W(c,1,2,z),V(c,2,0,z),V(c,2,1,z,z===1||z===3?'win':'sq')]]}),
  [F('y',0,0,5),F('y',1,0,5),F('y',0,1,5),F('y',1,1,5)],cell('r',0,0,5),pyr('tall',0,0,6,'y',1.6)],3);

m('bauernhof','Bauernhof mit Scheune, Silo und Traktor','Häuser & Burgen',-.55,[
  [W('r',0,0,0,'door'),W('r',1,0,0,'door'),V('r',0,0,0)],[V('r',0,1,0),W('r',0,2,0),W('r',1,2,0)],[V('r',2,0,0),V('r',2,1,0)],
  [T('tri','y',[0,0,1],[0,1,1],[0,.5,1+a]),T('tri','y',[0,1,1],[0,2,1],[0,1.5,1+a]),T('tri','y',[2,0,1],[2,1,1],[2,.5,1+a]),T('tri','y',[2,1,1],[2,2,1],[2,1.5,1+a])],
  [Q('sq','o',[0,0,1],X,[0,.5,a]),Q('sq','o',[1,0,1],X,[0,.5,a]),Q('sq','o',[0,2,1],X,[0,-.5,a]),Q('sq','o',[1,2,1],X,[0,-.5,a])],
  [T('tri','y',[0,.5,1+a],[0,1,1],[0,1.5,1+a]),T('tri','y',[0,.5,1+a],[0,1.5,1+a],[0,1,1+2*a]),T('tri','y',[2,.5,1+a],[2,1,1],[2,1.5,1+a]),T('tri','y',[2,.5,1+a],[2,1.5,1+a],[2,1,1+2*a])],
  [Q('sq','o',[0,.5,1+a],X,[0,.5,a]),Q('sq','o',[1,.5,1+a],X,[0,.5,a]),Q('sq','o',[0,1.5,1+a],X,[0,-.5,a]),Q('sq','o',[1,1.5,1+a],X,[0,-.5,a])],
  ...chunk(hexRing('b',3.6,1,0),3),...chunk(hexRing('t',3.6,1,1),3),...chunk(hexRing('b',3.6,1,2),3),...chunk(hexTall('g',3.6,1,3),3),
  ...auto(0,-1.8,'g','g',true,'o')],3);

/* Burg: vier Ecktürme, Mauern mit Zinnen, Tor */
const burgBasis=(dach=true)=>[
  cell('b',0,0,0),cell('b',3,0,0),cell('b',0,3,0),cell('b',3,3,0),
  [W('y',1,0,0,'door'),W('y',2,0,0,'door')],[V('g',0,1,0),V('g',0,2,0)],[V('g',4,1,0),V('g',4,2,0)],[W('g',1,4,0),W('g',2,4,0)]];
const burgOben=()=>[cell('t',0,0,1,['win']),cell('t',3,0,1,['win']),cell('t',0,3,1,['','','win']),cell('t',3,3,1,['','','win'])];
const zinnen=()=>[[HW('o',1,0,1),HW('o',2,0,1),HW('o',1,4,1),HW('o',2,4,1)],[HV('o',0,1,1),HV('o',0,2,1),HV('o',4,1,1),HV('o',4,2,1)]];
const turmDach=()=>[pyr('tall',0,0,2,'rp',1.6),pyr('tall',3,0,2,'rp',1.6),pyr('tall',0,3,2,'rp',1.6),pyr('tall',3,3,2,'rp',1.6)];
m('burg','Burg mit vier Türmen','Häuser & Burgen',-.6,[...burgBasis(),...burgOben(),...zinnen(),...turmDach()],3);

m('schloss','Großes Schloss','Häuser & Burgen',-.6,[...burgBasis(),
  [W('k',1,1,0,'door'),W('k',2,1,0,'door'),V('k',1,1,0),V('k',3,1,0)],[V('k',1,2,0),V('k',3,2,0),W('k',1,3,0),W('k',2,3,0)],
  ...burgOben(),
  [W('p',1,1,1),W('p',2,1,1),V('p',1,1,1),V('p',3,1,1)],[V('p',1,2,1),V('p',3,2,1),W('p',1,3,1),W('p',2,3,1)],
  [W('k',1,1,2),W('k',2,1,2),V('k',1,1,2),V('k',3,1,2)],[V('k',1,2,2),V('k',3,2,2),W('k',1,3,2),W('k',2,3,2)],
  ...zinnen(),[F('y',1,1,3),F('y',2,1,3),F('y',1,2,3),F('y',2,2,3)],...turmDach(),
  pyr('tri',1,1,3,'r',.707),pyr('tri',2,1,3,'o',.707),pyr('tri',1,2,3,'o',.707),pyr('tri',2,2,3,'r',.707),
  [F('o',1,-1,0),F('o',2,-1,0)]],3);

/* ───────── Weltall ───────── */
m('minirakete','Mini-Rakete','Weltall',-.6,[cell('b',0,0,0,['win']),
  [fin(0,0,-1,-1,'o'),fin(1,0,1,-1,'o'),fin(1,1,1,1,'o'),fin(0,1,-1,1,'o')],pyr('tall',0,0,1,'rp',1.6)]);

m('grosserakete','Große Rakete mit Startturm','Weltall',-.35,[
  ...chunk(hexRing('b',0,0,0),3),[hexFin('o',0,0,0),hexFin('o',0,0,1),hexFin('o',0,0,2),hexFin('o',0,0,3)],
  ...chunk(hexRing('t',0,0,1,['','win','','','','']),3),...chunk(hexRing('b',0,0,2),3),...chunk(hexRing('t',0,0,3,['','','win','','','']),3),
  ...chunk(hexTall('rk',0,0,4),3),
  ...[0,1,2,3].map(z=>[V('o',-.5,-1-a,z),V('o',.5,-1-a,z),W('r',-.5,-1-a,z)]),
  [F('y',-.5,-1-a,4)],pyr('tri',-.5,-1-a,4,'r',.707)],3);

/* ───────── Tiere ───────── */
m('schildkroete','Schildkröte','Tiere',-.6,[
  [F('g',0,0,0)],[HW('t',0,0,0),HW('t',0,1,0),HV('t',0,0,0),HV('t',1,0,0)],pyr('tri',0,0,.5,'gt',.707),
  [T('tri','y',[0,0,0],[1,0,0],[.5,-a,0]),T('tri','y',[0,1,0],[1,1,0],[.5,1+a,0]),T('tri','o',[1,0,0],[1,1,0],[1+a,.5,0]),T('tri','y',[0,0,0],[0,1,0],[-a,.5,0])]]);

m('pinguin','Pinguin','Tiere',-.35,[cell('btbb',0,0,0),cell('btbb',0,0,1),
  [T('rt','b',[1,0,1],[1,0,2],[1,-1,1]),T('rt','b',[1,1,1],[1,1,2],[1,2,1])],pyr('tri',0,0,2,'b',.707),
  [T('tri','o',[1,0,2],[1,1,2],[1+a,.5,2])]]);

m('hund','Hund','Tiere',-.45,[
  [W('o',0,0,0,'door'),W('o',0,1,0,'door'),F('o',0,0,1)],[W('o',1,0,0,'door'),W('o',1,1,0,'door'),F('o',1,0,1)],
  [HV('o',0,0,.5),HV('o',2,0,.5)],
  [W('y',0,0,1),W('y',1,0,1),V('y',0,0,1)],[W('y',0,1,1),W('y',1,1,1),V('y',2,0,1)],[F('o',0,0,2),F('o',1,0,2)],
  cell('y',0,0,2),[F('o',0,0,3)],[GX('o',0,0,3),GX('o',0,1,3)],pyrSide('r',0,0,2,-1),
  [tall('o',[2,0,2],[2,1,2],[1,0,1])]]);

m('elefant','Elefant','Tiere',-.5,[
  [W('p',0,0,0,'door'),W('p',0,1,0,'door'),F('t',0,0,1)],[W('p',1,0,0,'door'),W('p',1,1,0,'door'),F('t',1,0,1)],
  [W('p',0,0,1),W('p',1,0,1),V('p',0,0,1)],[W('p',0,1,1),W('p',1,1,1),V('p',2,0,1)],[F('t',0,0,2),F('t',1,0,2)],
  [F('p',-1,0,2),W('p',-1,0,1),W('p',-1,1,1),V('p',-1,0,1)],
  [Q('sq','k',[0,0,1],[.5,-a,0],Z),Q('sq','k',[0,1,1],[.5,a,0],Z)],
  [T('tall','b',[-1,0,1],[-1,1,1],[-1-Math.sqrt(TH*TH-1),.5,0])],[tri('p',[2,0,1],[2,1,1],[1,0,-1])]]);

m('giraffe','Giraffe','Tiere',-.45,[
  [V('y',0,0,0),V('y',2,0,0)],
  [T('rt','o',[0,0,0],[0,0,1],[0,-1,0]),T('rt','o',[0,1,0],[0,1,1],[0,2,0]),T('rt','o',[2,0,0],[2,0,1],[2,-1,0]),T('rt','o',[2,1,0],[2,1,1],[2,2,0])],
  [V('y',0,0,1),V('y',2,0,1)],[F('o',0,0,2),F('o',1,0,2)],
  [W('y',0,0,2),W('y',1,0,2),V('y',0,0,2)],[W('y',0,1,2),W('y',1,1,2),V('y',2,0,2)],[F('o',0,0,3),F('o',1,0,3)],
  cell('yoyo',1,0,3),cell('oyoy',1,0,4),
  [F('y',1,0,5),F('y',2,0,5),V('y',3,0,4),W('y',2,0,4)],[W('y',2,1,4),GX('o',1,0,5),GX('o',1,1,5)],
  [tri('o',[0,0,3],[0,1,3],[-1,0,-1])]],3);

m('krokodil','Krokodil','Tiere',-.5,[
  [HW('g',0,0,0),HW('g',1,0,0),HV('g',0,0,0)],[HW('g',0,1,0),HW('g',1,1,0)],
  [HW('g',2,0,0),HW('g',3,0,0),HW('g',2,1,0),HW('g',3,1,0)],[HV('g',4,0,0)],
  [F('t',0,0,.5),F('t',1,0,.5),F('t',2,0,.5),F('t',3,0,.5)],
  [T('tri','g',[0,0,0],[1,0,0],[.5,-a,0]),T('tri','g',[3,0,0],[4,0,0],[3.5,-a,0]),T('tri','g',[0,1,0],[1,1,0],[.5,1+a,0]),T('tri','g',[3,1,0],[4,1,0],[3.5,1+a,0])],
  [GX('y',0,0,.5),GX('y',1,0,.5),GX('y',2,0,.5)],[GX('y',0,1,.5),GX('y',1,1,.5),GX('y',2,1,.5)],
  [GX('o',3,0,.5),GX('o',3,1,.5)],
  [T('tall','g',[4,0,.5],[4,1,.5],[4+Math.sqrt(TH*TH-.25),.5,0]),T('tall','g',[0,0,.5],[0,1,.5],[-Math.sqrt(TH*TH-.25),.5,0])]]);

/* ───────── Dinos ───────── */
m('stegosaurus','Stegosaurus','Dinos',-.5,[
  [W('g',0,0,0),V('g',0,0,0),W('g',0,1,0)],[W('g',1,0,0),W('g',1,1,0)],[W('g',2,0,0),W('g',2,1,0),V('g',3,0,0)],
  [...roofX('t',0,0,1),GY('t',0,0,1)],[...roofX('t',1,0,1)],[...roofX('t',2,0,1),GY('t',3,0,1)],
  [0,1,2].map(x=>T('tri','o',[x,.5,1+a],[x+1,.5,1+a],[x+.5,.5,1+2*a])),
  [T('tall','g',[0,0,1],[0,1,1],[-Math.sqrt(TH*TH-1),.5,0]),T('tall','g',[3,0,1],[3,1,1],[3+Math.sqrt(TH*TH-1),.5,0])],
  [T('tri','y',[0,0,0],[1,0,0],[.5,-a,0]),T('tri','y',[2,0,0],[3,0,0],[2.5,-a,0]),T('tri','y',[0,1,0],[1,1,0],[.5,1+a,0]),T('tri','y',[2,1,0],[3,1,0],[2.5,1+a,0])]]);

m('trex','T-Rex','Dinos',-.55,[
  [W('g',1,0,0,'door'),W('g',1,1,0,'door'),V('g',1,0,0),V('g',2,0,0)],[F('t',1,0,1)],[F('t',0,0,1),F('t',2,0,1)],
  [W('g',0,0,1),W('g',0,1,1),V('g',0,0,1)],[W('g',1,0,1),W('g',1,1,1)],[W('g',2,0,1),W('g',2,1,1),V('r',3,0,1)],
  [F('g',0,0,2),F('g',1,0,2),F('g',2,0,2)],[GX('y',2,0,2),GX('y',2,1,2)],
  [T('tri','y',[3,0,1],[3,1,1],[3,.5,1-a])],[T('tall','g',[0,0,1],[0,1,1],[-Math.sqrt(TH*TH-1),.5,0])]]);

m('langhals','Langhals-Dino','Dinos',-.45,[
  [W('g',0,0,0,'door'),V('g',0,0,0),W('g',0,1,0,'door')],[W('g',1,0,0),W('g',1,1,0)],[W('g',2,0,0,'door'),W('g',2,1,0,'door'),V('g',3,0,0)],
  [F('t',0,0,1),F('t',1,0,1),F('t',2,0,1)],
  [W('t',0,0,1),W('t',1,0,1),W('t',2,0,1)],[W('t',0,1,1),W('t',1,1,1),W('t',2,1,1)],[V('t',0,0,1),V('t',3,0,1)],
  [F('g',0,0,2),F('g',1,0,2),F('g',2,0,2)],
  cell('g',0,0,2),cell('t',0,0,3),cell('g',0,0,4),
  [F('t',0,0,5),F('g',-1,0,5)],[V('g',-1,0,4),W('g',-1,0,4),W('g',-1,1,4)],
  [GX('o',1,0,2),GX('o',2,0,2),GX('o',1,1,2),GX('o',2,1,2)],
  [T('tall','g',[3,0,1],[3,1,1],[3+Math.sqrt(TH*TH-1),.5,0])]],3);

/* ───────── Weihnachten, Formen, Roboter ───────── */
{const tier=z=>{const E=[[[0,0,z],[1,0,z],[0,-1,0]],[[1,0,z],[1,1,z],[1,0,0]],[[1,1,z],[0,1,z],[0,1,0]],[[0,1,z],[0,0,z],[-1,0,0]]];
  return E.map(([p,q,o],i)=>tall(z===2?'t':'g',p,q,[o[0]*R3,o[1]*R3,-.5]))};
m('tannenbaum','Tannenbaum','Formen & Fest',-.6,[cell('o',0,0,0),tier(1),cell('o',0,0,1),tier(2),cell('o',0,0,2),tier(3),pyr('tall',0,0,3,'y',1.6)]);}

m('roboter','Kleiner Roboter','Formen & Fest',-.6,[
  cell('b',0,0,0),cell('b',2,0,0),[F('t',0,0,1),F('t',1,0,1),F('t',2,0,1)],
  [W('t',0,0,1),W('t',1,0,1,'win'),W('t',2,0,1)],[W('t',0,1,1),W('t',1,1,1),W('t',2,1,1)],[V('t',0,0,1),V('t',3,0,1)],
  [F('b',0,0,2),F('b',1,0,2),F('b',2,0,2)],cell('y',1,0,2,['win']),[F('y',1,0,3)],pyr('tri',1,0,3,'r',.707),
  [tall('o',[0,0,2],[0,1,2],[-.34,0,-.94]),tall('o',[3,0,2],[3,1,2],[.34,0,-.94])]]);

m('diamant','Diamant','Formen & Fest',-.5,chunk(polyeder([[S2,0,0],[-S2,0,0],[0,S2,0],[0,-S2,0],[0,0,S2],[0,0,-S2]],'tb'),3));

{const g=(1+Math.sqrt(5))/2,V0=[];[1,-1].forEach(s=>[1,-1].forEach(t=>{V0.push([0,s*.5,t*g/2],[s*.5,t*g/2,0],[t*g/2,0,s*.5])}));
m('ball','Ball aus 20 Dreiecken','Formen & Fest',-.5,chunk(polyeder(V0,'rybgpo'),4));}

/* ───────── Runde 12: größere Modelle nach typischen Magnetbau-Vorlagen ───────── */
/* Großer Roboter: Beine, Rumpf, Arme mit Greifern, Kopf mit Augen, Antenne und Ohren */
m('grossroboter','Großer Roboter','Formen & Fest',-.6,[
  cell('b',0,0,0),cell('b',2,0,0),[F('r',0,-1,0),F('r',2,-1,0)],cell('t',0,0,1),cell('t',2,0,1),
  [F('y',0,0,2),F('y',1,0,2),F('y',2,0,2)],
  [W('p',0,0,2),W('p',1,0,2,'win'),W('p',2,0,2)],[W('p',0,1,2),W('p',1,1,2),W('p',2,1,2)],[V('p',0,0,2),V('p',3,0,2)],
  [W('p',0,0,3),W('p',1,0,3,'win'),W('p',2,0,3)],[W('p',0,1,3),W('p',1,1,3),W('p',2,1,3)],[V('p',0,0,3),V('p',3,0,3)],
  [F('y',0,0,4),F('y',1,0,4),F('y',2,0,4)],
  [W('o',-1,0,3),W('o',-1,1,3),V('o',-1,0,3)],[W('o',3,0,3),W('o',3,1,3),V('o',4,0,3)],
  [W('o',-1,0,2),W('o',-1,1,2),V('o',-1,0,2)],[W('o',3,0,2),W('o',3,1,2),V('o',4,0,2)],
  [F('r',-1,0,4),F('r',3,0,4)],
  [T('rt','r',[-1,0,2],[0,0,2],[-1,0,1]),T('rt','r',[-1,1,2],[0,1,2],[-1,1,1]),T('rt','r',[4,0,2],[3,0,2],[4,0,1]),T('rt','r',[4,1,2],[3,1,2],[4,1,1])],
  [W('g',.5,0,4,'win'),W('g',1.5,0,4,'win'),V('g',.5,0,4)],[W('g',.5,1,4),W('g',1.5,1,4),V('g',2.5,0,4)],
  [F('b',.5,0,5),F('b',1.5,0,5)],
  [tall('r',[1.5,0,5],[1.5,1,5],[0,0,1]),tri('k',[.5,0,5],[.5,1,5],[-1,0,1]),tri('k',[2.5,0,5],[2.5,1,5],[1,0,1])]],3);

/* Kette mit spitzen Enden (je Ende 2 Dreiecke + 2 schräge Quadrate), Länge 3, Breite 1, Höhe 1 */
const spitzKette=(y,c,c2,c3)=>[[W(c,0,y,0),W(c,1,y,0),W(c,2,y,0)],[W(c,0,y+1,0),W(c,1,y+1,0),W(c,2,y+1,0)],
  [T('tri',c2,[3,y,0],[3,y,1],[3+a,y,.5]),T('tri',c2,[3,y+1,0],[3,y+1,1],[3+a,y+1,.5])],
  [Q('sq',c2,[3,y,0],Y,[a,0,.5]),Q('sq',c2,[3,y,1],Y,[a,0,-.5])],
  [T('tri',c2,[0,y,0],[0,y,1],[-a,y,.5]),T('tri',c2,[0,y+1,0],[0,y+1,1],[-a,y+1,.5])],
  [Q('sq',c2,[0,y,0],Y,[-a,0,.5]),Q('sq',c2,[0,y,1],Y,[-a,0,-.5])],
  [F(c3,0,y,1),F(c3,1,y,1),F(c3,2,y,1)]];

/* Raupenbagger: zwei Ketten, Oberwagen mit Motor, hohe Kabine, Ausleger, Stiel und Schaufel */
{const B=[2+a,1,2.5],C=[2+a+.5,1,2.5+a],D=[3+a,1,2.5],R=[3+a-S2,1,2.5-S2];
 const kette=y=>spitzKette(y,'k','p','b');
m('raupenbagger','Raupenbagger','Baustelle',-.6,[
  ...kette(0),...kette(2),[F('b',0,1,1),F('b',1,1,1),F('b',2,1,1)],
  [W('y',0,0,1),W('y',1,0,1),W('y',0,3,1),W('y',1,3,1)],[V('y',0,0,1),V('y',0,1,1),V('y',0,2,1)],[V('y',2,0,1),V('y',2,1,1),V('y',2,2,1)],
  [F('o',0,0,2),F('o',1,0,2),F('o',0,1,2)],[F('o',1,1,2),F('o',0,2,2),F('o',1,2,2)],
  [W('y',2,0,1),W('y',2,1,1),V('y',3,0,1)],[W('y',2,0,2,'win'),W('y',2,1,2),V('y',3,0,2,'win'),V('y',2,0,2)],[F('o',2,0,3)],
  [Q('sq','y',[2,1,2],Y,[a,0,.5])],[Q('sq','y',B,Y,[.5,0,a])],[Q('sq','o',C,Y,[.5,0,-a])],
  [Q('sq','r',D,Y,[-S2,0,-S2])],[T('rt','r',D,R,[3+a,1,2.5-2*S2]),T('rt','r',[D[0],2,D[2]],[R[0],2,R[2]],[3+a,2,2.5-2*S2])],
  [T('tall','r',[0,1,2],[0,2,2],[0,1.5,2+TH])]],3);}

/* Traktor mit Anhänger: große Hinterräder als Sechseck, kleine Vorderräder als halbes Sechseck */
{const rad=(y,cs)=>{const P=[[.5,0],[1.5,0],[2,a],[1.5,2*a],[.5,2*a],[0,a]];return P.map((p,i)=>{const q=P[(i+1)%6];return T('tri',k(cs,i),[1,y,a],[p[0],y,p[1]],[q[0],y,q[1]])})};
 const vorn=(y,c)=>[T('tri',c,[3,y,0],[4,y,0],[3.5,y,a]),T('tri',c,[4,y,0],[4.5,y,a],[3.5,y,a]),T('tri',c,[3,y,0],[3.5,y,a],[2.5,y,a])];
 const r0=rad(0,'bpbpbp'),r3=rad(3,'bpbpbp');
m('traktor','Traktor mit Anhänger','Fahrzeuge',-.6,[
  r0.slice(0,3),r0.slice(3),[F('g',1,0,a),F('g',1,1,a)],r3.slice(0,3),r3.slice(3),[F('g',1,2,a)],
  [...vorn(1,'b')],[...vorn(2,'b')],[F('g',2,1,a),F('g',3,1,a)],
  [HW('g',2,1,a),HW('g',3,1,a),HW('g',2,2,a),HW('g',3,2,a)],[HV('y',4,1,a),F('g',2,1,a+.5),F('g',3,1,a+.5)],
  [W('g',1,1,a),V('g',2,1,a),W('g',1,2,a),V('g',1,1,a)],[W('t',1,1,a+1,'win'),V('t',2,1,a+1,'win'),W('t',1,2,a+1,'win'),V('t',1,1,a+1,'win')],[F('r',1,1,a+2)],
  [F('g',.5,0,2*a),F('g',.5,2,2*a),tall('o',[3,1,a+.5],[3,2,a+.5],[0,0,1])],
  [car(-3,1,'r')],[W('y',-3,1,HC),W('y',-2,1,HC),V('y',-3,1,HC)],[W('y',-3,2,HC),W('y',-2,2,HC),V('y',-1,1,HC)],
  pyr('tri',-3,1,HC+1,'o',.707),pyr('tri',-2,1,HC+1,'y',.707)],3);}

/* Schnecke: Schneckenhaus als liegendes Sechseck-Prisma auf langem Körper, Fühler */
{const cx=1.5,cz=.5+a,P=[-120,-60,0,60,120,180].map(d=>[cx+Math.cos(d*Math.PI/180),cz+Math.sin(d*Math.PI/180)]);
 const rim=(i,c)=>{const p=P[i],q=P[(i+1)%6];return Q('sq',c,[p[0],0,p[1]],[q[0]-p[0],0,q[1]-p[1]],Y)};
 const deckel=(y,i,c)=>{const p=P[i],q=P[(i+1)%6];return T('tri',c,[cx,y,cz],[p[0],y,p[1]],[q[0],y,q[1]])};
 const SP='rokpbt';
m('schnecke','Kleine Schnecke','Tiere',-.5,[
  [HW('g',0,0,0),HW('g',1,0,0),HW('g',2,0,0),HW('g',3,0,0)],[HW('g',0,1,0),HW('g',1,1,0),HW('g',2,1,0),HW('g',3,1,0)],[HV('g',0,0,0),HV('g',4,0,0)],
  [F('t',0,0,.5),rim(0,'y'),F('t',2,0,.5),F('t',3,0,.5)],
  [rim(1,'o'),rim(5,'o')],[rim(2,'y'),rim(4,'y')],[rim(3,'o')],
  [0,1,2].map(i=>deckel(0,i,SP[i])),[3,4,5].map(i=>deckel(0,i,SP[i])),
  [0,1,2].map(i=>deckel(1,i,SP[i])),[3,4,5].map(i=>deckel(1,i,SP[i])),
  cell('g',3,0,.5),[F('t',3,0,1.5)],
  [tall('o',[3,0,1.5],[4,0,1.5],[0,0,1]),tall('o',[3,1,1.5],[4,1,1.5],[0,0,1])],
  [T('tall','g',[0,0,0],[0,1,0],[-TH,.5,0])]]);}

/* Großes Schiff: langer Rumpf mit Spitze, drei Decks, Brücke, zwei Schornsteine, Mast */
m('grossesschiff','Großes Schiff','Fahrzeuge',-.6,[
  [W('b',0,0,0),W('b',1,0,0),W('b',2,0,0)],[W('b',3,0,0),W('b',4,0,0),V('b',0,0,0),V('b',0,1,0)],
  [W('b',0,2,0),W('b',1,2,0),W('b',2,2,0)],[W('b',3,2,0),W('b',4,2,0)],
  [Q('sq','r',[5,0,0],[a,.5,0],Z),Q('sq','r',[5,2,0],[a,-.5,0],Z),V('r',5+a,.5,0)],
  [F('y',0,0,1),F('y',1,0,1),F('y',0,1,1),F('y',1,1,1)],[F('y',2,0,1),F('y',3,0,1),F('y',2,1,1),F('y',3,1,1)],
  [F('y',4,0,1),F('y',4,1,1)],[T('tri','y',[5,0,1],[5,1,1],[5+a,.5,1]),T('tri','y',[5,1,1],[5,2,1],[5+a,1.5,1]),T('tri','y',[5,1,1],[5+a,.5,1],[5+a,1.5,1])],
  [W('t',0,0,1),W('t',1,0,1,'win'),W('t',2,0,1,'win'),W('t',3,0,1)],[W('t',0,2,1),W('t',1,2,1),W('t',2,2,1),W('t',3,2,1)],
  [V('t',0,0,1,'door'),V('t',0,1,1,'door'),V('t',4,0,1),V('t',4,1,1)],
  [F('o',0,0,2),F('o',1,0,2),F('o',0,1,2),F('o',1,1,2)],[F('o',2,0,2),F('o',3,0,2),F('o',2,1,2),F('o',3,1,2)],
  [W('t',1,0,2),W('t',2,0,2),W('t',1,2,2),W('t',2,2,2)],[V('t',1,0,2),V('t',1,1,2),V('t',3,0,2),V('t',3,1,2)],
  [F('o',1,0,3),F('o',2,0,3),F('o',1,1,3),F('o',2,1,3)],
  [W('t',2,0,3),W('t',2,2,3),V('t',2,0,3),V('t',2,1,3)],[V('t',3,0,3,'win'),V('t',3,1,3,'win')],[F('o',2,0,4),F('o',2,1,4)],
  pyr('tall',1,0,3,'r',1.6),pyr('tall',1,1,3,'k',1.6),
  [HW('r',4,0,1),HW('r',4,2,1),HV('r',0,0,2),HV('r',0,1,2)],[tall('g',[4,1,1],[5,1,1],[0,0,1])]],3);

/* Panzer (Idee aus einem Kurzvideo): Ketten mit spitzen Enden, Wanne, Turm mit Rohr und Luke */
m('panzer','Panzer','Fahrzeuge',-.6,[
  ...spitzKette(0,'g','y','g'),...spitzKette(2,'g','y','g'),[F('t',0,1,1),F('t',1,1,1),F('t',2,1,1)],
  [W('o',0,0,1),W('o',1,0,1),W('o',2,0,1)],[W('o',0,3,1),W('o',1,3,1),W('o',2,3,1)],[V('o',0,0,1),V('o',0,1,1),V('o',0,2,1)],[V('o',3,0,1),V('o',3,1,1,'win'),V('o',3,2,1)],
  [F('b',0,0,2),F('b',1,0,2),F('b',2,0,2)],[F('b',0,1,2),F('b',1,1,2),F('b',2,1,2)],[F('b',0,2,2),F('b',1,2,2),F('b',2,2,2)],
  [W('r',1,1,2),W('r',1,2,2),V('r',1,1,2),V('r',2,1,2,'win')],[F('y',1,1,3)],
  [tall('p',[2,1,3],[2,2,3],[1,0,0])],pyr('tri',1,1,3,'gt',.707)],3);

/* Große Schnecke (Idee aus einer Schritt-Anleitung): rundes Haus als Fächer aus langen Spitzen um einen Block */
{const C=[2,2],dW=2*Math.asin(.5/TL),B=[0,1,2,3,4,5,6,7,8].map(k=>{const t=-Math.PI/2+k*dW;return[C[0]+TL*Math.cos(t),C[1]+TL*Math.sin(t)]});
 const FC='gbptgbpt',fan=(y,k)=>T('tall',k%2?'b':'g',[C[0],y,C[1]],[B[k][0],y,B[k][1]],[B[k+1][0],y,B[k+1][1]]);
 const rand=k=>Q('sq',k%2?'r':'o',[B[k][0],0,B[k][1]],[B[k+1][0]-B[k][0],0,B[k+1][1]-B[k][1]],Y);
m('grosseschnecke','Große Schnecke','Tiere',-.5,[
  [W('r',0,0,0),W('y',1,0,0),W('r',0,1,0),W('y',1,1,0)],[V('r',0,0,0),V('y',2,0,0)],
  [W('k',0,0,1),W('g',1,0,1),W('k',0,1,1),W('g',1,1,1)],[V('k',0,0,1),V('g',2,0,1)],[F('y',0,0,2),F('y',1,0,2)],
  [0,1,2,3].map(k=>fan(0,k)),[4,5,6,7].map(k=>fan(0,k)),
  [0,1,2,3].map(rand),[4,5,6,7].map(rand),
  [0,1,2,3].map(k=>fan(1,k)),[4,5,6,7].map(k=>fan(1,k)),
  [HW('o',-1,0,0),HW('o',-2,0,0),HW('o',-3,0,0)],[HW('o',-1,1,0),HW('o',-2,1,0),HW('o',-3,1,0)],
  [F('y',-1,0,.5),F('y',-2,0,.5),F('y',-3,0,.5)],
  cell('o',-4,0,0),[F('y',-4,0,1)],
  [tall('r',[-4,0,1],[-3,0,1],[0,-.35,1]),tall('r',[-4,1,1],[-3,1,1],[0,.35,1])]],3);}

/* ───────── Runde 13: nach Video-Vorlagen ───────── */
/* Eiswagen: Kühlbox auf zwei Fahrgestellen, vier Eistüten (Tüte hängt in der Box, Kugel als Spitze), vorn Fahrerhaus */
m('eiswagen','Eiswagen','Fahrzeuge',-.6,[
  [car(-2,0,'k'),car(0,0,'k')],[W('t',-2,0,HC),W('t',-1,0,HC),W('t',0,0,HC),W('t',1,0,HC)],
  [W('t',-2,1,HC),W('t',-1,1,HC),W('t',0,1,HC),W('t',1,1,HC)],[V('t',-2,0,HC)],
  ...auto(2,0,'b','y',true),
  pyr('tri',-2,0,HC+1,'o',-.707),pyr('tri',-1,0,HC+1,'o',-.707),pyr('tri',0,0,HC+1,'o',-.707),pyr('tri',1,0,HC+1,'o',-.707),
  pyr('tall',-2,0,HC+1,'k',1.6),pyr('tall',-1,0,HC+1,'y',1.6),pyr('tall',0,0,HC+1,'g',1.6),pyr('tall',1,0,HC+1,'p',1.6)],3);

/* Dino-Rutsche: Turm mit Kopf, lange Rutsche als Rücken, Zacken als Geländer */
{const dx=Math.sqrt(1-.75*.75),P=i=>[1+i*dx,0,3-i*.75],up=[.75,0,dx];
 const rampe=i=>Q('sq',i%2?'y':'o',P(i),Y,[dx,0,-.75]);
 const zacke=(i,y)=>tri(i%2?'g':'t',[P(i)[0],y,P(i)[2]],[P(i+1)[0],y,P(i+1)[2]],up);
m('dinorutsche','Dino-Rutsche','Dinos',-.55,[
  cell('pgpg',0,0,0),cell('gtgt',0,0,1),cell('tbtb',0,0,2),
  cell('g',0,0,3,['win','','win']),[F('g',0,0,4)],pyrSide('y',0,0,3,-1),
  [rampe(0),rampe(1)],[rampe(2),rampe(3)],
  [zacke(0,0),zacke(1,0),zacke(2,0),zacke(3,0)],[zacke(0,1),zacke(1,1),zacke(2,1),zacke(3,1)]]);}

/* Karussell: sechseckiger Sockel, Boden aus Dreiecken, drei Stangen, drei Sitze, spitzes Dach */
{const p=hexP(0,0),kante=(t,i,c,z,h)=>{const a=p[i],b=p[(i+1)%6];return Q(t,c,[a[0],a[1],z],[b[0]-a[0],b[1]-a[1],0],[0,0,h])};
 const boden=(i,c)=>{const a=p[i],b=p[(i+1)%6];return T('tri',c,[0,0,.5],[a[0],a[1],.5],[b[0],b[1],.5])};
 const dach=hexTall('rkrkrk',0,0,2.5);
m('karussell','Karussell','Formen & Fest',-.5,[
  [0,1,2].map(i=>kante('half',i,'b',0,.5)),[3,4,5].map(i=>kante('half',i,'b',0,.5)),
  [0,1,2].map(i=>boden(i,i%2?'y':'o')),[3,4,5].map(i=>boden(i,i%2?'y':'o')),
  [0,2,4].map(i=>kante('sq',i,'y',.5,1)),[0,2,4].map(i=>kante('sq',i,'t',1.5,1)),
  [kante('half',1,'g',.5,.5),kante('half',3,'p',.5,.5),kante('half',5,'k',.5,.5)],
  dach.slice(0,3),dach.slice(3)]);}

/* Düsenjet: Rumpf, spitze Nase aus langen Spitzen, Pfeilflügel, Doppel-Leitwerk, Cockpit */
{const A=[5.6,.5,.5],nase=[[[4,0,0],[4,1,0]],[[4,1,0],[4,1,1]],[[4,1,1],[4,0,1]],[[4,0,1],[4,0,0]]].map(([p,q],i)=>T('tall',i%2?'r':'k',p,q,A));
m('jet','Düsenjet','Fahrzeuge',-.6,[
  [W('b',0,0,0),W('b',1,0,0),W('b',2,0,0),W('b',3,0,0)],[W('b',0,1,0),W('b',1,1,0),W('b',2,1,0),W('b',3,1,0)],
  [V('b',0,0,0)],[F('t',0,0,1),F('t',1,0,1),F('t',2,0,1),F('t',3,0,1)],nase,
  [F('p',2,-1,1),F('p',2,1,1)],
  [T('rt','p',[3,0,1],[4,0,1],[3,-1,1]),T('rt','p',[3,1,1],[4,1,1],[3,2,1])],
  [T('rt','k',[2,-1,1],[3,-1,1],[2,-2,1]),T('rt','k',[2,2,1],[3,2,1],[2,3,1])],
  [T('rt','p',[0,0,1],[1,0,1],[0,-1,1]),T('rt','p',[0,1,1],[1,1,1],[0,2,1])],
  [T('rt','r',[0,0,1],[1,0,1],[0,0,2]),T('rt','r',[0,1,1],[1,1,1],[0,1,2])],
  pyr('tri',3,0,1,'g',.707)]);}

/* ───────── Runde 14: restliche Ideen aus Videos ───────── */
/* Huhn mit Nest: Beine als Trapez aus Dreiecken, Körper, Kopf mit Kamm und Schnabel, Nest mit drei Eiern */
{const bein=(y,c)=>[T('tri',c,[.5,y,0],[1.5,y,0],[1,y,a]),T('tri',c,[1.5,y,0],[2,y,a],[1,y,a]),T('tri',c,[.5,y,0],[1,y,a],[0,y,a])];
m('huhn','Huhn mit Nest','Tiere',-.55,[
  bein(0,'g'),bein(1,'g'),[F('y',0,0,a),F('y',1,0,a)],
  [W('o',0,0,a),W('o',1,0,a),W('o',0,1,a),W('o',1,1,a)],[V('o',0,0,a),V('o',2,0,a)],
  [W('y',0,0,a+1),W('y',1,0,a+1),W('y',0,1,a+1),W('y',1,1,a+1)],[V('y',0,0,a+1),V('y',2,0,a+1)],[F('o',0,0,a+2),F('o',1,0,a+2)],
  cell('y',1,0,a+2,['win','','win']),[F('y',1,0,a+3)],[GX('r',1,0,a+3),GX('r',1,1,a+3)],pyrSide('o',2,0,a+2,1),
  [tall('g',[0,0,a+2],[0,1,a+2],[-1,0,1.3]),tri('t',[0,0,a+1],[0,1,a+1],[-1,0,0])],
  [F('t',3,0,0),F('t',4,0,0),F('t',3,1,0),F('t',4,1,0)],
  [HW('b',3,0,0),HW('b',4,0,0),HW('b',3,2,0),HW('b',4,2,0)],[HV('b',3,0,0),HV('b',3,1,0),HV('b',5,0,0),HV('b',5,1,0)],
  pyr('tri',3,0,0,'k',.707),pyr('tri',4,1,0,'p',.707),pyr('tri',3,1,0,'y',.707)],3);}

/* Elefant mit Rutsche: Treppe hinten, Körper auf Bogenbeinen, Kopf mit großen Ohren, Rüssel als Rutsche */
m('elefantrutsche','Elefant mit Rutsche','Tiere',-.6,[
  [W('p',0,0,0,'door'),W('p',1,0,0,'door'),V('p',0,0,0)],[W('p',0,2,0,'door'),W('p',1,2,0,'door'),V('p',0,1,0)],
  [F('t',0,0,1),F('t',1,0,1),F('t',0,1,1),F('t',1,1,1)],
  [W('p',0,0,1),W('p',1,0,1),W('p',0,2,1),W('p',1,2,1)],[V('p',0,0,1),V('p',0,1,1)],
  [F('p',0,0,2),F('p',1,0,2),F('p',0,1,2),F('p',1,1,2)],
  [F('t',2,0,1),F('t',2,1,1),W('k',2,0,1,'win'),W('k',2,2,1,'win')],[V('k',3,0,1),V('k',3,1,1),F('k',2,0,2),F('k',2,1,2)],
  [V('p',2,-1,1),V('p',2,2,1)],
  [rampX('y',3,0,2,1),rampX('o',3+a,0,1.5,1)],[V('k',3+2*a,0,0),rampX('y',3+2*a,0,1,1),rampX('o',3+3*a,0,.5,1)],
  [bandeX('t',3,0,2,1),bandeX('t',3,1,2,1),bandeX('t',3+a,0,1.5,1),bandeX('t',3+a,1,1.5,1)],
  [bandeX('t',3+2*a,0,1,1),bandeX('t',3+2*a,1,1,1),bandeX('t',3+3*a,0,.5,1),bandeX('t',3+3*a,1,.5,1)],
  [W('g',-1,0,0),W('g',-1,1,0),V('g',-1,0,0)],[W('g',-1,0,1),W('g',-1,1,1),V('g',-1,0,1)],[F('y',-1,0,2)],
  [W('b',-2,0,0),W('b',-2,1,0),V('b',-2,0,0),F('y',-2,0,1)]],3);

/* Spinne: Kopf und Hinterleib, Hinterleib mit vier Spitzen, acht Beine aus langen Spitzen bis zum Boden */
{const kz=1/TH,hz=Math.sqrt(1-kz*kz),bein=(x,y,s)=>tall('o',[x,y,1],[x+1,y,1],[0,s*hz,-kz]);
m('spinne','Spinne','Tiere',-.5,[
  [W('k',0,0,0),W('k',1,0,0),W('k',0,2,0),W('k',1,2,0)],[V('k',2,0,0,'win'),V('k',2,1,0,'win')],
  [W('p',-2,0,0),W('p',-1,0,0),W('p',-2,2,0),W('p',-1,2,0)],[V('p',-2,0,0),V('p',-2,1,0)],
  [F('p',0,0,1),F('p',1,0,1),F('p',0,1,1),F('p',1,1,1)],[F('k',-2,0,1),F('k',-1,0,1),F('k',-2,1,1),F('k',-1,1,1)],
  pyr('tri',-2,0,1,'r',.707),pyr('tri',-1,0,1,'y',.707),pyr('tri',-2,1,1,'y',.707),pyr('tri',-1,1,1,'r',.707),
  [bein(-2,0,-1),bein(-1,0,-1),bein(0,0,-1),bein(1,0,-1)],[bein(-2,2,1),bein(-1,2,1),bein(0,2,1),bein(1,2,1)],
  [T('tri','r',[2,0,0],[2,1,0],[2+a,.5,0]),T('tri','r',[2,1,0],[2,2,0],[2+a,1.5,0])]]);}

/* Segelboot: Rumpf mit schrägen Wänden und Trapez-Enden, Deck, großes Segel aus 9 Dreiecken */
{const ende=(x,c)=>[T('tri',c,[x,0,0],[x,1,0],[x,.5,a]),T('tri',c,[x,1,0],[x,1.5,a],[x,.5,a]),T('tri',c,[x,0,0],[x,.5,a],[x,-.5,a])];
 const segel=[];for(let r=0;r<3;r++){const xs=.5+r*.5,z=a+r*a;for(let i=0;i<3-r;i++)segel.push(T('tri','rykpogbt'[(r*3+i)%8],[xs+i,.5,z],[xs+i+1,.5,z],[xs+i+.5,.5,z+a]));
   for(let i=0;i<2-r;i++)segel.push(T('tri','gbtkpo'[(r*2+i)%6],[xs+i+1,.5,z],[xs+i+1.5,.5,z+a],[xs+i+.5,.5,z+a]))}
m('segelboot','Segelboot','Fahrzeuge',-.5,[
  [F('b',0,0,0),F('b',1,0,0),F('b',2,0,0),F('b',3,0,0)],
  [0,1,2,3].map(x=>Q('sq','t',[x,0,0],X,[0,-.5,a])),[0,1,2,3].map(x=>Q('sq','t',[x,1,0],X,[0,.5,a])),
  ende(0,'b'),ende(4,'b'),
  [F('y',0,-.5,a),F('y',1,-.5,a),F('y',2,-.5,a),F('y',3,-.5,a)],[F('y',0,.5,a),F('y',1,.5,a),F('y',2,.5,a),F('y',3,.5,a)],
  segel.slice(0,3),segel.slice(3,5),segel.slice(5,8),segel.slice(8)]);}

/* Autotransporter: drei Fahrgestelle, Ladefläche mit Oberdeck, Zacken-Geländer, Rampe nach hinten, Fahrerhaus */
{const r1=Math.sqrt(1-.675*.675);
m('autotransporter','Autotransporter','Fahrzeuge',-.55,[
  [car(-2,0,'b'),car(0,0,'b')],[W('g',-2,0,HC),W('g',-1,0,HC),W('g',0,0,HC),W('g',1,0,HC)],[W('g',-2,1,HC),W('g',-1,1,HC),W('g',0,1,HC),W('g',1,1,HC)],
  ...auto(2,0,'r','y',true),
  [F('o',-2,0,HC+1),F('o',-1,0,HC+1),F('o',0,0,HC+1),F('o',1,0,HC+1)],
  [GX('t',-1,0,HC+1),GX('t',0,0,HC+1),GX('t',1,0,HC+1)],[GX('t',-1,1,HC+1),GX('t',0,1,HC+1),GX('t',1,1,HC+1)],
  [Q('sq','y',[-2,0,HC+1],Y,[-r1,0,-.675])],[Q('sq','y',[-2-r1,0,HC+1-.675],Y,[-r1,0,-.675])]]);}

/* Windmühle: sechseckiger Turm mit Tür und Fenstern, Spitzdach, Nabe mit vier Flügeln */
{const A=-Math.PI/6,X1=a+1;
m('windmuehle','Windmühle','Häuser & Burgen',-.35,[
  hexRing('gggggg',0,0,0,['door'],A).slice(0,3),hexRing('gggggg',0,0,0,['door'],A).slice(3),
  hexRing('oyoyoy',0,0,1,['win','','win','','win'],A).slice(0,3),hexRing('oyoyoy',0,0,1,['win','','win','','win'],A).slice(3),
  hexRing('rrrrrr',0,0,2,[],A).slice(0,3),hexRing('rrrrrr',0,0,2,[],A).slice(3),
  hexTall('rkrkrk',0,0,3,A).slice(0,3),hexTall('rkrkrk',0,0,3,A).slice(3),
  [F('y',a,-.5,2),W('y',a,-.5,2),W('y',a,.5,2)],[F('y',a,-.5,3),V('y',X1,-.5,2)],
  [tall('t',[X1,-.5,3],[X1,.5,3],[0,0,1]),tall('b',[X1,.5,2],[X1,.5,3],[0,1,0])],
  [tall('t',[X1,-.5,2],[X1,.5,2],[0,0,-1]),tall('b',[X1,-.5,2],[X1,-.5,3],[0,-1,0])]]);}

/* Ente: Körper, grüner Kopf mit Augen, Schnabel offen, Schwanzfedern */
m('ente','Ente','Tiere',-.6,[
  [W('y',0,0,0),W('y',1,0,0),W('y',2,0,0)],[W('y',0,2,0),W('y',1,2,0),W('y',2,2,0)],[V('y',0,0,0),V('y',0,1,0),V('y',3,0,0),V('y',3,1,0)],
  [F('o',0,0,1),F('o',1,0,1),F('o',2,0,1)],[F('o',0,1,1),F('o',1,1,1),F('o',2,1,1)],
  [W('y',2,0,1),W('y',2,2,1),V('y',2,0,1),V('y',2,1,1)],[V('y',3,0,1),V('y',3,1,1)],
  [W('g',2,0,2,'win'),W('g',2,2,2,'win'),V('g',2,0,2),V('g',2,1,2)],[V('g',3,0,2),V('g',3,1,2),F('g',2,0,3),F('g',2,1,3)],
  [tri('o',[3,0,2],[3,1,2],[1,0,-.15]),tri('o',[3,1,2],[3,2,2],[1,0,-.15])],
  [tri('o',[3,0,2],[3,1,2],[1,0,.6]),tri('o',[3,1,2],[3,2,2],[1,0,.6])],
  [tall('t',[0,0,1],[0,1,1],[-1,0,1]),tall('t',[0,1,1],[0,2,1],[-1,0,1])]]);

M.forEach(o=>{if(!o.d){const n=o.steps.flat().length;o.d=n<=15?1:n<50?2:3}});
return M;
})();

export { MODELLE };
