// Fehlersuche: gezeichnete Szenen (SVG, Bildfläche 1600×1200, y von -70 bis 1130).
// Je Szene: fehler = mögliche Fehler mit Trefferkreis k:[x,y,Radius] und bei länglichen Teilen zusätzlich Trefferfläche z:[x,y,Breite,Höhe]; zeichne(an) malt das Bild mit den Fehlern aus an.
// Neue Szene oder neuer Fehler: tests/fehlersuche_szenen.py prüft, ob jeder Fehler sichtbar ist und in seinem Kreis liegt.
// ---------- Szene Baustelle: jeder Fehler ist ein Schalter
const rad=(x,y,r,c='#F4C430')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#2B3138"/><circle cx="${x}" cy="${y}" r="${r*.55}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*.18}" fill="#2B3138"/>`;
const wolke=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="0" cy="0" r="38"/><circle cx="48" cy="-20" r="50"/><circle cx="105" cy="0" r="40"/><rect x="-5" y="0" width="112" height="39" rx="19"/></g>`;
const baum=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-70" width="24" height="75" fill="#8A5A3B"/><circle cx="0" cy="-130" r="68" fill="#3E9B57"/><circle cx="-42" cy="-95" r="46" fill="#3E9B57"/><circle cx="42" cy="-95" r="46" fill="#358A4C"/><circle cx="-18" cy="-150" r="26" fill="#5BB573"/></g>`;
const huetchen=(x,y)=>`<path d="M${x-22} ${y}h44l-15-68h-14Z" fill="#FF7A1A"/><path d="M${x-15.5} ${y-22}h31l-4-17h-23Z" fill="#fff"/><rect x="${x-34}" y="${y-3}" width="68" height="13" rx="5" fill="#E0620A"/>`;
const fenster=(x,y,c)=>`<rect x="${x}" y="${y}" width="70" height="80" rx="5" fill="#fff"/><rect x="${x+8}" y="${y+8}" width="54" height="64" fill="${c}"/><path d="M${x+35} ${y+8}v64M${x+8} ${y+40}h54" stroke="#fff" stroke-width="6"/>`;
const BAU={id:'baustelle',fehler:[
 {id:'sonne',k:[170,150,120]},{id:'dach',k:[1295,350,150]},{id:'baum',k:[90,560,130]},{id:'mulde',k:[1115,725,130]},{id:'huetchen',k:[800,935,80]},
 {id:'fenster',k:[1375,525,72]},{id:'kranlast',k:[840,350,95]},{id:'vogel',k:[430,190,75]},{id:'radl',k:[1195,865,85]},{id:'helm',k:[405,570,60]},
 {id:'wolke',k:[1390,105,125]},{id:'tuer',k:[1286,630,62]},{id:'gewicht',k:[546,233,70]},{id:'blume',k:[270,985,80]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);return`
<rect y="-70" width="1600" height="1200" fill="url(#fsHimmel)"/>
${F('sonne')?'':`<g stroke="#FFC83D" stroke-width="13" stroke-linecap="round">${[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return`<path d="M${170+88*Math.cos(a)} ${150+88*Math.sin(a)}L${170+112*Math.cos(a)} ${150+112*Math.sin(a)}"/>`}).join('')}</g><circle cx="170" cy="150" r="68" fill="#FFC83D"/>`}
${wolke(560,130,1)}${F('wolke')?'':wolke(1330,120,1.15)}
<path d="M370 190q30-34 60 0q30-34 60 0" fill="none" stroke="#3A4754" stroke-width="${F('vogel')?0:10}" stroke-linecap="round"/>
<path d="M0 640Q260 520 560 625T1130 600T1600 625V1130H0Z" fill="#A9D98A"/>
${F('baum')?'':baum(95,680,1.15)}${baum(245,665,.8)}${baum(1555,650,.8)}
<!-- Kran -->
<g stroke="#E8A317" stroke-width="11" fill="none"><path d="M672 780V215M728 780V215"/><path stroke-width="7" d="${[...Array(8)].map((_,i)=>`M672 ${290+i*62}l56-50M672 ${240+i*62}l56 50`).join('')}"/><path d="M520 215H1010M700 130L520 215M700 130L1010 215M700 130V215"/></g>
<rect x="505" y="200" width="82" height="66" rx="6" fill="${F('gewicht')?'#D9503F':'#7C8792'}"/><rect x="733" y="222" width="54" height="62" rx="7" fill="#FFC83D"/><rect x="742" y="231" width="36" height="30" fill="#CDEBF8"/>
<path d="M840 215V310" stroke="#3A4754" stroke-width="6"/>
${F('kranlast')?`<path d="M840 305l-70 45h140Z" fill="none" stroke="#3A4754" stroke-width="5"/><rect x="765" y="350" width="150" height="26" fill="#B9743F"/><rect x="765" y="380" width="150" height="26" fill="#A56433"/>`:`<path d="M840 305l-60 45h120Z" fill="none" stroke="#3A4754" stroke-width="5"/><g fill="#C9503C" stroke="#fff" stroke-width="4"><rect x="780" y="350" width="60" height="32"/><rect x="840" y="350" width="60" height="32"/><rect x="780" y="382" width="60" height="32"/><rect x="840" y="382" width="60" height="32"/></g>`}
<!-- Haus -->
<rect x="1110" y="410" width="370" height="330" fill="#F2D6A8"/><path d="M1070 418L1295 272L1520 418Z" fill="${F('dach')?'#3D7EDB':'#D9503F'}"/><rect x="1400" y="272" width="42" height="90" fill="#A8604A"/>
${fenster(1150,480,'#9BD8F5')}${fenster(1340,480,F('fenster')?'#FFD23F':'#9BD8F5')}<rect x="1245" y="600" width="82" height="140" rx="5" fill="${F('tuer')?'#2F6FD3':'#8A5A3B'}"/><circle cx="1312" cy="672" r="6" fill="#FFC83D"/>
<path d="M0 770Q400 725 800 765T1600 745V1130H0Z" fill="#E3BE85"/><path d="M0 905Q500 875 900 900T1600 885V1130H0Z" fill="#D3A768"/>
<g fill="#B98B4E"><ellipse cx="130" cy="1000" rx="26" ry="9"/><ellipse cx="640" cy="1015" rx="34" ry="10"/><ellipse cx="1440" cy="1000" rx="30" ry="9"/><ellipse cx="985" cy="1030" rx="20" ry="7"/></g>
<!-- Bagger -->
<path d="M430 640L560 470L690 560" fill="none" stroke="#E09B12" stroke-width="40" stroke-linejoin="round" stroke-linecap="round"/><path d="M690 560L672 730" stroke="#F4B42A" stroke-width="30" stroke-linecap="round"/><path d="M625 720h85l12 62q-52 46-112 8Z" fill="#59646F"/><path d="M612 792l-6 24 24-12 14 20 16-20 20 16 8-26" fill="#59646F"/>
<circle cx="560" cy="470" r="13" fill="#59646F"/><circle cx="690" cy="560" r="12" fill="#59646F"/>
<path d="M165 660h175V520q0-22 22-22h108q18 0 24 18l38 145v92H165Z" fill="#F4B42A"/><path d="M165 660h110v92H165Z" fill="#E09B12"/><g stroke="#B97C06" stroke-width="7"><path d="M185 685h65M185 705h65M185 725h65"/></g>
<path d="M362 522h92q9 0 12 9l31 114H362Z" fill="#CDEBF8"/>
<path d="M375 645v-22q0-28 32-28t32 28v22Z" fill="#2F6FD3"/><circle cx="407" cy="577" r="21" fill="#F3C19A"/><circle cx="414" cy="577" r="3.5" fill="#1F2A36"/><path d="M407 588q7 4 12-1" stroke="#1F2A36" stroke-width="3" fill="none"/><path d="M380 571q2-31 27-31t27 31h9v6h-63Z" fill="${F('helm')?'#1FAE5B':'#E8392E'}"/>
<rect x="140" y="765" width="425" height="98" rx="49" fill="#2B3138"/><rect x="160" y="783" width="385" height="62" rx="31" fill="#4A5561"/>${[195,274,352,431,510].map(x=>`<circle cx="${x}" cy="814" r="23" fill="#8C98A4"/><circle cx="${x}" cy="814" r="8" fill="#2B3138"/>`).join('')}
<!-- Kipplaster -->
<path d="M985 690q55-62 125-52q80-34 145 52Z" fill="#9A6B3C"/><path d="M955 682h320l-32 118H985Z" fill="${F('mulde')?'#8E4EC6':'#2E9E63'}"/><path d="M1035 682l10 118M1115 682v118M1195 682l-10 118" stroke="#0003" stroke-width="9"/>
<path d="M1285 672h100q18 0 27 16l45 78q8 13 8 30v54h-180Z" fill="#E8392E"/><path d="M1310 696h70q9 0 14 8l34 58h-118Z" fill="#CDEBF8"/><rect x="1440" y="800" width="28" height="20" rx="6" fill="#FFE27A"/><rect x="965" y="800" width="505" height="45" rx="8" fill="#3A4550"/>
${rad(1050,865,56)}${F('radl')?'':rad(1175,865,56)}${F('radl')?rad(1215,865,56):''}${rad(1395,865,56)}
${huetchen(720,945)}${F('huetchen')?'':huetchen(800,965)}${huetchen(880,945)}
${F('blume')?`<path d="M270 1035V965" stroke="#3E9B57" stroke-width="10"/><path d="M270 1022q-34-4-36-30q32 0 36 30" fill="#3E9B57"/><g fill="#E8609A">${[0,1,2,3,4,5].map(i=>`<circle cx="${270+24*Math.cos(i*Math.PI/3)}" cy="${950+24*Math.sin(i*Math.PI/3)}" r="16"/>`).join('')}</g><circle cx="270" cy="950" r="15" fill="#FFC83D"/>`:''}`}};
// ---------- Szene Feuerwache
const tor=(x,c)=>`<rect x="${x}" y="480" width="300" height="300" rx="8" fill="${c}"/><g stroke="#0002" stroke-width="7">${[540,600,660,720].map(y=>`<path d="M${x} ${y}h300"/>`).join('')}</g><g fill="#CDEBF8">${[25,115,205].map(d=>`<rect x="${x+d}" y="552" width="70" height="40" rx="5"/>`).join('')}</g>`;
const WACHE={id:'feuerwache',fehler:[
 {id:'uhr',k:[210,270,85]},{id:'fahne',k:[285,35,90]},{id:'licht2',k:[685,385,72]},{id:'pflanze',k:[1285,385,72]},{id:'tor',k:[1375,600,95],z:[1170,480,300,300]},
 {id:'helm',k:[1230,628,58]},{id:'eimer',k:[1345,935,65]},{id:'blaulicht',k:[985,572,62]},{id:'leiter',k:[627,572,130],z:[445,535,370,75]},{id:'schlauch',k:[700,725,68]},
 {id:'stern',k:[945,800,58]},{id:'rad',k:[580,920,80]},{id:'hydrant',k:[1490,875,90]},{id:'hund',k:[205,900,125]},{id:'wolke2',k:[1385,95,130]},{id:'vogel2',k:[900,232,60]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);return`
<rect y="-70" width="1600" height="1200" fill="url(#fsHimmel)"/>${wolke(640,120,1.1)}${F('wolke2')?'':wolke(1330,105,1.1)}
<path d="M0 700Q800 640 1600 700V1130H0Z" fill="#A9D98A"/>
<!-- Turm -->
<path d="M210 130V-45" stroke="#7C8792" stroke-width="10"/><path d="M215 -40h135l-28 38 28 38H215Z" fill="${F('fahne')?'#2F6FD3':'#FFC83D'}"/>
<rect x="95" y="165" width="230" height="620" fill="#E9785F"/><path d="M70 170L210 75L350 170Z" fill="#5B4A52"/>
<circle cx="210" cy="270" r="66" fill="#fff" stroke="#5B4A52" stroke-width="10"/><path d="${F('uhr')?'M210 270V232M210 270H252':'M210 270V222M210 270L182 298'}" stroke="#1F2A36" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="210" cy="270" r="8" fill="#1F2A36"/>
${fenster(175,400,'#9BD8F5')}${fenster(175,560,'#9BD8F5')}
<!-- Halle -->
<rect x="380" y="300" width="1140" height="485" fill="#F4D9BE"/><rect x="355" y="272" width="1190" height="36" rx="8" fill="#5B4A52"/>
${[450,650,850,1050,1250].map(x=>fenster(x,345,x===650&&F('licht2')?'#FFD23F':'#9BD8F5')).join('')}
${F('pflanze')?'':`<path d="M1285 400q-34-8-24-38q26 4 24 38q0-40 24-42q8 34-24 42" fill="#3E9B57"/><path d="M1266 398h38l-6 27h-26Z" fill="#C96A3A"/>`}
${tor(430,'#C9D2DA')}${tor(800,'#C9D2DA')}${tor(1170,F('tor')?'#F2B84B':'#C9D2DA')}
${F('vogel2')?`<ellipse cx="900" cy="245" rx="34" ry="23" fill="#4A5663"/><circle cx="930" cy="222" r="17" fill="#4A5663"/><path d="M945 218l22 6-22 8Z" fill="#FFB800"/><circle cx="934" cy="219" r="4" fill="#fff"/><path d="M870 245l-34-12 10 26Z" fill="#38434E"/>`:''}
<path d="M0 780H1600V1130H0Z" fill="#B9C2CB"/><path d="M0 1010H1600V1130H0Z" fill="#9AA5B0"/><g fill="#fff">${[60,380,700,1020,1340].map(x=>`<rect x="${x}" y="1064" width="180" height="16" rx="6"/>`).join('')}</g>
<!-- Löschauto -->
${F('leiter')?'':`<g stroke="#8C98A4" stroke-width="12" stroke-linecap="round"><path d="M455 552H800M455 596H800"/>${[490,540,590,640,690,740].map(x=>`<path d="M${x} 552v44"/>`).join('')}</g>`}
<rect x="435" y="612" width="440" height="285" rx="14" fill="#E8392E"/><path d="M885 612h140q26 0 36 24l50 122q8 18 8 40v99H885Z" fill="#E8392E"/><rect x="870" y="640" width="20" height="240" fill="#A82019"/>
<path d="M915 642h100q14 0 19 13l38 95H915Z" fill="#CDEBF8"/><rect x="435" y="842" width="684" height="20" fill="#fff"/>
<rect x="470" y="650" width="140" height="150" rx="8" fill="#DDE3E8"/><path d="M470 687h140M470 725h140M470 763h140" stroke="#9AA5B0" stroke-width="6"/><rect x="790" y="650" width="65" height="150" rx="8" fill="#DDE3E8"/>
<circle cx="700" cy="725" r="54" fill="${F('schlauch')?'#2E9E63':'#F4C430'}"/><circle cx="700" cy="725" r="36" fill="none" stroke="#0003" stroke-width="7"/><circle cx="700" cy="725" r="16" fill="#4A5561"/>
<rect x="940" y="594" width="92" height="20" rx="5" fill="#4A5561"/><path d="M950 594v-18q0-22 22-22h28q22 0 22 22v18Z" fill="${F('blaulicht')?'#2EBF62':'#2F6FD3'}"/>
${F('stern')?'':`<path transform="translate(905 760) scale(3.4)" d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8Z" fill="#fff"/>`}
<rect x="1090" y="805" width="30" height="26" rx="6" fill="#FFE27A"/><rect x="425" y="888" width="705" height="26" rx="8" fill="#3A4550"/>
${rad(580,920,66,F('rad')?'#fff':'#F4C430')}${rad(1000,920,66)}
<!-- Feuerwehrmann -->
<rect x="1192" y="850" width="32" height="105" fill="#2B3A55"/><rect x="1236" y="850" width="32" height="105" fill="#2B3A55"/><rect x="1184" y="940" width="44" height="24" rx="8" fill="#1F2A36"/><rect x="1234" y="940" width="44" height="24" rx="8" fill="#1F2A36"/>
<path d="M1180 730q0-34 34-34h32q34 0 34 34v130h-100Z" fill="#2B3A55"/><path d="M1180 800h100v18h-100Z" fill="#FFE27A"/><path d="M1185 725L1158 660" stroke="#2B3A55" stroke-width="28" stroke-linecap="round"/><circle cx="1152" cy="645" r="15" fill="#F3C19A"/><path d="M1276 730L1300 815" stroke="#2B3A55" stroke-width="28" stroke-linecap="round"/><circle cx="1303" cy="828" r="15" fill="#F3C19A"/>
<circle cx="1230" cy="655" r="38" fill="#F3C19A"/><circle cx="1217" cy="655" r="5" fill="#1F2A36"/><circle cx="1243" cy="655" r="5" fill="#1F2A36"/><path d="M1216 670q14 13 28 0" stroke="#1F2A36" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M1190 640q0-50 40-50t40 50h12v11h-104v-11Z" fill="${F('helm')?'#E8392E':'#F4C430'}"/>
${F('eimer')?'':`<path d="M1312 912q33-46 66 0" fill="none" stroke="#4A5561" stroke-width="6"/><path d="M1308 910h74l-10 68h-54Z" fill="#3D8BFF"/><ellipse cx="1345" cy="910" rx="37" ry="9" fill="#BFE6FA"/>`}
<!-- Hydrant -->
<g fill="${F('hydrant')?'#F4C430':'#E8392E'}"><path d="M1455 835q0-42 35-42t35 42Z"/><rect x="1450" y="832" width="80" height="18" rx="6"/><rect x="1460" y="848" width="60" height="96"/><rect x="1436" y="870" width="108" height="30" rx="8"/><rect x="1444" y="938" width="92" height="22" rx="6"/></g><circle cx="1490" cy="885" r="16" fill="#fff"/>
<!-- Hund -->
${F('hund')?'':`<path d="M285 900q40-10 38-52" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><rect x="165" y="915" width="24" height="72" rx="9" fill="#fff"/><rect x="258" y="915" width="24" height="72" rx="9" fill="#fff"/><rect x="150" y="868" width="145" height="72" rx="34" fill="#fff"/><circle cx="150" cy="848" r="46" fill="#fff"/><path d="M168 815q34 8 26 60q-26 2-34-28Z" fill="#1F2A36"/><circle cx="135" cy="842" r="6" fill="#1F2A36"/><circle cx="105" cy="856" r="10" fill="#1F2A36"/><path d="M118 875q14 9 28 0" stroke="#1F2A36" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M128 890q28 16 52-4" stroke="#E8392E" stroke-width="12" fill="none"/><g fill="#1F2A36"><circle cx="215" cy="892" r="12"/><circle cx="256" cy="912" r="10"/><circle cx="246" cy="882" r="7"/><circle cx="197" cy="922" r="7"/></g>`}`}};
// ---------- kleine Bausteine für mehrere Szenen
const sonne=(x,y)=>`<g stroke="#FFC83D" stroke-width="13" stroke-linecap="round">${[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return`<path d="M${x+82*Math.cos(a)} ${y+82*Math.sin(a)}L${x+104*Math.cos(a)} ${y+104*Math.sin(a)}"/>`}).join('')}</g><circle cx="${x}" cy="${y}" r="62" fill="#FFC83D"/>`;
const HIMMEL='<rect y="-70" width="1600" height="1200" fill="url(#fsHimmel)"/>';
const moewe=(x,y,s=1)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-60 0q30-34 60 0q30-34 60 0" fill="none" stroke="#3A4754" stroke-width="10" stroke-linecap="round"/>`;
const koffer=(x,y,c)=>`<path d="M${x-20} ${y-62}v-16h40v16" fill="none" stroke="#3A4754" stroke-width="8"/><rect x="${x-48}" y="${y-64}" width="96" height="70" rx="10" fill="${c}"/><path d="M${x-24} ${y-64}v70M${x+24} ${y-64}v70" stroke="#0003" stroke-width="7"/>`;
const kopf=(x,y,m)=>`<circle cx="${x}" cy="${y}" r="26" fill="#F3C19A"/><circle cx="${x-9}" cy="${y}" r="3.5" fill="#1F2A36"/><circle cx="${x+9}" cy="${y}" r="3.5" fill="#1F2A36"/><path d="M${x-9} ${y+10}q9 8 18 0" stroke="#1F2A36" stroke-width="3.5" fill="none" stroke-linecap="round"/>${m?`<path d="M${x-28} ${y-10}q2-26 28-26t28 26Z" fill="${m}"/><rect x="${x-32}" y="${y-13}" width="64" height="8" rx="4" fill="${m}"/>`:`<path d="M${x-27} ${y-4}q0-28 27-28t27 28q-12-14-27-14t-27 14Z" fill="#7A4B2A"/>`}`;

// ---------- Szene Bahnhof
const BAHNHOF={id:'bahnhof',fehler:[
 {id:'uhr',k:[300,335,72]},{id:'fenster',k:[145,470,68]},{id:'tuer',k:[300,540,78]},{id:'wolke',k:[1055,65,120]},{id:'signal',k:[1490,395,85]},
 {id:'wagen',k:[630,775,150]},{id:'rauch',k:[1225,540,115]},{id:'lampe',k:[1330,765,55]},{id:'fahrgast',k:[260,752,52]},{id:'koffer',k:[420,1040,80]},
 {id:'glocke',k:[1105,680,52]},{id:'rad',k:[170,892,62]},{id:'kuh',k:[960,472,95]},{id:'baum',k:[690,500,125]},{id:'katze',k:[1330,1030,85]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);const wag=(x,c)=>`<rect x="${x-12}" y="668" width="344" height="26" rx="10" fill="#3A4550"/><rect x="${x}" y="690" width="320" height="170" rx="12" fill="${c}"/><rect x="${x}" y="812" width="320" height="16" fill="#fff8"/><rect x="${x-14}" y="855" width="352" height="20" rx="6" fill="#3A4550"/>${[28,120,212].map(d=>`<rect x="${x+d}" y="712" width="80" height="78" rx="8" fill="#CDEBF8"/>`).join('')}`;return`
${HIMMEL}${sonne(1370,80)}${F('wolke')?'':wolke(1005,75,1)}${wolke(640,110,.9)}
<path d="M0 560Q500 440 900 540T1600 500V1130H0Z" fill="#A9D98A"/><path d="M0 640Q800 590 1600 640V1130H0Z" fill="#8FC971"/>
${F('baum')?'':baum(690,620,1.05)}${baum(1580,620,.9)}
${F('kuh')?'':`<g transform="translate(0 -48)"><path d="M920 545v45M945 545v45M985 545v45M1008 545v45" stroke="#fff" stroke-width="13" stroke-linecap="round"/><rect x="900" y="485" width="122" height="70" rx="26" fill="#fff"/><circle cx="895" cy="480" r="28" fill="#fff"/><ellipse cx="882" cy="490" rx="17" ry="13" fill="#F4A9B4"/><circle cx="893" cy="471" r="4.5" fill="#1F2A36"/><path d="M905 455l14-14M884 454l-8-14" stroke="#7A4B2A" stroke-width="7" stroke-linecap="round"/><g fill="#1F2A36"><ellipse cx="950" cy="505" rx="17" ry="12"/><ellipse cx="992" cy="530" rx="15" ry="11"/></g><path d="M1020 500q16 20 6 44" stroke="#fff" stroke-width="7" fill="none"/></g>`}
<!-- Bahnhof -->
<rect x="80" y="260" width="440" height="355" fill="#F2C48D"/><path d="M45 270L300 140L555 270Z" fill="#B5503F"/>
<circle cx="300" cy="335" r="54" fill="#fff" stroke="#5B4A52" stroke-width="9"/><path d="${F('uhr')?'M300 335V300M300 335H336':'M300 335V296M300 335L276 356'}" stroke="#1F2A36" stroke-width="9" stroke-linecap="round" fill="none"/>
${fenster(110,430,F('fenster')?'#FFD23F':'#9BD8F5')}${fenster(420,430,'#9BD8F5')}<path d="M250 615V510q0-45 50-45t50 45v105Z" fill="${F('tuer')?'#2E9E63':'#7A4B2A'}"/><circle cx="332" cy="550" r="6" fill="#FFC83D"/>
<!-- Signal -->
<rect x="1482" y="440" width="16" height="430" fill="#7C8792"/><rect x="1452" y="325" width="76" height="140" rx="20" fill="#2B3138"/><circle cx="1490" cy="365" r="24" fill="${F('signal')?'#5A3030':'#FF4B3E'}"/><circle cx="1490" cy="425" r="24" fill="${F('signal')?'#3BE07C':'#24503A'}"/>
<!-- Gleis -->
<path d="M0 905H1600V985H0Z" fill="#A89B8C"/><g fill="#7A5A3F">${[...Array(20)].map((_,i)=>`<rect x="${i*84+8}" y="940" width="44" height="22"/>`).join('')}</g><rect y="930" width="1600" height="12" fill="#6B7681"/>
<!-- Zug -->
<rect x="420" y="842" width="70" height="12" fill="#3A4550"/><rect x="795" y="842" width="70" height="12" fill="#3A4550"/>
${wag(100,'#2F6FD3')}${wag(480,F('wagen')?'#8E4EC6':'#F0A030')}
${F('fahrgast')?'':`<g transform="translate(0 6)">${kopf(260,752)}</g>`}<g transform="translate(0 6)">${kopf(640,752,'#2F6FD3')}</g>
${[170,350,550,730].map(x=>rad(x,892,42,x===170&&F('rad')?'#E8392E':'#C9D2DA')).join('')}
${F('rauch')?'':`<g fill="#fff" opacity=".92"><circle cx="1222" cy="600" r="26"/><circle cx="1195" cy="560" r="36"/><circle cx="1245" cy="520" r="42"/><circle cx="1185" cy="490" r="40"/></g>`}
<rect x="960" y="705" width="345" height="140" rx="26" fill="#E8392E"/><rect x="850" y="610" width="150" height="240" rx="8" fill="#C92B22"/><rect x="830" y="590" width="190" height="28" rx="10" fill="#3A4550"/><rect x="876" y="645" width="98" height="85" rx="8" fill="#CDEBF8"/>${kopf(925,700,'#1F2A36')}
<path d="M1195 710V655h-14v-22h88v22h-14v55Z" fill="#2B3138"/>${F('glocke')?'':'<path d="M1072 706q4-10 6-28q2-24 27-24t27 24q2 18 6 28Z" fill="#FFC83D"/><circle cx="1105" cy="650" r="8" fill="#E0A21A"/>'}
<path d="M1150 705v140M1050 705v140" stroke="#FFC83D" stroke-width="9"/><rect x="845" y="840" width="480" height="24" rx="6" fill="#3A4550"/><path d="M1320 845l62 70h-62Z" fill="#3A4550"/>
${F('lampe')?'':'<circle cx="1322" cy="765" r="30" fill="#FFE27A" stroke="#3A4550" stroke-width="9"/>'}
${rad(925,880,54,'#FFC83D')}${rad(1085,880,54,'#FFC83D')}${rad(1230,895,39,'#FFC83D')}<path d="M925 880H1085" stroke="#C9D2DA" stroke-width="12" stroke-linecap="round"/>
<!-- Bahnsteig -->
<rect y="985" width="1600" height="145" fill="#CBD2D8"/><rect y="985" width="1600" height="16" fill="#fff"/>${koffer(420,1075,F('koffer')?'#E8609A':'#3D8BFF')}${koffer(560,1085,'#C96A3A')}
${F('katze')?'':`<path d="M1385 1070q42-6 30-58" fill="none" stroke="#E8912E" stroke-width="13" stroke-linecap="round"/><ellipse cx="1345" cy="1055" rx="46" ry="34" fill="#F2A03D"/><circle cx="1300" cy="1015" r="30" fill="#F2A03D"/><path d="M1274 1003l2-32 22 16ZM1326 1003l-2-32-22 16Z" fill="#F2A03D"/><circle cx="1290" cy="1013" r="4" fill="#1F2A36"/><circle cx="1310" cy="1013" r="4" fill="#1F2A36"/><path d="M1295 1022h10l-5 6Z" fill="#E8609A"/><path d="M1335 1024v24M1355 1024v24" stroke="#D07F1E" stroke-width="7" stroke-linecap="round"/>`}`}};

// ---------- Szene Flughafen
const FLUGHAFEN={id:'flughafen',fehler:[
 {id:'turm',k:[200,190,105]},{id:'sack',k:[1425,395,85]},{id:'flieger',k:[820,120,120]},{id:'leit',k:[508,465,98]},{id:'fluegelf',k:[720,630,42]},
 {id:'motor',k:[905,795,85]},{id:'treppe',k:[1270,800,125]},{id:'koffer',k:[395,935,60]},{id:'rad',k:[210,1010,55]},{id:'huetchen',k:[720,1010,75]},
 {id:'wolke',k:[495,130,115]},{id:'muetze',k:[1480,745,55]},{id:'halle',k:[1175,470,62]},{id:'stern',k:[1130,685,45]},{id:'ball',k:[1010,1040,65]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);return`
${HIMMEL}${sonne(1440,95)}${F('wolke')?'':wolke(445,140,1)}${wolke(1130,110,.9)}
${F('flieger')?'':`<g transform="translate(820 120)"><path d="M-95-8q0-22 40-22h90q50 0 62 26q-12 18-62 18h-90q-40 0-40-22Z" fill="#fff"/><path d="M-90-18l-20-46h34l34 38Z" fill="#E8392E"/><path d="M-10 2h50l-46 52h-28Z" fill="#C9D2DA"/><g fill="#3D8BFF"><circle cx="-20" cy="-12" r="6"/><circle cx="5" cy="-12" r="6"/><circle cx="30" cy="-12" r="6"/></g></g>`}
<path d="M0 560Q800 500 1600 560V1130H0Z" fill="#A9D98A"/>
<!-- Halle und Turm -->
<rect x="420" y="400" width="900" height="260" fill="#DCE6EE"/><path d="M395 400Q870 300 1345 400Z" fill="#4A7FB0"/>
${[650,770,890,1010,1130].map(x=>`<rect x="${x}" y="435" width="90" height="75" rx="6" fill="${x===1130&&F('halle')?'#FFD23F':'#9BD8F5'}" stroke="#fff" stroke-width="7"/>`).join('')}
<path d="M155 650L170 270H230L245 650Z" fill="#E9EEF2"/><path d="M165 400h70M160 500h80" stroke="#C9D2DA" stroke-width="10"/><path d="M110 170H290L262 270H138Z" fill="#9BD8F5" stroke="#4A5561" stroke-width="10" stroke-linejoin="round"/><path d="M200 172v96" stroke="#4A5561" stroke-width="8"/><rect x="100" y="142" width="200" height="30" rx="8" fill="${F('turm')?'#2E9E63':'#E8392E'}"/><path d="M200 142V95" stroke="#4A5561" stroke-width="8"/><circle cx="200" cy="92" r="11" fill="#E8392E"/>
<!-- Windsack -->
<path d="M1360 660V350" stroke="#7C8792" stroke-width="12"/><path d="M1362 358l130 24v32l-130 32Z" fill="${F('sack')?'#8E4EC6':'#FF7A1A'}"/><path d="M1398 365v72M1440 373v54" stroke="#fff" stroke-width="16"/>
<path d="M0 655H1600V1130H0Z" fill="#B9C2CB"/><path d="M0 1080H1600" stroke="#FFD23F" stroke-width="12" stroke-dasharray="90 50"/>
<!-- Flugzeug -->
<path d="M470 600L415 370H525L650 580Z" fill="${F('leit')?'#F4C430':'#2F6FD3'}"/><path d="M700 740v110M1190 740v110" stroke="#7C8792" stroke-width="16"/>${rad(680,868,30,'#C9D2DA')}${rad(730,868,30,'#C9D2DA')}${rad(1190,868,30,'#C9D2DA')}
<path d="M430 610q0-50 70-50H1230q130 10 165 95q-20 85-165 90H640Q470 730 430 610Z" fill="#fff"/><path d="M445 655q50 80 195 90H1230q145-5 165-90Z" fill="#E3EAF0"/>
<path d="M1262 590h52q26 14 42 40h-94Z" fill="#59C1F0"/>
${[640,720,800,880,960,1040].map(x=>x===720&&F('fluegelf')?`<circle cx="720" cy="630" r="22" fill="#fff"/><circle cx="720" cy="630" r="21" fill="#E8392E"/>`:`<circle cx="${x}" cy="630" r="21" fill="#59C1F0"/>`).join('')}
${F('stern')?'':`<path transform="translate(1094 648) scale(3)" d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8Z" fill="#FFB800"/>`}
<rect x="1172" y="585" width="66" height="125" rx="10" fill="#4A5561"/>
<path d="M800 690H1010L790 880H700Z" fill="#C3CED8"/><rect x="835" y="758" width="145" height="74" rx="36" fill="${F('motor')?'#E8392E':'#2F6FD3'}"/><ellipse cx="962" cy="795" rx="17" ry="35" fill="#2B3138"/>
${F('treppe')?'':`<path d="M1170 712h72L1385 890H1310Z" fill="#8C98A4"/><g stroke="#fff" stroke-width="9">${[0,1,2,3,4,5].map(i=>`<path d="M${1188+i*24} ${735+i*29}h64"/>`).join('')}</g><path d="M1242 672L1385 850V890M1242 672v40" fill="none" stroke="#FFC83D" stroke-width="10" stroke-linejoin="round"/>`}
<!-- Pilot -->
<path d="M1462 870v90M1498 870v90" stroke="#22304A" stroke-width="28"/><path d="M1435 815q0-34 34-34h22q34 0 34 34v75h-90Z" fill="#22304A"/><path d="M1480 782l-12 14 12 46 12-46Z" fill="#E8392E"/>${kopf(1480,752,F('muetze')?'#E8392E':'#22304A')}
<!-- Gepäckwagen -->
<rect x="300" y="955" width="240" height="24" rx="6" fill="#4A5561"/>${koffer(395,955,F('koffer')?'#2E9E63':'#E8392E')}${koffer(500,955,'#F0A030')}<rect x="255" y="962" width="60" height="10" fill="#4A5561"/>
<path d="M70 990V900h70l24-70h84v160Z" fill="#F4C430"/><path d="M160 895l16-48h54v48Z" fill="#CDEBF8"/>${rad(110,1010,34,'#C9D2DA')}${rad(210,1010,34,F('rad')?'#E8392E':'#C9D2DA')}${rad(345,1005,26,'#C9D2DA')}${rad(495,1005,26,'#C9D2DA')}
${huetchen(640,1040)}${F('huetchen')?'':huetchen(720,1040)}${huetchen(800,1040)}
${F('ball')?'<circle cx="1010" cy="1030" r="42" fill="#E8392E"/><path d="M970 1018q40 26 80 0" stroke="#fff" stroke-width="12" fill="none"/>':''}`}};

// ---------- Szene Hafen
const HAFEN={id:'hafen',fehler:[
 {id:'sonne',k:[180,95,120]},{id:'wolke',k:[1010,60,115]},{id:'licht',k:[1420,185,75]},{id:'streif',k:[1420,440,80]},{id:'segel',k:[245,520,120]},
 {id:'cont',k:[800,565,80],z:[725,527,150,76]},{id:'cont2',k:[640,485,80],z:[565,447,150,76]},{id:'flagge',k:[455,520,60]},{id:'rauch',k:[1078,345,95]},{id:'anker',k:[1165,735,65]},
 {id:'moewe',k:[640,190,85]},{id:'fisch',k:[430,985,100]},{id:'boje',k:[1330,930,95]},{id:'bull',k:[640,735,45]},{id:'kapitaen',k:[1080,520,55]},{id:'krebs',k:[1500,770,72]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);const con=(x,y,c)=>`<rect x="${x}" y="${y}" width="150" height="76" rx="4" fill="${c}"/><path d="${[25,50,75,100,125].map(d=>`M${x+d} ${y+8}v60`).join('')}" stroke="#0002" stroke-width="6"/>`;return`
${HIMMEL}${F('sonne')?'':sonne(180,95)}${F('wolke')?'':wolke(960,70,1)}${wolke(390,150,.85)}${F('moewe')?'':moewe(640,190,1.1)}${moewe(1220,250,.7)}
<path d="M0 600H1600V1130H0Z" fill="#4DB3E6"/>
<!-- Segelboot -->
<path d="M245 385V670" stroke="#7A4B2A" stroke-width="11"/><path d="M256 395L365 640H256Z" fill="#fff"/><path d="M234 420L130 640H234Z" fill="${F('segel')?'#F4C430':'#FF6B5B'}"/><path d="M110 662H385q-20 62-70 62H180q-50 0-70-62Z" fill="#A5663A"/>
<!-- Leuchtturm -->
<path d="M1270 830Q1290 700 1400 690T1600 650V850H1270Z" fill="#8C98A4"/><path d="M1340 830Q1400 745 1600 740V850H1340Z" fill="#74818D"/>
<path d="M1352 700L1372 240H1468L1488 700Z" fill="#fff"/><path d="M1370 290H1470L1473.5 360H1366.9Z" fill="#E8392E"/><path d="M1363.5 435H1476.5L1479.6 505H1360.5Z" fill="${F('streif')?'#2F6FD3':'#E8392E'}"/><path d="M1357.4 580H1482.8L1485.8 650H1354.3Z" fill="#E8392E"/>
<rect x="1355" y="232" width="130" height="18" rx="6" fill="#3A4550"/><rect x="1382" y="160" width="76" height="74" fill="${F('licht')?'#6B7681':'#FFE27A'}" stroke="#3A4550" stroke-width="8"/><path d="M1365 162q55-62 110 0Z" fill="#E8392E"/>
${F('krebs')?'':`<path d="M1462 782l-22 16M1470 795l-16 20M1538 782l22 16M1530 795l16 20" stroke="#D9402F" stroke-width="8" stroke-linecap="round"/><ellipse cx="1500" cy="778" rx="42" ry="27" fill="#F05A45"/><circle cx="1487" cy="746" r="8" fill="#fff"/><circle cx="1513" cy="746" r="8" fill="#fff"/><circle cx="1487" cy="746" r="4" fill="#1F2A36"/><circle cx="1513" cy="746" r="4" fill="#1F2A36"/><circle cx="1448" cy="748" r="15" fill="#F05A45"/><circle cx="1552" cy="748" r="15" fill="#F05A45"/><path d="M1488 785q12 9 24 0" stroke="#1F2A36" stroke-width="4" fill="none"/>`}
<!-- Frachter -->
<path d="M455 645V480" stroke="#7C8792" stroke-width="10"/><path d="M460 484h84l-20 26 20 26H460Z" fill="${F('flagge')?'#2E9E63':'#E8392E'}"/>
${con(565,527,'#F4C430')}${con(565,447,F('cont2')?'#FF8A2B':'#2E9E63')}${con(725,447,'#E8392E')}${con(725,527,F('cont')?'#E8609A':'#3D8BFF')}${con(885,527,'#8E4EC6')}
${F('rauch')?'':`<g fill="#E6EDF2"><circle cx="1072" cy="388" r="22"/><circle cx="1095" cy="350" r="32"/><circle cx="1055" cy="312" r="36"/></g>`}<rect x="1045" y="395" width="60" height="75" fill="#E8392E"/><rect x="1045" y="412" width="60" height="16" fill="#fff"/>
<rect x="1035" y="465" width="170" height="185" rx="8" fill="#fff"/><rect x="1050" y="482" width="140" height="72" rx="8" fill="#9BD8F5"/>${F('kapitaen')?'':`<g transform="translate(0 6)">${kopf(1080,520,'#22304A')}</g>`}<rect x="1055" y="580" width="42" height="42" rx="6" fill="#9BD8F5"/><rect x="1140" y="580" width="42" height="42" rx="6" fill="#9BD8F5"/>
<path d="M410 645H1260L1200 850H500Z" fill="#22405F"/><path d="M455 790H1218L1200 850H500Z" fill="#C92B22"/>${[560,640,720,800,880].map(x=>`<circle cx="${x}" cy="735" r="21" fill="${x===640&&F('bull')?'#FFD23F':'#9BD8F5'}" stroke="#fff" stroke-width="7"/>`).join('')}
${F('anker')?'':'<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"><circle cx="1165" cy="698" r="11"/><path d="M1165 710v66M1143 724h44M1130 748q4 28 35 28t35-28"/></g>'}
<!-- Wasser vorne -->
<path d="M0 830${[0,1,2,3,4,5,6,7].map(()=>'q50-34 100 0t100 0').join('')}V1130H0Z" fill="#2F96D0"/><path d="M0 1040${[0,1,2,3,4,5,6,7].map(()=>'q50 30 100 0t100 0').join('')}V1130H0Z" fill="#2382BB"/>
${F('fisch')?'':'<path d="M505 985l56-42q-8 42 0 84Z" fill="#E56A10"/><ellipse cx="435" cy="985" rx="86" ry="47" fill="#FF8A2B"/><path d="M420 938q34-34 56 8Z" fill="#E56A10"/><path d="M440 940q22 45 0 90" stroke="#fff" stroke-width="15" fill="none"/><circle cx="385" cy="972" r="11" fill="#fff"/><circle cx="383" cy="972" r="6" fill="#1F2A36"/><path d="M356 998q14 10 26 2" stroke="#1F2A36" stroke-width="5" fill="none"/>'}
<ellipse cx="820" cy="1015" rx="52" ry="29" fill="#FFD23F"/><path d="M862 1015l38-28q-6 28 0 56Z" fill="#E0AE1A"/><circle cx="792" cy="1007" r="6" fill="#1F2A36"/>
${F('boje')?'':'<path d="M1300 965l18-105h24l18 105Z" fill="#E8392E"/><path d="M1309 912h42l5 28h-52Z" fill="#fff"/><circle cx="1330" cy="850" r="14" fill="#FFE27A"/><ellipse cx="1330" cy="970" rx="60" ry="18" fill="#B02A20"/>'}`}};

// ---------- Szene Bauernhof
const HOF={id:'bauernhof',fehler:[
 {id:'wolke',k:[640,70,120]},{id:'tor',k:[330,590,105]},{id:'luke',k:[330,345,62]},{id:'silo',k:[625,300,85]},{id:'aepfel',k:[1420,420,135]},
 {id:'hut',k:[1090,410,68]},{id:'traktor',k:[940,745,95],z:[790,665,320,165]},{id:'auspuff',k:[1040,588,76]},{id:'felge',k:[720,800,82]},{id:'schwein',k:[170,960,115]},
 {id:'huhn',k:[480,985,85]},{id:'ente',k:[1330,985,80]},{id:'schaf',k:[1370,725,100]},{id:'blume',k:[1540,890,75]},{id:'hahn',k:[330,150,65]},{id:'ei',k:[590,1055,45]}],
 zeichne(an){const F=id=>an.some(f=>f.id===id);return`
${HIMMEL}${sonne(1010,95)}${F('wolke')?'':wolke(590,80,1)}${wolke(1300,90,1.05)}
<path d="M0 560Q500 470 1000 540T1600 510V1130H0Z" fill="#A9D98A"/><path d="M800 600Q1200 520 1600 560V680H700Z" fill="#E8CF6A"/><path d="M0 690Q800 640 1600 690V1130H0Z" fill="#8FC971"/>
<!-- Silo und Scheune -->
<rect x="560" y="300" width="130" height="390" fill="#D5DCE2"/><path d="M560 302q0-75 65-75t65 75Z" fill="${F('silo')?'#E8912E':'#8C98A4'}"/><path d="M560 400h130M560 500h130M560 600h130" stroke="#B4BEC8" stroke-width="8"/>
<path d="M120 700V400L200 290L330 215L460 290L540 400V700Z" fill="#C8402F"/><path d="M95 410L185 280L330 195L475 280L565 410" fill="none" stroke="#5B4A52" stroke-width="28" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="330" cy="345" r="40" fill="${F('luke')?'#FFD23F':'#5E2A22'}" stroke="#fff" stroke-width="10"/><rect x="235" y="490" width="190" height="210" fill="${F('tor')?'#3D8BFF':'#A32F21'}" stroke="#fff" stroke-width="12"/><path d="M235 490L425 700M425 490L235 700" stroke="#fff" stroke-width="12"/>
<path d="M330 195V130" stroke="#3A4550" stroke-width="8"/>${F('hahn')?'':'<path d="M285 150h90" stroke="#3A4550" stroke-width="7"/><path d="M300 138q-8-34-18-40q34-4 40 16q18 0 26-26q20 2 22 18l14 8-14 4q-4 24-30 28h-24Z" fill="#3A4550"/><path d="M345 88l6-12 6 8 8-6 2 14Z" fill="#E8392E"/>'}
<!-- Apfelbaum -->
<rect x="1398" y="500" width="44" height="190" fill="#8A5A3B"/><g fill="#3E9B57"><circle cx="1420" cy="370" r="110"/><circle cx="1335" cy="440" r="78"/><circle cx="1505" cy="440" r="78"/><circle cx="1420" cy="470" r="80"/></g>${F('aepfel')?'':`<g fill="#E8392E">${[[1360,350],[1430,310],[1480,390],[1400,420],[1330,450],[1460,470],[1520,440]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="17"/>`).join('')}</g>`}
<!-- Vogelscheuche -->
<path d="M1090 450V680M1000 520H1180" stroke="#8A5A3B" stroke-width="15" stroke-linecap="round"/><path d="M1035 492h110l-14 120h-82Z" fill="#3D7EDB"/><path d="M1062 545h26v26h-26Z" fill="#F4C430"/><circle cx="1090" cy="455" r="34" fill="#F2D6A8"/><circle cx="1079" cy="452" r="4.5" fill="#1F2A36"/><circle cx="1101" cy="452" r="4.5" fill="#1F2A36"/><path d="M1078 468q12 9 24 0" stroke="#1F2A36" stroke-width="4" fill="none"/><path d="M1040 430h100v-10h-22l-10-52h-36l-10 52h-22Z" fill="${F('hut')?'#2E9E63':'#7A4B2A'}"/>
<!-- Zaun -->
<g fill="#fff"><rect x="1150" y="660" width="450" height="14"/><rect x="1150" y="700" width="450" height="14"/>${[1165,1235,1305,1375,1445,1515,1585].map(x=>`<rect x="${x-11}" y="635" width="22" height="100" rx="5"/>`).join('')}</g>
${F('schaf')?'':`<path d="M1340 770v45M1400 770v45" stroke="#3A4550" stroke-width="14" stroke-linecap="round"/><g fill="#FFFDF7" stroke="#D9DEE3" stroke-width="4"><circle cx="1335" cy="725" r="34"/><circle cx="1405" cy="725" r="36"/><circle cx="1370" cy="700" r="38"/><circle cx="1370" cy="750" r="36"/></g><circle cx="1370" cy="727" r="40" fill="#FFFDF7"/><ellipse cx="1312" cy="712" rx="25" ry="30" fill="#3A4550"/><circle cx="1304" cy="707" r="5" fill="#fff"/><circle cx="1320" cy="707" r="5" fill="#fff"/>`}
<!-- Traktor -->
${F('auspuff')?'':'<rect x="1031" y="575" width="18" height="95" fill="#4A5561"/><path d="M1040 572q-20-30 4-48q22 20-4 48" fill="#D9DEE3"/>'}
<path d="M690 720V560H860l28 105V790H690Z" fill="#2E9E63"/><path d="M720 580H842l20 80H720Z" fill="#CDEBF8"/><rect x="675" y="540" width="205" height="26" rx="10" fill="#1F7A49"/><g transform="translate(0 0)">${kopf(785,632,'#E8392E')}</g>
<path d="M815 665H1085q25 0 25 25V830H780Z" fill="${F('traktor')?'#E8392E':'#2E9E63'}"/><g stroke="#0003" stroke-width="8"><path d="M1040 700h55M1040 725h55M1040 750h55"/></g><circle cx="1105" cy="700" r="0" fill="#FFE27A"/>
${rad(720,800,98,F('felge')?'#E8392E':'#F4C430')}${rad(1050,835,62)}
<!-- Tiere vorne -->
${F('schwein')?'':'<path d="M120 1000v42M160 1005v42M205 1005v42M240 1000v42" stroke="#EE8FA3" stroke-width="20" stroke-linecap="round"/><path d="M262 940q32-6 22-34q-22 2-12 20" fill="none" stroke="#EE8FA3" stroke-width="8" stroke-linecap="round"/><ellipse cx="180" cy="960" rx="92" ry="58" fill="#F7A8B8"/><circle cx="100" cy="930" r="46" fill="#F7A8B8"/><path d="M75 895l-4-32 32 16ZM128 893l12-28 10 34Z" fill="#EE8FA3"/><ellipse cx="86" cy="942" rx="22" ry="16" fill="#EE8FA3"/><circle cx="79" cy="942" r="4" fill="#A8485E"/><circle cx="93" cy="942" r="4" fill="#A8485E"/><circle cx="84" cy="917" r="5" fill="#1F2A36"/><circle cx="114" cy="917" r="5" fill="#1F2A36"/>'}
${F('huhn')?'':'<path d="M465 1030v28M495 1030v28" stroke="#E8912E" stroke-width="7" stroke-linecap="round"/><path d="M425 985q0-20 20-20q0-52 32-52t32 40q30 0 44-26q8 100-66 106q-62 0-62-48Z" fill="#fff"/><path d="M460 915q0-22 12-16q6-14 14 0q14-6 10 16Z" fill="#E8392E"/><path d="M446 938l-24 9 24 10Z" fill="#FF9A1F"/><circle cx="466" cy="936" r="5" fill="#1F2A36"/><path d="M480 985q20 26 44 0" stroke="#D9DEE3" stroke-width="7" fill="none" stroke-linecap="round"/>'}
<path d="M560 1085q30 14 62 0l12-16h-86Z" fill="#C99A4A"/><ellipse cx="575" cy="1056" rx="15" ry="19" fill="#FFF6E6"/>${F('ei')?'<ellipse cx="605" cy="1054" rx="15" ry="19" fill="#3D8BFF"/>':'<ellipse cx="605" cy="1054" rx="15" ry="19" fill="#FFF6E6"/>'}
<ellipse cx="1300" cy="1040" rx="230" ry="58" fill="#5CBDEB"/><ellipse cx="1300" cy="1034" rx="205" ry="46" fill="#7CCEF4"/>
${F('ente')?'':'<path d="M1270 995q24 14 44 0q36 4 70-22q4 70-54 70q-60 0-60-48Z" fill="#FFC83D"/><circle cx="1292" cy="965" r="30" fill="#FFC83D"/><path d="M1266 962l-28 10 28 10Z" fill="#FF7A1A"/><circle cx="1284" cy="958" r="5" fill="#1F2A36"/>'}
<path d="M1540 1000V880" stroke="#3E9B57" stroke-width="12"/><path d="M1540 965q-40-4-44-36q42 0 44 36" fill="#3E9B57"/><g fill="${F('blume')?'#E8609A':'#FFC83D'}">${[...Array(10)].map((_,i)=>`<circle cx="${1540+40*Math.cos(i*Math.PI/5)}" cy="${880+40*Math.sin(i*Math.PI/5)}" r="17"/>`).join('')}</g><circle cx="1540" cy="880" r="29" fill="#7A4B2A"/>`}};

export const SZENEN=[BAU,WACHE,BAHNHOF,FLUGHAFEN,HAFEN,HOF];
