import React from 'react';
export const W=900,H=360,TAU=Math.PI*2;
export const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
export const E=[
['撒哈拉岩画','约公元前4000年','OCHRE ON STONE','#dec094','#683828','#a04428','#efd4a5'],
['埃及壁画','约公元前1300年','PIGMENT ON PLASTER','#e7cd98','#483b32','#287c78','#f7e9c8'],
['汉画像石拓片','约公元100年','INK RUBBING','#292d2c','#e8e3cf','#a4916e','#d6d4bf'],
['唐代白描','约750年','CONTOUR ON SILK','#efdfbd','#473c33','#aa5140','#fbf0d9'],
['宋代山水','约1000年','INK WASH','#e0e1ce','#354b45','#859c8a','#f1f1de'],
['清明上河图','约1100年','HANDSCROLL','#dfcda3','#5d5040','#995c3c','#f2e4be'],
['玛雅抄本','约1200年','BARK PAPER CODEX','#e4cf99','#3f3630','#ad4738','#f3e7bf'],
['莫卧儿细密画','约1600年','OPAQUE WATERCOLOUR','#a8c8b6','#34483f','#a3454d','#fff0cf'],
['八大山人','约1690年','INK & ABSENCE','#eee9d8','#272e2c','#ac4533','#f9f5e9'],
['爪哇皮影戏','约1800年','PIERCED HIDE','#e49b48','#422b2b','#8e492f','#f1c675'],
['浮世绘','1830年代','COLOUR WOODCUT','#b7d2cd','#274657','#b2513c','#f8edcf'],
['星月夜','1889年','IMPASTO IN MOTION','#253b69','#162c48','#e7b554','#e3e9cc'],
['呐喊','1893年','EXPRESSIONIST OIL','#d18559','#383635','#ab4a3b','#e7dab6'],
['诺斯费拉图','1922年','SILENT CINEMA','#999990','#191c1b','#666960','#dddcd2'],
['示波器矢量图','1950年代','PHOSPHOR TRACE','#102420','#8bf3aa','#3bb381','#172e26'],
['8-bit像素游戏','1980年代','TILE & SPRITE','#8ec6c8','#26334b','#e0a046','#fff0ca'],
['早期聊天窗口','2000年代','INDEXED COLOUR','#468985','#25335e','#5671a1','#fff5d4'],
['蒸汽波','2010年代','ANALOGUE DRIFT','#cc91c9','#57457f','#e96991','#e7e0eb'],
['竖屏短视频','2020年代','VERTICAL LOOP','#e2b59b','#332f36','#dc514e','#fff1dc'],
['代码美学','2020年代·大模型时代','VECTOR SOURCE','#19262c','#9fd9c9','#ffaf76','#263d43']
];
export const BODY='M 24 61 Q 42 68 57 62 C 72 55 90 58 99 49 C 110 40 97 22 109 13 C 118 5 136 10 137 21 Q 137 29 128 32 C 117 42 133 55 116 74 Q 104 88 83 89 C 61 94 44 80 24 61 Z';
export const BILL='M 130 21 Q 160 23 203 32 Q 207 34 201 37 L 130 30 Q 125 27 130 21 Z';
export const POUCH='M 128 28 L 203 34 C 194 40 187 39 180 44 Q 156 58 140 48 Q 130 42 128 28 Z';
export const WING='M 101 62 C 83 57 66 68 38 65 L 51 75 L 43 73 Q 66 91 86 81 Q 98 77 101 62 Z';
export function Defs(){return <defs>
<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M-1 5L5 -1M1 7L7 1" stroke="#463d34" opacity=".32" strokeWidth=".9"/></pattern>
<pattern id="pin" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#e2aa62"/></pattern>
<pattern id="screen" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 3.5H4" stroke="#000" strokeWidth="1" opacity=".25"/></pattern>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.3" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="papergrain" x="0" y="0" width="100%" height="100%"><feTurbulence baseFrequency=".58" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
<filter id="bleed"><feGaussianBlur stdDeviation="1.3"/></filter>
<filter id="bloom" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="sprite" filterUnits="userSpaceOnUse" x="0" y="0" width="222" height="186" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"><feFlood x="0" y="0" width="1" height="1" floodColor="white" result="dot"/><feComposite x="0" y="0" width="3" height="3" in="dot" in2="dot" operator="over" result="cell"/><feTile in="cell"/><feComposite in="SourceGraphic" operator="in"/><feMorphology operator="dilate" radius="1.25"/></filter>
<radialGradient id="lamp"><stop stopColor="#ffe2a0"/><stop offset=".62" stopColor="#e9ae60"/><stop offset="1" stopColor="#9a5a36"/></radialGradient>
<linearGradient id="vsky" x2="0" y2="1" gradientUnits="objectBoundingBox" gradientTransform="scale(1 1)"><stop stopColor="#7166b8"/><stop offset=".6" stopColor="#d497cc"/><stop offset="1" stopColor="#ffb398"/></linearGradient>
</defs>}
export function Grain({opacity=.15}){return <rect width="100%" height="100%" pointerEvents="none" filter="url(#papergrain)" opacity={opacity} style={{mixBlendMode:'multiply'}}/>}
export function PelicanBicycle({i=0,t=0,x=0,y=0,s=1,angle=0,pace=1,shadow=false,shout=0,twist=0}){
const e=E[i],ink=shadow?'#161816':e[4],line=i===14||i===19,cut=i===9,stone=i===2,black=shadow||cut,body=shadow?ink:cut?'#55332d':e[6],edge=i===3||i===7?1.3:i===15?3.8:2.2;
const gold=black||line?ink:stone?'#bab8a6':i===13?'#a5a69d':i===0?'#ac633b':'#df9d50',frame=black||line||stone?ink:e[5];
const theta=t*pace*TAU/30,wx=a=>105+16*Math.cos(a),wy=a=>140+16*Math.sin(a),a=theta+.4;
const wheel=(cx,k)=><g key={cx} transform={`translate(${cx} 140) rotate(${theta*180/Math.PI*1.42})`}><circle r="33" fill="none" stroke={ink} strokeWidth={i===15?5:3.8}/><circle r="29.7" fill="none" stroke={ink} strokeWidth=".9"/>{seq(i===0?8:16,j=><path key={j} d="M0 0L3 -30" transform={`rotate(${360*j/(i===0?8:16)})`} stroke={ink} opacity=".83" strokeWidth=".95"/>)}<circle r="3.5" fill={gold} stroke={ink} strokeWidth="1.2"/></g>;
const leg=(p,far)=>{const xx=wx(p),yy=wy(p),kx=(far?94:103)+10*Math.cos(p),ky=107+4*Math.sin(p);return <g strokeLinejoin="round" strokeLinecap="round"><path d={`M${far?79:85} 85 L${kx} ${ky} L${xx-4} ${yy-3}`} fill="none" stroke={ink} strokeWidth="5"/><path d={`M${far?79:85} 85 L${kx} ${ky} L${xx-4} ${yy-3}`} fill="none" stroke={gold} strokeWidth="2.7"/><path d={`M${xx-5} ${yy-7} q6 5 13 5 l-2 2 3 1 -17 1z`} fill={gold} stroke={ink} strokeWidth="1.4"/><path d={`M${xx-7} ${yy+3}h16`} stroke={ink} strokeWidth="3"/></g>};
return <g transform={`translate(${x} ${y}) scale(${s}) rotate(${angle} 105 140)`}><g filter={i===15?'url(#sprite)':i===0||i===2||i===11?'url(#rough)':i===14?'url(#bloom)':undefined}>
{wheel(47,0)}{wheel(178,1)}{leg(a+Math.PI,true)}
<g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M47 140L84 96 105 140 47 140M84 96L155 91 105 140M151 82L178 140M84 96L80 85M151 82L147 72Q145 68 153 68H162" stroke={ink} strokeWidth="5.3"/><path d="M47 140L84 96 105 140 47 140M84 96L155 91 105 140M151 82L178 140" stroke={frame} strokeWidth="2.9"/><path d="M49 135L104 130A10 10 0 1 1 104 150L47 145" stroke={ink} strokeWidth="1.2"/><circle cx="105" cy="140" r="9" stroke={ink} strokeWidth="2.5"/><path d={`M${wx(a+Math.PI)} ${wy(a+Math.PI)} L${wx(a)} ${wy(a)}`} stroke={ink} strokeWidth="3.3"/><path d="M69 85Q81 86 92 84M154 68H163" stroke={ink} strokeWidth="5"/></g>
{leg(a,false)}<g transform={`translate(0 ${1.2*Math.cos(2*a)}) skewX(${twist})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round" strokeWidth={edge}>
<path d={BODY} fill={body}/><path d="M104 64Q119 52 115 37M102 71Q113 64 117 54" fill="none" opacity=".52" strokeWidth="1.2"/>
<path d={WING} fill={black?body:line?body:stone?'#c7c4b4':i===11?'#a4c8bc':i===13?'#adada3':'#d1cabe'}/><path d="M91 66Q78 78 54 74M82 66Q67 73 46 69M88 72Q79 81 65 82" fill="none" strokeWidth="1.25"/>
{(cut||i===7||stone||i===10)&&<path d={WING} fill={cut?'url(#pin)':'url(#hatch)'} stroke="none"/>}
<g transform={`rotate(${shout*14} 130 28)`}><path d={POUCH} fill={line?body:gold}/><path d="M140 34Q152 47 167 44M148 35Q161 44 174 41" fill="none" opacity=".55" strokeWidth="1.15"/></g>
<path d={BILL} fill={line?body:black?body:stone||i===13?'#d4d1be':'#f4c976'}/><path d="M136 25L191 32" strokeWidth="1" fill="none"/>
<circle cx="126" cy="19" r={i===8?5.1:3.5} fill={cut?gold:line?body:'#fff6de'} strokeWidth="1.3"/><circle cx={i===8?127.4:126.7} cy={i===8?16.3:19.1} r="1.7" fill={ink} stroke="none"/>
</g></g></g>}
export function Person({x,y,s=1,ink='#4a4035',robe='#ab6552',flip=1,look=0}){return <g transform={`translate(${x} ${y}) scale(${s*flip} ${s})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round"><path d="M-4 -14L-6 0M4 -14L8 -1" fill="none" strokeWidth="2.6"/><path d="M-4 -37Q-9 -29 -9 -12Q-2 -9 9 -13L5 -35Z" fill={robe} strokeWidth="1.4"/><path d="M2 -33Q9 -23 15 -29" fill="none" strokeWidth="2"/><g transform={`rotate(${look} 1 -38)`}><path d="M-4 -39Q-9 -49 0 -50Q6 -50 6 -44L8 -42L5 -41L4 -37Z" fill="#d9b48a" strokeWidth="1"/><path d="M-6 -45Q-7 -52 -1 -52Q7 -53 7 -46L1 -47L-4 -42Z" fill={ink}/></g></g>}
export function Hills({y=200,h=70,c='#718276',seed=1,step=22}){const pts=seq(Math.ceil(960/step),j=>`${-20+j*step},${y-h*(.32+.22*Math.sin(j*.55+seed)+.23*Math.sin(j*.29+seed*2)+.32*noise(seed*70+j))}`).join(' ');return <polygon points={`-20,360 ${pts} 945,360`} fill={c}/>}
export function Scene({i,t,back,front,x,y=87,s=1.38,angle=0,pace=1,shout=0,twist=0,ground=true}){const e=E[i],bx=x===undefined?264+Math.min(t,86)*1.28:x;return <g><rect width="900" height="360" fill={e[3]}/>{back}{ground&&<ellipse cx={bx+113*s} cy={y+174*s} rx={92*s} ry={3.6*s} fill={e[4]} opacity=".12"/>}<PelicanBicycle i={i} t={t} x={bx} y={y} s={s} angle={angle} pace={pace} shout={shout} twist={twist}/>{front}{i<14&&<Grain opacity={i===0||i===2?.28:.13}/>}</g>}
