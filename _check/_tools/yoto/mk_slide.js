const fs=require('fs'); const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let uid=0;
function part(d,w,fill){ const id='m'+(++uid); const sh=fill?`fill="X" stroke="X" stroke-width="${w}"`:`fill="none" stroke="X" stroke-width="${w}"`;
  const P=(col,ww,extra='')=>`<path d="${d}" ${fill?`fill="${col}"`:'fill="none"'} stroke="${col}" stroke-width="${ww}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="2000" height="1250">${P('#fff',w)}</mask>`
   +P('#0a2a8f',w+18)+P('url(#gb)',w)
   +`<g mask="url(#${id})"><g filter="url(#b8)" transform="translate(${w*0.30},${w*0.20})" opacity=".75">${P('#0a56cf',w*0.55)}</g>`
   +`<g filter="url(#b4)" transform="translate(${-w*0.27},${-w*0.2})" opacity=".8">${fill?'':P('#8fd2ff',w*0.16)}</g></g>`; }
function head(x,y,r){ return `<circle cx="${x}" cy="${y}" r="${r+9}" fill="#0a2a8f"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gh)"/>`
  +`<ellipse cx="${x-r*0.38}" cy="${y-r*0.45}" rx="${r*0.3}" ry="${r*0.17}" transform="rotate(-35 ${x-r*0.38} ${y-r*0.45})" fill="#fff" opacity=".55" filter="url(#b4)"/>`; }
function hand(x,y,r=38){ return `<circle cx="${x}" cy="${y}" r="${r+9}" fill="#0a2a8f"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gh)"/>`; }
const L=(...p)=>'M'+p.map(q=>q.join(' ')).join(' L');
const Q=(a,c,b)=>`M${a.join(' ')} Q${c.join(' ')} ${b.join(' ')}`;
function body(dx=0){ const X=v=>v+dx;
  return { shadow:`<ellipse cx="${X(1705)}" cy="1178" rx="230" ry="34" fill="#000" opacity=".28" filter="url(#b12)"/>`,
   legs: part(L([X(1652),770],[X(1642),960],[X(1634),1140]),84)+part(L([X(1634),1150],[X(1590),1158]),64)
        +part(L([X(1750),770],[X(1764),960],[X(1772),1140]),84)+part(L([X(1772),1150],[X(1818),1158]),64),
   torso: part(`M${X(1632)} 462 L${X(1770)} 462 L${X(1760)} 770 L${X(1642)} 770 Z`,84,true),
   head: head(X(1702),300,112) }; }
const DEFS=`<defs>
 <linearGradient id="gb" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#3ba2ff"/><stop offset=".55" stop-color="#1583ff"/><stop offset="1" stop-color="#0d6bea"/></linearGradient>
 <radialGradient id="gh" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#6fc0ff"/><stop offset=".45" stop-color="#1888ff"/><stop offset="1" stop-color="#0a50c4"/></radialGradient>
 <filter id="b4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter><filter id="b8" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><filter id="b12" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="14"/></filter>
 <filter id="ds" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="14"/><feOffset dy="16"/><feComponentTransfer><feFuncA type="linear" slope=".4"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff1e4"/><stop offset="1" stop-color="#f7f3e3"/></linearGradient>
 <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b48a"/><stop offset="1" stop-color="#e2d2ae"/></linearGradient>
 <linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <clipPath id="sc"><rect x="82" y="92" width="1376" height="862" rx="6"/></clipPath></defs>`;
function scene(img){ return `<rect width="2000" height="1250" fill="url(#bg)"/><rect y="1075" width="2000" height="175" fill="url(#fl)"/><rect y="1075" width="2000" height="5" fill="#a8905f"/>
 <ellipse cx="770" cy="1118" rx="330" ry="26" fill="#000" opacity=".22" filter="url(#b12)"/>
 <path d="M690 970 L850 970 L880 1090 L660 1090 Z" fill="#2a2f36"/><rect x="560" y="1082" width="420" height="30" rx="12" fill="#1c2026"/>
 <g filter="url(#ds)"><rect x="56" y="66" width="1428" height="914" rx="26" fill="#1c2026"/><rect x="60" y="70" width="1420" height="906" rx="23" fill="#30363f"/><rect x="74" y="84" width="1392" height="878" rx="12" fill="#0c0e11"/></g>
 <image href="${img}" x="82" y="92" width="1376" height="862" preserveAspectRatio="xMidYMid slice" clip-path="url(#sc)"/>
 <rect x="82" y="92" width="1376" height="862" rx="6" fill="url(#gl)"/>`; }
