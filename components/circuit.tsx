import { memo } from "react";

const pins = Array.from({length: 16}, (_, i) => (i - 7.5) * 13);
const edges = [0, 90, 180, 270];

// Draw the four sides from a single pin bank. The high core mirrors the PCB routing.
const Core = memo(function Core({high, bits}: {high: boolean; bits: string}) {
  const metal = high ? "amber" : "blue";
  const color = high ? "#ffb445" : "#47c8ff";
  return <g transform={`translate(${high ? 944 : 256} 220)`} color={color}>
    <g transform={high ? "scale(-1 1)" : undefined} fill="none" stroke="currentColor">
      {pins.map((y, i) => {
        const bend = 143 + (i * 17) % 50;
        const end = i % 4 === 0 ? 230 : 284;
        const y2 = y * (1.5 + (i % 3) * 0.08);
        return <g key={i} opacity={i % 3 === 0 ? .88 : .48}>
          <path d={`M-115 ${y} H-${bend} l-${Math.abs(y2-y)} ${y2-y} H-${end}`} />
          {end === 230 && <circle cx={-end} cy={y2} r="3" strokeWidth="2" />}
        </g>;
      })}
      {[1,-1].map(sign => <g key={sign} transform={`scale(1 ${sign})`}>
        {pins.map((x,i) => {
          const turn = 144 + i % 4 * 11;
          const step = x < 0 ? -1 : 1;
          return <g key={x} opacity={i%3===0 ? .8 : .48}>
            <path d={`M${x} 115 V${turn} l${step*26} 26 ${i%4===0 ? "h"+(step*128) : "v76"}`}/>
            {i%4===0 && <circle cx={x+step*154} cy={turn+26} r="2.4"/>}
          </g>;
        })}
        {[0,1,2,3,4,5].map(i=><circle key={i} r="2" fill="#ffd266" stroke="none" cx={105+i%3*10} cy={183+Math.floor(i/3)*10}/>)}
        {pins.slice(0,5).map(x=><rect key={x} x={x-125} y="76" width="5" height="11" fill="#24364b" stroke="#8496ab"/>)}
      </g>)}
    </g>
    <rect x="-118" y="-118" width="236" height="236" rx="15" fill="currentColor" opacity=".26" filter="url(#blur)"/>
    <path d="M-106 -116H106L116 -106V106L106 116H-106L-116 106V-106Z" stroke="currentColor" strokeWidth="2.8" fill={`url(#${metal})`}/>
    {edges.map(deg=><g key={deg} transform={`rotate(${deg})`}>
      {pins.map((x,i)=><g key={i}>
        <rect x={x-3} y="-141" width="6" height="24" fill="url(#gold)"/>
        <rect x={x-3} y="-127" width="6" height="9" fill="currentColor"/>
        <path d={`M${x} -117v-12`} stroke="white" opacity=".7"/>
        {i>=3 && i<=12 && <path d={`M${x} -110v12m-5 0v-12`} stroke="currentColor" opacity=".66"/>}
      </g>)}
      <path d="M-108 -90l18 -18" strokeWidth="8" stroke="currentColor"/>
      <path d="M-109 -43V-86L-86 -109H-47L-35 -96H35L47 -109H86L109 -86V-47" stroke="currentColor" fill="none"/>
      {Array.from({length:9},(_,i)=><g key={i}>
        <rect x={-42+10*i} y="-90" width="5" height="6" fill="currentColor"/>
        <path d={`M${-40+10*i} -84v6`} stroke="currentColor" opacity=".7"/>
        <rect x={-96+5*(i%3)} y={-76+5*Math.floor(i/3)} width="2.6" height="2.6" fill="currentColor"/>
        <path d={`M${-79+i*2} -${89+i*2}h6`} stroke="currentColor" opacity=".8"/>
      </g>)}
      <path d="M53 -84h10l21 21v10M58 -89H68L89 -68V-58" fill="none" stroke="currentColor"/>
    </g>)}
    {[1,.955,.925].map((scale,i)=><path key={scale} transform={`scale(${scale})`} d="M-58 -75H58L75 -58V58L58 75H-58L-75 58V-58Z" fill={i===0 ? "#050c1b" : "none"} stroke="currentColor" strokeWidth={i===1? .7:1.4}/>)}
    <text className="chip-title" y="-24" fontSize="16" letterSpacing="1.2">{high ? "HIGH" : "LOW"} CORE</text>
    <path d="M-16 -9H16" stroke="white"/>
    <text className="chip-value" y="34" fontSize="34" letterSpacing="3">{bits}</text>
  </g>;
});

export function Circuit({low, high, label, sending, returning, moving, index}: {
  low: string; high: string; label: string; sending: boolean; returning: boolean; moving: boolean; index: number;
}) {
  return <div className="circuit">
    <svg viewBox="0 0 1200 440" role="img" aria-label={`Low core result ${low}, high core carry ${high}. ${label}`} textAnchor="middle" fill="#f5faff">
      <defs>
        <filter id="blur" filterUnits="userSpaceOnUse" x="-180" y="-180" width="1040" height="360"><feGaussianBlur stdDeviation="9"/></filter>
        <linearGradient id="gold" x2="0" y2="1">{["#ffdd86","#9a6a32","#ffe699","#715039"].map((color,i)=><stop key={i} offset={i/3} stopColor={color}/>)}</linearGradient>
        {["blue","amber"].map((name,i)=><radialGradient key={name} id={name}>
          <stop offset=".5" stopColor="#030b18"/><stop offset="1" stopColor={i?"#47260e":"#043852"}/>
        </radialGradient>)}
      </defs>
      <Core high={false} bits={low}/><Core high bits={high}/>
      {[false,true].map(ack=>{
        const active = ack ? returning : sending;
        const stroke = ack ? "#ffb64b" : "#32bcff";
        return <g key={String(ack)} opacity={active ? 1 : .33}>
          <g transform={ack ? "translate(1200 255) scale(-1 1)" : "translate(0 190)"}>
            <path d="M398 0H794" stroke={stroke} strokeWidth="6" filter="url(#blur)"/>
            <path d="M398 0H794" stroke={stroke} strokeWidth="2"/>
            <path d="M801 0l-16 -10 5 10 -5 10Z" fill={active ? "#fff" : stroke}/>
            {active && moving && <g className="packet" key={index}>
              <circle r="7" fill={stroke} filter="url(#blur)"/><circle r="3.2"/>
              {pins.map((x,i)=><circle key={x} r={i%3===0?1.5:.9} cx={x*.65} cy={Math.sin(x)*8} />)}
            </g>}
          </g>
          <g className={ack ? "ack-label" : "send-label"}><rect x="531" y={ack?272:145} width="138" height="28" rx="5" stroke={stroke} fill="#030b18"/>
          <text x="600" fontSize="16" letterSpacing="1.4" y={ack?292:165}>{ack?"ACK":label}</text></g>
        </g>;
      })}
    </svg>
  </div>;
}
