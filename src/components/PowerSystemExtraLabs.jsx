import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { FormulaBlock } from './MathText';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildPath(pts) {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

function Slider({ label, value, min, max, step, display, onChange }) {
  return (
    <label className="cs-slider-ctrl">
      <div className="cs-slider-head">
        <span>{label}</span>
        <strong>{display}</strong>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function WhyBox({ event, open, onToggle }) {
  const cls =
    event.tone === 'danger' ? 'plab-event-danger' : event.tone === 'warn' ? 'plab-event-warn' : 'plab-event-good';
  return (
    <div className={`plab-event-box ${cls}`}>
      <div className="plab-event-head">
        <div className="plab-event-title">
          {event.tone === 'good' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span><strong>Live Event:</strong> {event.headline}</span>
        </div>
        <button type="button" className="plab-why-btn" onClick={onToggle}>
          <HelpCircle size={14} />
          <span>{open ? 'Hide Explanation' : 'Why does this happen?'}</span>
        </button>
      </div>
      {open && (
        <div className="plab-why-body">
          <p><strong>Physics / Cause:</strong> {event.physics}</p>
          {event.formula && (
            <div className="plab-why-math"><FormulaBlock latex={event.formula} /></div>
          )}
          <p><strong>TNPSC Exam Twist:</strong> {event.examTwist}</p>
          <p className="plab-why-ta"><strong>தமிழ் விளக்கம்:</strong> {event.tamil}</p>
        </div>
      )}
    </div>
  );
}

// LAB 8: Insulator String Efficiency
export function InsulatorStringLab({ showWhy, toggleWhy }) {
  const [nDiscs, setNDiscs] = useState(5);
  const [kRatio, setKRatio] = useState(0.15);
  const [gradingRing, setGradingRing] = useState(false);

  const effK = gradingRing ? kRatio * 0.25 : kRatio;
  const { voltages, efficiencyPct, vPhase } = useMemo(() => {
    const vp = 132 / Math.sqrt(3); // ~76.2 kV (132 kV system)
    const rel = [];
    for (let i = 1; i <= nDiscs; i++) {
      // Iterative string relation: I(i+1) = I(i) + V_cum(i)*K
      if (i === 1) rel.push(1);
      else {
        const cumV = rel.reduce((a, b) => a + b, 0);
        rel.push(rel[rel.length - 1] + effK * cumV);
      }
    }
    const totalRel = rel.reduce((a, b) => a + b, 0);
    const vs = rel.map((r) => (r / totalRel) * vp);
    const eta = (vp / (nDiscs * vs[vs.length - 1])) * 100;
    return { voltages: vs, efficiencyPct: eta, vPhase: vp };
  }, [nDiscs, effK]);

  const vBottom = voltages[voltages.length - 1];
  const event =
    efficiencyPct < 75
      ? {
          id: 'ins-low',
          tone: 'danger',
          headline: `Low String Efficiency (${efficiencyPct.toFixed(1)}%) — Bottom Disc Overstressed (${vBottom.toFixed(1)} kV)!`,
          physics: 'Shunt capacitance Cs from each metal link to the grounded tower steals charging current downward, forcing the bottom disc closest to the live conductor to carry maximum current & voltage!',
          formula: '\\eta = \\frac{V_{\\text{phase}}}{n \\cdot V_{\\text{bottom}}}, \\quad K = \\frac{C_s}{C}',
          examTwist: 'Toggle "Grading Ring ON" to inject compensating capacitance from the line end and watch η jump toward 95%+!',
          tamil: 'Shunt capacitance Cs காரணமாக கடத்திக்கு மிக அருகில் உள்ள கீழ் disc அதிகபட்ச மின்னழுத்தத்தைத் தாங்குகிறது. Grading ring இதைச் சமப்படுத்தும்.'
        }
      : {
          id: 'ins-good',
          tone: 'good',
          headline: `Uniform Voltage Sharing! String Efficiency = ${efficiencyPct.toFixed(1)}%`,
          physics: 'Reducing K = Cs/C (longer cross-arms or grading ring) equalizes disc voltages so no single disc flashes over early.',
          formula: '\\text{If } K = 0 \\implies V_1 = V_2 = \\dots = V_n \\implies \\eta = 100\\%',
          examTwist: 'In DC lines, shunt capacitance has NO effect — voltage distribution is uniform across discs.',
          tamil: 'DC line-இல் capacitance விளைவு இல்லாததால் அனைத்து disc-களிலும் மின்னழுத்தம் சமமாக இருக்கும்.'
        };

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Number of Discs (n)" value={nDiscs} min={2} max={8} step={1} display={`${nDiscs} discs`} onChange={setNDiscs} />
        <Slider label="Capacitance Ratio (K = Cs / C)" value={kRatio} min={0.02} max={0.35} step={0.01} display={kRatio.toFixed(2)} onChange={setKRatio} />
        <div className="cs-toggle-group">
          <button type="button" className={`cs-mini-toggle ${gradingRing ? 'active' : ''}`} onClick={() => setGradingRing((v) => !v)}>
            {gradingRing ? 'Grading Ring: ON' : 'Grading Ring: OFF'}
          </button>
        </div>
      </div>
      <div className="plab-bars-wrap">
        {voltages.map((v, idx) => (
          <div key={idx} className="plab-bar-row">
            <span className="plab-bar-name">Disc {idx + 1} {idx === 0 ? '(Tower)' : idx === nDiscs - 1 ? '(Conductor!)' : ''}</span>
            <div className="plab-bar-track">
              <div
                className={`plab-bar-fill ${idx === nDiscs - 1 && efficiencyPct < 75 ? 'bar-danger' : 'bar-primary'}`}
                style={{ width: `${(v / Math.max(vBottom, 1)) * 100}%` }}
              />
            </div>
            <strong className="plab-bar-val">{v.toFixed(1)} kV</strong>
          </div>
        ))}
      </div>
      <div className="cs-visual-metrics">
        <span>132 kV Phase V: <strong>{vPhase.toFixed(1)} kV</strong></span>
        <span>String Efficiency: <strong>{efficiencyPct.toFixed(1)}%</strong></span>
        <span>Max Disc Stress: <strong>{vBottom.toFixed(1)} kV</strong></span>
      </div>
      <WhyBox event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 9: Conductor Sag & Tension (Wind + Ice + Unequal Towers)
export function SagTensionLab({ showWhy, toggleWhy }) {
  const [span, setSpan] = useState(220);
  const [windKgM, setWindKgM] = useState(0.6);
  const [iceKgM, setIceKgM] = useState(0.0);
  const [tension, setTension] = useState(2000);

  const wCond = 0.85;
  const wRes = Math.hypot(wCond + iceKgM, windKgM);
  const sagM = (wRes * span * span) / (8 * tension);
  const towerH = 18;
  const clearance = towerH - sagM;

  const event =
    clearance < 7
      ? {
          id: 'sag-danger',
          tone: 'danger',
          headline: `GROUND CLEARANCE VIOLATED! Sag = ${sagM.toFixed(2)} m (Clearance ${clearance.toFixed(1)} m < 7 m)`,
          physics: 'Sag grows with the SQUARE of span length (S ∝ L²) and resultant loading w. Adding wind/ice pushes the conductor dangerously close to ground!',
          formula: 'S = \\frac{w\\,L^2}{8\\,T}, \\qquad w = \\sqrt{(w_c + w_i)^2 + w_w^2}',
          examTwist: 'Notice: wind force acts HORIZONTALLY while conductor + ice act VERTICALLY — always combine by Pythagoras (√), never add linearly!',
          tamil: 'Sag என்பது span நீளத்தின் வர்க்கத்திற்கு (L²) நேர்விகிதத்தில் இருக்கும்; காற்று & பனி எடையை √ மூலம் இணைக்க வேண்டும்.'
        }
      : {
          id: 'sag-ok',
          tone: 'good',
          headline: `Safe Ground Clearance (${clearance.toFixed(1)} m) with Sag = ${sagM.toFixed(2)} m`,
          physics: 'Balanced working tension keeps mechanical stress safe while maintaining statutory ground clearance (~6.1–7.0 m for HV lines).',
          formula: '\\text{Max Tension } T = \\frac{\\text{Ultimate Strength}}{\\text{Safety Factor}}',
          examTwist: 'High temperature increases conductor length and sag while reducing tension; cold winter raises tension!',
          tamil: 'கோடையில் வெப்பம் அதிகரிப்பதால் sag உயரும்; குளிர்காலத்தில் tension அதிகரிக்கும்.'
        };

  const W = 520, H = 175, padL = 48, padR = 48, towerY = 30, groundY = 152;
  const pxPerM = (groundY - towerY) / towerH;
  const sagPx = Math.min(groundY - towerY - 4, sagM * pxPerM);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1; // -1 to 1
    pts.push([padL + (i / 40) * (W - padL - padR), towerY + sagPx * (1 - u * u)]);
  }

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Span Length L (m)" value={span} min={100} max={360} step={10} display={`${span} m`} onChange={setSpan} />
        <Slider label="Wind Load w_w (kg/m)" value={windKgM} min={0} max={2.0} step={0.1} display={`${windKgM.toFixed(1)} kg/m`} onChange={setWindKgM} />
        <Slider label="Ice Load w_i (kg/m)" value={iceKgM} min={0} max={1.5} step={0.1} display={`${iceKgM.toFixed(1)} kg/m`} onChange={setIceKgM} />
        <Slider label="Working Tension T (kg)" value={tension} min={1000} max={3500} step={100} display={`${tension} kg`} onChange={setTension} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart">
        <line x1={20} y1={groundY} x2={W - 20} y2={groundY} className="cs-axis" />
        <line x1={padL} y1={towerY} x2={padL} y2={groundY} stroke="var(--text)" strokeWidth="4" />
        <line x1={W - padR} y1={towerY} x2={W - padR} y2={groundY} stroke="var(--text)" strokeWidth="4" />
        <path d={buildPath(pts)} className={clearance < 7 ? 'cs-curve-accent' : 'cs-curve-primary'} />
        <line x1={W / 2} y1={towerY} x2={W / 2} y2={towerY + sagPx} className="cs-guide-dashed" />
        <text x={W / 2 + 6} y={towerY + sagPx / 2 + 4} className="cs-svg-label">S = {sagM.toFixed(2)} m</text>
        <text x={W / 2} y={groundY + 16} textAnchor="middle" className="cs-svg-muted">Ground Level (Tower Height = {towerH} m)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Resultant Weight w: <strong>{wRes.toFixed(2)} kg/m</strong></span>
        <span>Max Sag: <strong>{sagM.toFixed(2)} m</strong></span>
        <span>Min Clearance: <strong>{clearance.toFixed(1)} m</strong></span>
      </div>
      <WhyBox event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 10: Travelling Wave Reflection & Transmission
export function TravellingWaveLab({ showWhy, toggleWhy }) {
  const [mode, setMode] = useState('open'); // open | short | oh2cable | cable2oh
  const [surgeKv, setSurgeKv] = useState(100);

  const cfg = {
    open: { label: 'Open End (Zt = ∞)', z1: 400, z2: Infinity, rho: 1, tau: 2 },
    short: { label: 'Short End (Zt = 0)', z1: 400, z2: 0, rho: -1, tau: 0 },
    oh2cable: { label: 'OH Line (400Ω) → Cable (40Ω)', z1: 400, z2: 40, rho: (40 - 400) / 440, tau: 80 / 440 },
    cable2oh: { label: 'Cable (40Ω) → OH Line (400Ω)', z1: 40, z2: 400, rho: (400 - 40) / 440, tau: 800 / 440 }
  }[mode];

  const vRef = surgeKv * cfg.rho;
  const vTrans = surgeKv * cfg.tau;
  const maxAbs = Math.max(surgeKv, Math.abs(vTrans), Math.abs(vRef), 1);

  const event =
    cfg.tau >= 1.8
      ? {
          id: 'tw-double',
          tone: 'danger',
          headline: `VOLTAGE SURGE DOUBLES (${vTrans.toFixed(1)} kV)! Insulation Flashover Risk!`,
          physics: `Because Zt (${Number.isFinite(cfg.z2) ? `${cfg.z2} Ω` : '∞'}) >> Zc (${cfg.z1} Ω), the wave reflects in-phase (ρV = ${cfg.rho.toFixed(2)}) and adds directly on top of the incident wave!`,
          formula: '\\rho_V = \\frac{Z_t - Z_c}{Z_t + Z_c}, \\qquad \\tau_V = \\frac{2Z_t}{Z_t + Z_c}',
          examTwist: 'Always protect transformer terminals & Cable→OH junctions with lightning/surge arresters because Zt >> Zc multiplies the surge!',
          tamil: 'Open end அல்லது Cable→OH சந்திப்பில் Zt > Zc என்பதால் surge மின்னழுத்தம் கிட்டத்தட்ட 2 மடங்காக உயரும்.'
        }
      : cfg.tau === 0
      ? {
          id: 'tw-short',
          tone: 'warn',
          headline: 'Short-Circuit End: Voltage Drops to 0 kV (Current DOUBLES!)',
          physics: 'At a dead short (Zt = 0), boundary voltage must remain zero, so an equal & opposite wave reflects (ρV = −1), while current reflects positively (+1) doubling fault current!',
          formula: 'V_t = 0, \\qquad I_t = 2 I_{\\text{incident}}',
          examTwist: 'Exact opposite of Open End: Open = 2V & 0I; Short = 0V & 2I!',
          tamil: 'Short end-இல் மின்னழுத்தம் 0 ஆகும்; ஆனால் மின்னோட்டம் 2 மடங்கு ஆகும்.'
        }
      : {
          id: 'tw-cable',
          tone: 'good',
          headline: `Natural Surge Attenuation! Transmitted = ${vTrans.toFixed(1)} kV (only ${(cfg.tau * 100).toFixed(0)}%)`,
          physics: 'Low-impedance underground cable (Zc ≈ 40 Ω) absorbs the high-impedance OH surge (400 Ω), cutting voltage cleanly by over 80%!',
          formula: '\\tau_V = \\frac{2 \\times 40}{400 + 40} = 0.182',
          examTwist: 'Classic TNEB reason why short underground cable sections protect substation transformers from direct OH lightning surges.',
          tamil: 'OH line-லிருந்து Cable-க்கு செல்லும்போது Zc குறைவாக உள்ளதால் மின்னழுத்த surge 18% ஆகக் குறையும்!'
        };

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Incident Surge Voltage (kV)" value={surgeKv} min={50} max={400} step={10} display={`${surgeKv} kV`} onChange={setSurgeKv} />
      </div>
      <div className="plab-selector-row">
        {['open', 'short', 'oh2cable', 'cable2oh'].map((m) => (
          <button key={m} type="button" className={`plab-tab-btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
            {m === 'open' ? 'Open End' : m === 'short' ? 'Short End' : m === 'oh2cable' ? 'OH → Cable' : 'Cable → OH'}
          </button>
        ))}
      </div>
      <div className="plab-bars-wrap">
        <div className="plab-bar-row">
          <span className="plab-bar-name">Incident Wave</span>
          <div className="plab-bar-track"><div className="plab-bar-fill bar-primary" style={{ width: `${(surgeKv / maxAbs) * 100}%` }} /></div>
          <strong className="plab-bar-val">+{surgeKv} kV</strong>
        </div>
        <div className="plab-bar-row">
          <span className="plab-bar-name">Reflected (ρ = {cfg.rho.toFixed(2)})</span>
          <div className="plab-bar-track"><div className={`plab-bar-fill ${vRef < 0 ? 'bar-indigo' : 'bar-amber'}`} style={{ width: `${(Math.abs(vRef) / maxAbs) * 100}%` }} /></div>
          <strong className="plab-bar-val">{vRef >= 0 ? '+' : ''}{vRef.toFixed(1)} kV</strong>
        </div>
        <div className="plab-bar-row">
          <span className="plab-bar-name">Transmitted (τ = {cfg.tau.toFixed(2)})</span>
          <div className="plab-bar-track"><div className={`plab-bar-fill ${cfg.tau >= 1.8 ? 'bar-danger' : 'bar-success'}`} style={{ width: `${(Math.abs(vTrans) / maxAbs) * 100}%` }} /></div>
          <strong className="plab-bar-val">{vTrans.toFixed(1)} kV</strong>
        </div>
      </div>
      <WhyBox event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 11: Circuit Breaker Restriking Voltage (RRRV) & Resistance Switching
export function RrrvLab({ showWhy, toggleWhy }) {
  const [lMh, setLMh] = useState(5);
  const [cNf, setCNf] = useState(100);
  const [useResistor, setUseResistor] = useState(false);

  const L = lMh * 1e-3;
  const C = cNf * 1e-9;
  const fnHz = 1 / (2 * Math.PI * Math.sqrt(L * C));
  const rCrit = 0.5 * Math.sqrt(L / C);
  const wn = 2 * Math.PI * fnHz;
  const zeta = useResistor ? 1.0 : 0.08;

  const { pts, vPeakPu } = useMemo(() => {
    const arr = [];
    const tMax = 4.5 / Math.max(fnHz, 1);
    let pk = 0;
    for (let i = 0; i <= 120; i++) {
      const t = (tMax * i) / 120;
      let v = 1;
      if (zeta < 0.99) {
        const wd = wn * Math.sqrt(1 - zeta * zeta);
        v = 1 - Math.exp(-zeta * wn * t) * Math.cos(wd * t);
      } else {
        v = 1 - Math.exp(-wn * t) * (1 + wn * t);
      }
      if (v > pk) pk = v;
      arr.push([42 + (i / 120) * 462, 14 + (1 - clamp(v / 2.2, 0, 1)) * 135]);
    }
    return { pts: arr, vPeakPu: pk };
  }, [fnHz, wn, zeta]);

  const event = useResistor
    ? {
        id: 'rrrv-damped',
        tone: 'good',
        headline: `Critically Damped! Shunt Resistor Rc = ${rCrit.toFixed(0)} Ω Kills the 2Vm Peak`,
        physics: 'Connecting a parallel resistor across breaker contacts dissipates LC oscillation energy, preventing restriking voltage from overshooting 1.0 Vm and halting arc re-ignition.',
        formula: 'R_c = \\frac{1}{2}\\sqrt{\\frac{L}{C}}',
        examTwist: 'Exact TNPSC formula check: critical damping resistor is 0.5√(L/C), NOT √(L/C)!',
        tamil: 'Shunt resistor Rc = ½√(L/C) இணைத்தால் 2Vm restriking spike தடுக்கப்பட்டு வில் (arc) மீண்டும் எரியாது.'
      }
    : {
        id: 'rrrv-peak',
        tone: 'danger',
        headline: `High Restriking Peak (${vPeakPu.toFixed(2)}× Vm) at fn = ${(fnHz / 1000).toFixed(1)} kHz!`,
        physics: 'At current zero, stray capacitance C and system inductance L ring violently, doubling the voltage across newly opened contacts to nearly 2·Vm and risking arc re-strike!',
        formula: 'f_n = \\frac{1}{2\\pi\\sqrt{LC}}, \\qquad V_{\\text{peak}} \\approx 2 V_m',
        examTwist: 'Toggle "Resistance Switching ON" to apply critical damping and see the spike vanish immediately.',
        tamil: 'மின்னோட்டம் பூஜ்ஜியமாகும்போது L மற்றும் C அதிர்வால் மின்னழுத்தம் 2Vm ஆக உயர்ந்து arc மறுபடியும் பற்றக்கூடும்.'
      };

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="System Inductance L (mH)" value={lMh} min={1} max={20} step={1} display={`${lMh} mH`} onChange={setLMh} />
        <Slider label="Stray Capacitance C (nF)" value={cNf} min={20} max={400} step={20} display={`${cNf} nF`} onChange={setCNf} />
        <div className="cs-toggle-group">
          <button type="button" className={`cs-mini-toggle ${useResistor ? 'active' : ''}`} onClick={() => setUseResistor((v) => !v)}>
            {useResistor ? 'Shunt Rc: ON' : 'Shunt Rc: OFF'}
          </button>
        </div>
      </div>
      <svg viewBox="0 0 520 175" className="cs-svg-chart">
        <line x1="42" y1="14" x2="42" y2="149" className="cs-axis" />
        <line x1="42" y1="149" x2="504" y2="149" className="cs-axis" />
        <line x1="42" y1={14 + (1 - 1 / 2.2) * 135} x2="504" y2={14 + (1 - 1 / 2.2) * 135} className="cs-guide-dashed" />
        <path d={buildPath(pts)} className={useResistor ? 'cs-curve-primary' : 'cs-curve-accent'} />
        <text x="48" y={14 + (1 - 1 / 2.2) * 135 - 5} className="cs-svg-muted">1.0 Vm (Normal Peak)</text>
        <text x="273" y="168" textAnchor="middle" className="cs-svg-muted">Post Current-Zero Transient Time</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Natural Freq fn: <strong>{(fnHz / 1000).toFixed(2)} kHz</strong></span>
        <span>Critical Resistor Rc: <strong>{rCrit.toFixed(0)} Ω</strong></span>
        <span>Peak Restriking: <strong>{vPeakPu.toFixed(2)} Vm</strong></span>
      </div>
      <WhyBox event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}
