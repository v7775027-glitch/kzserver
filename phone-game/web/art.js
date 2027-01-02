'use strict';
// Вся техника рисуется кодом: никаких чужих картинок.
let gid=0;
const mix=(h,k)=>{const n=parseInt(h.slice(1),16),f=x=>Math.max(0,Math.min(255,Math.round(k>0?x+(255-x)*k:x*(1+k))));return'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'};
function pic(m,col,def=[]){
  const c=CLR[col][1],g='g'+(++gid),hi=mix(c,.35),lo=mix(c,-.3),ed=mix(c,-.45),s=m.s;
  const lens=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#17181c"/><circle cx="${x}" cy="${y}" r="${r*.62}" fill="#2b3448"/><circle cx="${x-r*.25}" cy="${y-r*.28}" r="${r*.22}" fill="#b9cdf0"/>`;
  const R=(x,y,w,h,r,f=`url(#${g})`,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
  const body=(x=30,y=8,w=62,h=132,r=12)=>R(x,y,w,h,r,ed)+R(x+2,y+1.5,w-4,h-4,r-1.5);
  const scr=(x,y,w,h,r)=>R(x,y,w,h,r,'#15171d')+`<path d="M${x+w*.55} ${y}H${x+w*.9}L${x+w*.35} ${y+h}H${x}V${y+h*.95}Z" fill="#fff" opacity=".1"/>`;
  let o='';
  if(s==='i1')o=body()+lens(44,24,6)+`<circle cx="56" cy="24" r="2" fill="#fff3c4"/>`;
  else if(s==='i2')o=body()+R(35,13,27,27,8,lo)+lens(43,21,5.6)+lens(54,32,5.6);
  else if(s==='i3')o=body()+R(35,13,31,31,9,lo)+lens(43.5,21.5,6)+lens(43.5,35.5,6)+lens(57,28.5,6);
  else if(s==='ib')o=body()+R(33,12,56,30,9,lo)+lens(43,20,5.8)+lens(43,34,5.8)+lens(57,27,5.8)+`<circle cx="81" cy="20" r="2.4" fill="#fff3c4"/>`;
  else if(s==='s')o=body(30,8,62,132,9)+lens(42,23,5.6)+lens(42,39,5.6)+lens(42,55,5.6)+`<circle cx="54" cy="24" r="2" fill="#fff3c4"/>`;
  else if(s==='x')o=body()+`<circle cx="61" cy="36" r="21" fill="${ed}"/><circle cx="61" cy="36" r="18.5" fill="#202228"/>`+lens(53,29,5.5)+lens(69,29,5.5)+lens(53,44,5.5)+lens(69,44,5.5);
  else if(s==='bar')o=body()+R(30,26,62,18,2,lo)+R(37,29,34,12,6,'#17181c')+lens(44,35,4.6)+lens(60,35,4.6);
  else if(s==='n')o=body()+lens(53,26,6)+lens(69,26,6)+`<path d="M44 42a18 18 0 0 0 34 0M44 66h16M66 78v26M44 92a12 12 0 0 1 12-12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;
  else if(s==='btn')o=body(37,14,48,120,16)+R(43,26,36,34,4,'#26301f')+R(45,28,32,30,3,'#a9c48a')+`<path d="M50 36h14M50 42h20M50 48h9" stroke="#33422a" stroke-width="2"/>`+R(53,65,16,8,4,hi)+[0,1,2,3].map(r=>[0,1,2].map(k=>R(43+k*13,78+r*12,10,8,3,hi)).join('')).join('');
  else if(s==='flip')o=body(33,8,56,64,10)+body(33,74,56,64,10)+R(37,12,48,40,6,'#15171d')+lens(46,62,4.2)+lens(58,62,4.2)+R(33,70,56,6,2,ed);
  else if(s==='fold')o=R(12,14,98,122,8,ed)+scr(15,17,92,116,6)+`<path d="M61 17v116" stroke="#3a3f4d" stroke-width="2"/>`+`<circle cx="30" cy="40" r="9" fill="${c}"/><path d="M15 133L45 85l22 26 15-18 25 40z" fill="${c}" opacity=".8"/>`;
  else if(s==='tab')o=R(14,10,94,128,9,ed)+R(16,12,90,124,8)+scr(21,17,80,114,4)+`<circle cx="80" cy="42" r="11" fill="${hi}" opacity=".9"/><path d="M21 131v-26l24-26 22 24 12-12 22 24v16z" fill="${c}" opacity=".85"/>`;
  else if(s==='watch')o=`<path d="M44 48L48 8h26l4 40zM44 100l4 40h26l4-40z" fill="${lo}"/>`+R(33,42,56,64,17,ed)+R(35,43,52,60,16)+R(40,49,42,49,12,'#15171d')+`<path d="M61 73V59M61 73l10 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`+R(89,62,4,14,2,lo);
  else if(s==='bud')o=`<path d="M38 20c-13 0-15 20-4 25l2 30h9l1-36c4-8 2-19-8-19zM84 20c13 0 15 20 4 25l-2 30h-9l-1-36c-4-8-2-19 8-19z" fill="url(#${g})" stroke="${ed}" stroke-width="1.5"/>`+R(27,84,68,52,20,ed)+R(28.5,84,65,49,19)+`<path d="M28 102h66" stroke="${ed}" stroke-width="1.6"/><circle cx="61" cy="113" r="2.4" fill="#46b26b"/>`;
  else if(s==='lap')o=R(14,34,94,66,5,ed)+scr(18,38,86,58,2)+`<path d="M18 96V82l26-22 20 18 14-10 26 20v8z" fill="${c}" opacity=".85"/><circle cx="84" cy="54" r="7" fill="${hi}"/><path d="M4 102h114l-7 11H11z" fill="url(#${g})"/><path d="M4 102h114v3H4z" fill="${ed}"/>`;
  else if(s==='con')o=`<path d="M26 138V20q0-8 9-7l11 2v125zM74 140V15l11-2q9-1 9 7v118z" fill="url(#${g})" stroke="${ed}"/>`+R(44,18,32,122,3,'#1d1f26')+`<path d="M48 24v108" stroke="#4f8fe0" stroke-width="2"/>`+R(56,60,13,2.5,1,'#555b69');
  else if(s==='sw')o=R(4,44,114,62,14,ed)+R(5.5,45,111,58,13)+scr(28,50,66,48,3)+`<circle cx="17" cy="62" r="6" fill="${ed}"/><circle cx="105" cy="84" r="6" fill="${ed}"/><path d="M17 78v12M11 84h12" stroke="${ed}" stroke-width="4"/><circle cx="105" cy="58" r="2.6" fill="${ed}"/><circle cx="105" cy="68" r="2.6" fill="${ed}"/><path d="M28 98V84l20-14 16 12 10-8 20 14v10z" fill="${c}" opacity=".8"/>`;
  if(m.b==='Люкс')o+=[[38,120],[84,118],[61,132],[86,60]].map(([x,y])=>`<path d="M${x} ${y-5}l4 5-4 5-4-5z" fill="#fff" stroke="#c83264"/>`).join('');
  if(def.includes('scr')||def.includes('back'))o+=`<path d="M84 52L66 78l-20-8M66 78l8 30M66 78l-24 24M74 108l12 12M56 74l-6-22" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M85 53L67 79l8 30" fill="none" stroke="#111" stroke-width=".7"/>`;
  if(def.includes('wet'))o+=`<path d="M40 112q7-12 7-12t7 12a7 7 0 0 1-14 0z" fill="#58a9e8"/>`;
  return`<svg viewBox="0 0 122 150" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs><ellipse cx="63" cy="142" rx="40" ry="5" fill="#000" opacity=".16"/>${o}</svg>`}
const IC={feed:'M4 10l2-6h12l2 6M5 10v10h14V10M4 10h16M10 20v-6h4v6',chat:'M4 5h16v11H10l-5 4v-4H4z',stock:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',apps:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',me:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',back:'M15 5l-7 7 7 7',up:'M12 20V5M6 11l6-6 6 6',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',bank:'M4 9l8-5 8 5zM6 10v8M12 10v8M18 10v8M4 20h16',shop:'M4 10l2-6h12l2 6v10H4zM4 10h16',hammer:'M13 5l6 6M15 3l6 6-3 3-6-6zM12 9l-9 9 3 3 9-9',dice:'M5 5h14v14H5zM9 9h.1M15 15h.1M12 12h.1M15 9h.1M9 15h.1',mask:'M3 8c6-2 12-2 18 0 0 7-3 10-6 10-2 0-2-2-3-2s-1 2-3 2c-3 0-6-3-6-10zM7 11l3 1M17 11l-3 1',box:'M4 8h16v12H4zM4 8l2-4h12l2 4M12 4v9',list:'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',album:'M5 4h14v16H5zM9 4v16M12 9h4',trend:'M4 17l6-6 4 4 6-8M15 7h5v5',tag:'M4 4h8l8 8-8 8-8-8zM8 8h.1',wrench:'M14 6a5 5 0 0 0-6 6l-5 5 3 3 5-5a5 5 0 0 0 6-6l-3 3-3-3z',coin:'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10 17V8h3a2.500 2.500 0 0 1 0 5H9M9 15h4',sofa:'M5 11V7q0-2 2-2h10q2 0 2 2v4M3 11h3v4h12v-4h3v8H3z',doc:'M6 3h9l4 4v14H6zM9 11h7M9 15h7',cup:'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4q0 5 5 5M16 6h4q0 5-5 5M12 14v4M8 20h8',gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2',case:'M7 3h10v18H7zM10 6h4'};
const ic=(n,z=22)=>`<svg class="ic" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