const pencil=(x,y,ang)=>`<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0 L34 -15 L34 15 Z" fill="#f2c98a" stroke="#222" stroke-width="5" stroke-linejoin="round"/><path d="M0 0 L12 -5 L12 5 Z" fill="#222"/><rect x="34" y="-15" width="150" height="30" fill="#e8322c" stroke="#222" stroke-width="5"/><rect x="184" y="-15" width="26" height="30" fill="#c9c9c9" stroke="#222" stroke-width="5"/><rect x="40" y="-11" width="140" height="8" fill="#ff8a80" opacity=".8"/></g>`;
const spark=(x,y,s,c='#ffd21e')=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 -30 Q4 -4 30 0 Q4 4 0 30 Q-4 4 -30 0 Q-4 -4 0 -30Z" fill="${c}" stroke="#fff" stroke-width="4"/>`;
const paper=(x,y,ang)=>`<g transform="translate(${x} ${y}) rotate(${ang})" filter="url(#ds)"><rect x="-105" y="-140" width="210" height="280" fill="#fff" stroke="#222" stroke-width="6"/><text x="0" y="-92" text-anchor="middle" font-size="34" font-weight="900" font-family="sans-serif" fill="#111">御見積書</text><rect x="-80" y="-70" width="160" height="38" fill="#1c6b3c"/><text x="0" y="-42" text-anchor="middle" font-size="25" font-weight="900" font-family="sans-serif" fill="#fff">¥1,129,480</text>${[0,1,2,3,4].map(i=>`<rect x="-80" y="${-14+i*28}" width="160" height="20" fill="${i%2?'#e9efe9':'#d5e3d8'}"/>`).join('')}</g>`;
const SL={
 1:()=>{ const b=body(); return scene('s1.jpg')+`<circle cx="1234" cy="646" r="26" fill="none" stroke="#ff3b30" stroke-width="7"/><circle cx="1234" cy="646" r="44" fill="none" stroke="#ff3b30" stroke-width="5" opacity=".45"/>`
   +b.shadow+b.legs+part(Q([1782,480],[1850,640],[1800,770]),62)+hand(1798,782)+b.torso+b.head
   +pencil(1238,649,12)+part(Q([1625,482],[1545,620],[1400,684]),62)+hand(1392,688,42); },
 2:()=>{ const b=body(); return scene('s2.jpg')+spark(1000,340,1.5)+spark(1085,440,.8,'#fff3a0')+spark(915,275,.7,'#fff3a0')
   +b.shadow+b.legs+b.torso+part(L([1782,480],[1880,560],[1850,400]),62)+hand(1848,388,42)+b.head
   +part(Q([1625,482],[1540,600],[1425,560]),62)+hand(1415,556,42); },
 3:()=>{ const b=body(); return scene('s3.jpg')+`<rect x="936" y="529" width="500" height="76" rx="14" fill="none" stroke="#ff3b30" stroke-width="9"/>`
   +b.shadow+b.legs+b.torso+b.head+paper(1856,650,8)+part(L([1782,480],[1860,610],[1836,700]),62)+hand(1834,712,42)
   +part(Q([1625,482],[1580,600],[1512,640]),62)+hand(1506,644,42); } };
(async()=>{ const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:2000,height:1250}});
  for(const n of process.argv.slice(2)){ uid=0; const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1250" width="2000" height="1250">${DEFS}${SL[n]()}</svg>`;
    fs.writeFileSync('p'+n+'.html','<body style="margin:0">'+svg); await pg.goto('file://'+__dirname+'/p'+n+'.html'); await pg.waitForTimeout(600);
    await pg.screenshot({path:'out'+n+'.jpg',type:'jpeg',quality:86}); console.log('ok',n); }
  await br.close(); })();
