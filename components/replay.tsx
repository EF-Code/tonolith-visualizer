import { useEffect, useState } from "react";
import { addresses, carry, describe, diagram, duplicate, evidence, explorer, number, original, rows, ton } from "../lib/carry";
import { Circuit } from "./circuit";
import "../app/replay.css";

const last = rows.length - 1;
const paths = {
  play: "M6 3v18l14-9Z", pause: "M5 4h5v16H5zm9 0h5v16h-5z",
  previous: "M4 4h2v16H4zm15 0L7 12l12 8z", next: "M18 4h2v16h-2zM5 4l12 8-12 8z",
  github: "M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55v-2.14c-3.2.7-3.88-1.36-3.88-1.36-.52-1.34-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.78 1.06.78 2.14v3.15c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .7Z",
};

function Icon({name}: {name: keyof typeof paths}) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d={paths[name]}/></svg>;
}

function External() {
  return <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
    <path d="M3 13L13 3M4 3H13V12"/>
  </svg>;
}

function Header() {
  return <header><nav aria-label="Visualizer versions">
    <a href="/" className="wordmark"><i/>TONOLITH</a>
    <a href="/" aria-current="page">V2 Replay</a>
    <a href="/v1">V1 Emulator</a>
    <span className="network">TON Testnet</span>
    <a aria-label="Visualizer on GitHub" className="git" href="https://github.com/EF-Code/tonolith-visualizer" target="_blank" rel="noreferrer"><Icon name="github"/></a>
  </nav></header>;
}

function ReceiptDetails({index}: {index: number}) {
  const row = rows[index];
  const current = rows.slice(0, index + 1);
  return <details>
    <summary>Receipt details</summary>
    <dl>
      <dt>Contract</dt><dd><a href={explorer + addresses[row.core]} target="_blank" rel="noreferrer">{row.core ? "High" : "Low"} core <External/></a></dd>
      <dt>Masterchain block</dt><dd>{row.block}</dd>
      <dt>Logical time</dt><dd>{row.lt}</dd>
      <dt>Transaction</dt><dd>{row.hash}</dd>
      <dt>Program counter</dt><dd>{row.pc}{row.halted && " · HALT"}</dd>
      <dt>Accumulator</dt><dd>{row.acc.toString(2).padStart(4, "0")}</dd>
      <dt>Core state hash</dt><dd>{row.state}</dd>
      {index === duplicate && <><dt>Original state hash</dt><dd>{rows[original].state}</dd></>}
      <dt>Fees so far</dt><dd>{ton(current.reduce((s,r) => s+r.fee,0))} TON</dd>
      <dt>Gas so far</dt><dd>{number(current.reduce((s,r) => s+r.gas,0))}</dd>
    </dl>
    <p>Chip readouts show the four low bits and the received carry. The links show the latest message and acknowledgement.
      This replay uses archived TON Center and TonAPI data. Fees exclude the sending wallet.</p>
  </details>;
}

export function Replay() {
  const [index, setIndex] = useState(carry);
  const [overview, setOverview] = useState(true);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const row = rows[index];
  const [title, note] = describe(row);
  const seek = (target: number) => {
    setRunning(false);
    setOverview(false);
    setIndex(target);
  };
  function play() {
    if (index === last || overview) setIndex(0);
    setOverview(false);
    setRunning(!running);
  }
  useEffect(() => {
    if (!running) return;
    if (index === last) { setRunning(false); return; }
    const timer = window.setTimeout(() => setIndex(index + 1), 1500 / speed);
    return () => window.clearTimeout(timer);
  }, [running, index, speed]);

  const action = running ? "Pause" : overview || index === last ? "Play from start" : "Play";
  return <>
    <Header/>
    <main>
      <div className="intro">
        <div><h1>Two-core carry</h1><p>Replay 15 + 1 across two smart contracts on TON testnet.</p></div>
        <a className="outline" href={evidence} target="_blank" rel="noreferrer">Evidence <External/></a>
      </div>
      <Circuit {...diagram(index)} index={index}/>
      <section className="controls" aria-label="Transaction playback">
        <button className="play" onClick={play} aria-label={action} title={action}><Icon name={running?"pause":"play"}/></button>
        <button disabled={!index} onClick={()=>seek(index-1)} aria-label="Previous transaction"><Icon name="previous"/></button>
        <button disabled={index === last} onClick={()=>seek(index+1)} aria-label="Next transaction"><Icon name="next"/></button>
        <div className="scrub">
          {rows.map((r,i)=><button key={r.hash} onClick={()=>seek(i)} title={`${i+1} · ${describe(r)[0]}`}
            aria-label={`Transaction ${i+1}, ${describe(r)[0]}`} aria-current={i === index ? "step" : undefined}
            className={i <= index ? "played" : ""}/>)}
        </div>
        <output>{index+1} / {rows.length}</output>
        <select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
          {[.5,1,2,4].map(rate=><option key={rate} value={rate}>{rate}×</option>)}
        </select>
      </section>
      <section className="receipt" aria-label="Selected transaction">
        <span className="cpu-icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="6" y="6" width="18" height="18" rx="2"/><path d="M10 10h10v10H10z"/>
          {[10,15,20].map(n=><path key={n} d={`M${n} 2v4m0 18v4M2 ${n}h4m18 0h4`}/>)}
        </svg></span>
        <div className="caption" aria-live={running ? "off" : "polite"}><h2>{title}</h2><p>{note}</p></div>
        <div className="cost"><span>Fee <b>{ton(row.fee)} TON</b></span><span>Gas <b>{number(row.gas)}</b></span></div>
        <a href={explorer+"transaction/"+row.hash} target="_blank" rel="noreferrer">View on Explorer <External/></a>
      </section>
      <footer>
        <span>Network <b>TON Testnet</b></span><span>Replay <b>V2</b></span>
        <span>Transactions <b>{rows.length}</b></span>
        <span>Total fee <b>{ton(rows.reduce((s,r)=>s+r.fee,0))} TON</b></span>
        <span>Total gas <b>{number(rows.reduce((s,r)=>s+r.gas,0))}</b></span>
      </footer>
      <div className="jumps">
        <span>Jump to</span>
        {[[original,"Original"], [duplicate,"Duplicate"], [carry,"Carry"], [last,"Final state"]].map(([i,label])=>
          <button key={i} onClick={()=>seek(Number(i))} aria-pressed={index === i}>{label}</button>)}
      </div>
      <ReceiptDetails index={index}/>
    </main>
  </>;
}
