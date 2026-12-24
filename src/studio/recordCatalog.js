// Shared artwork for the sleeve, the store window and the listening booth.
const repeat=(count,paint)=>Array.from({length:count},(_,i)=>paint(i+1)).join('');
const titles=['NIGHT WALK','SEA BREEZE','LAST TRAIN'];
const sky=['#372056','#17669b','#942e5e'];
const pictures=[
  `<g>
    <circle cx="174" cy="96" r="63" fill="#ff8294"/>
    <path d="M102 153V83h30v30h19v-9h13v30h14v-8h19V89h31v64" fill="#503366"/>
    <path d="M111 108h16m59 26h22m-90 6h34m-8-18h13m50-15h14" stroke="#ffc785" stroke-width="4" stroke-dasharray="4 3"/>
    <path fill="#211837" d="M18 28l86 49v24l32 21v19l25 11h18l40-25V96l30-18V63l51-36v201H0Z"/>
    <path fill="#ff6288" d="M30 87l75 28v15l-75-14Zm270-12-61 33v12l61-21Z"/>
    <path fill="#ffd18f" d="M28 126l74 10v31l-74 14Zm272-17-57 19v43l57 19Zm-79 31-20 6v13l20 4Zm-110 0 22 6v14l-22 4Z"/>
    <path stroke="#23162e" stroke-width="5" d="M54 124v59m22-55v51m181-58v57m24-65v77"/>
    <path fill="#473360" d="M159 157h23l118 60v20H28v-18Z"/>
    <path fill="#f57699" d="M146 169l-77 60H34Zm34 4 21 55h27Z"/>
    <path fill="#ffe894" d="M129 175l-66 32-9 9Zm69-2 58 47h23Z"/>
    ${repeat(10,n=>`<path d="M36 ${170+n*6}h240" stroke="#26193c" stroke-width="${n%3+1}" stroke-dasharray="17 3 39 15"/>`)}
    <path stroke="#201738" fill="none" stroke-width="3" d="M12-5Q169 110 306 21M42-8Q162 87 296 44M226 48v114M212 59h28"/>
    <rect x="99" y="61" width="23" height="70" fill="#e73969" stroke="#ffcd81" stroke-width="2"/>
    <text x="110" y="93" font-size="18" text-anchor="middle" fill="#fff2c6">夜<tspan x="110" dy="21">街</tspan></text>
  </g>`,
  `<g>
    <circle cx="111" cy="121" r="49" fill="#fff0bd"/>
    <path fill="#ffcea1" d="M54 113h87l-24 4H42Zm78 17h38l55-9h61l-40 8-28 1-14 5h-82Z"/>
    <path fill="#326789" d="M30 117l52 22 17 3 26 11h83l58-26 34-4v48H30"/>
    <path fill="#148699" d="M0 149h300v74H0z"/>
    <path fill="#90e7c4" d="M0 149h300v4H0Zm0 42 144-9-104 15 215-7-88 11-130 4Z"/>
    ${repeat(13,n=>`<path d="M${79+17*Math.sin(n*5)} ${147+n*5}h${n%2?59:39}" stroke="#ffe8a8" stroke-width="3"/>`)}
    <path stroke="#1a3760" stroke-width="2.6" fill="none" d="M172 91q12-3 17 5 2-12 11-14m-1-15q7-3 10 3 2-7 8-9"/>
    <path stroke="#17132e" stroke-width="4" d="M22 178h288M22 197h288M60 177v54m91-54v54m112-54v54"/>
    <g fill="none" stroke="#17132e" stroke-width="4">
      <circle cx="184" cy="208" r="20"/><circle cx="240" cy="208" r="20"/>
      <path d="M184 208h25l19-24h-29Zm56 0-16-37h15m-30 37-13-33m-9 0h16"/>
    </g>
    <path fill="#17132e" d="M0 226h300v13H0Z"/>
  </g>`,
  `<g>
    <circle cx="211" cy="90" r="65" fill="#ffbc5c"/>
    <path fill="#832b56" d="M0 115l47-17 68 31 94-46 91 42v104H0"/>
    <g fill="none" stroke="#251634" stroke-width="3">
      <path d="M48 106V32m-9 17h42M231 123V29m-43 21h63M38 33l266 36M53 61l252-19M113 75l19-14 17 10-15 9"/>
    </g>
    <path fill="#f1bc86" d="M0 114 188 75l44 12v87L0 218Z"/>
    <path fill="#402740" d="M0 160l180-33v40L0 205Z"/>
    <path fill="#ec4555" d="M0 167l184-36v11L0 180Z"/>
    <path fill="#271838" d="M0 119 181 83v39L0 156Z"/>
    <g transform="matrix(1 -.2 0 1 30 118)" fill="#ffdd87">
      ${repeat(6,n=>`<rect x="${n*25-22}" width="20" height="29"/>`)}
      <path stroke="#cd7654" stroke-width="3" d="M0 10h150M39 0v28m75-28v28"/>
    </g>
    <path fill="#19152c" d="M169 90q0-13 13-13h70q15 0 15 13v78h-98ZM0 199l174-34 126-4v71H0Z"/>
    <path stroke="#f64d5b" stroke-width="9" d="M169 141h98"/>
    <path fill="#794264" d="M178 96h36v33h-36Zm44 0h36v33h-36Z"/>
    <path fill="#17122e" d="M178 129l35-14v14Zm44 0 36-18v18Z"/>
    <g fill="#ffebad">
      <circle cx="186" cy="155" r="6"/><circle cx="251" cy="155" r="6"/>
      <text x="218" y="91" font-size="13" text-anchor="middle">下北沢</text>
    </g>
    <path stroke="#e0565a" stroke-width="3" d="M32 224l272-55M88 227l213-46"/>
  </g>`,
];
function cover(record,i){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" font-family="sans-serif" viewBox="0 0 300 300">
  <defs>
    <linearGradient id="bs-sky" x2="0" y2="1">
      <stop stop-color="${sky[i]}"/><stop offset=".85" stop-color="${i===1?'#7ce2da':'#ff8564'}"/>
      <stop offset="1" stop-color="#ffd18b"/>
    </linearGradient>
  </defs>
  <rect width="300" height="300" fill="#17132e"/>
  <rect width="300" height="180" fill="url(#bs-sky)"/>
  <g fill="#ffefbe">
    ${repeat(24,n=>`<circle cx="${n*53%287}" cy="${n*139%117}" r="${n%3?1:1.6}"/>`)}
  </g>
  ${pictures[i]}
  <rect y="232" width="300" height="68" fill="#17132e"/>
  <text x="45" y="270" font-size="31" font-weight="900" letter-spacing="2" fill="#fff4d4">${record.title}</text>
  <text x="47" y="289" font-size="12" letter-spacing="2" fill="#f9dfbd">B-SIDE / ${titles[i]}</text>
  <rect x="7" y="0" width="26" height="300" fill="#ffecc7"/>
  <text x="15" y="-15" transform="rotate(90)" font-size="13" font-weight="900" letter-spacing="2" fill="#1b1632">下北沢・レコード</text>
  <rect x="7" y="161" width="26" height="139" fill="${record.color}"/>
  <text x="20" y="187" font-size="17" text-anchor="middle" font-weight="900" fill="#18152c">0${i+1}</text>
  <path stroke="#312038" stroke-width="14" stroke-dasharray="2 2 3 1 4 3 1 1" d="M20 229v61"/>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
export const records=[
  {title:'街灯还亮着',color:'#f48ba4',notes:[3,3,0,4,5,4,2,3]},
  {title:'海风来信',color:'#70dfda',notes:[1,2,4,0,3,5,4,2]},
  {title:'最后一班车',color:'#ffb54f',notes:[5,0,4,3,2,3,2,1]},
].map((record,i)=>({...record,cover:cover(record,i)}));
