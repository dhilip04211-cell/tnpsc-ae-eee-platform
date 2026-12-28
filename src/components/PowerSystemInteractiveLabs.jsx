import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  SlidersHorizontal
} from 'lucide-react';
import { FormulaBlock } from './MathText';
import {
  InsulatorStringLab,
  SagTensionLab,
  TravellingWaveLab,
  RrrvLab
} from './PowerSystemExtraLabs';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildPath(pts) {
  if (!pts.length) return '';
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

/**
 * Reusable live phenomenon alert banner with clickable "Why does this happen?" panel.
 */
function WhyHappensCard({ event, open, onToggle }) {
  if (!event) return null;
  const toneClass =
    event.tone === 'danger'
      ? 'plab-event-danger'
      : event.tone === 'warn'
      ? 'plab-event-warn'
      : 'plab-event-good';
  return (
    <div className={`plab-event-box ${toneClass}`}>
      <div className="plab-event-head">
        <div className="plab-event-title">
          {event.tone === 'good' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span><strong>Live Event:</strong> {event.headline}</span>
        </div>
        <button
          type="button"
          className="plab-why-btn"
          onClick={onToggle}
        >
          <HelpCircle size={14} />
          <span>{open ? 'Hide Explanation' : 'Why does this happen?'}</span>
        </button>
      </div>
      {open && (
        <div className="plab-why-body">
          <p><strong>Physics / Cause:</strong> {event.physics}</p>
          {event.formula && (
            <div className="plab-why-math">
              <FormulaBlock latex={event.formula} />
            </div>
          )}
          <p><strong>TNPSC Exam Twist:</strong> {event.examTwist}</p>
          <p className="plab-why-ta"><strong>தமிழ் விளக்கம்:</strong> {event.tamil}</p>
        </div>
      )}
    </div>
  );
}

// LAB 1: Generation & Load Curve Economics
function GenerationLab({ showWhy, toggleWhy }) {
  const [baseLoad, setBaseLoad] = useState(40);
  const [peakLoad, setPeakLoad] = useState(95);
  const [divFactor, setDivFactor] = useState(1.4);
  const [installed, setInstalled] = useState(120);

  const effPeak = Math.max(baseLoad + 5, peakLoad);
  const avgLoad = baseLoad + 0.38 * (effPeak - baseLoad);
  const loadFactor = avgLoad / effPeak;
  const capFactor = avgLoad / Math.max(installed, 1);
  const sumIndiv = effPeak * divFactor;
  const reserve = installed - effPeak;

  const event =
    reserve < 10
      ? {
          id: 'low-reserve',
          tone: 'danger',
          headline: `Low Spinning Reserve (${reserve.toFixed(0)} MW)! Grid tripping risk!`,
          physics: 'When peak demand approaches installed capacity, any single generator trip causes sudden under-frequency load shedding.',
          formula: '\\text{Reserve Margin} = \\text{Installed Capacity} - P_{\\max}',
          examTwist: 'TNPSC asks: Installed capacity must always exceed group max demand by reserve margin (usually 15–20%).',
          tamil: 'Peak demand நிறுவப்பட்ட திறனுக்கு அருகில் சென்றால், ஒரு unit பழுதடைந்தாலே frequency விழும்.'
        }
      : loadFactor < 0.58
      ? {
          id: 'low-lf',
          tone: 'warn',
          headline: `Low Load Factor (${loadFactor.toFixed(2)}) — Higher Cost per kWh!`,
          physics: 'Fixed capital costs (interest, depreciation) remain constant whether the plant runs at 40% or 90% average output. Fewer generated kWh units inflate cost/unit.',
          formula: 'LF = \\frac{P_{\\text{avg}}}{P_{\\max}} \\le 1, \\quad \\text{Cost/kWh} \\propto \\frac{\\text{Fixed}}{LF} + \\text{Var}',
          examTwist: 'Two-part tariffs (a·kW + b·kWh) encourage consumers to flatten peaks and raise load factor.',
          tamil: 'Load Factor குறைந்தால் நிலையான செலவு (fixed cost) குறைந்த யூனிட்களில் பகிரப்படுவதால் kWh விலை உயரும்.'
        }
      : {
          id: 'good-df',
          tone: 'good',
          headline: `Healthy Load Factor (${loadFactor.toFixed(2)}) & Diversity (${divFactor.toFixed(1)}) — Economical Operation`,
          physics: 'Consumers do not draw peak demand simultaneously (DF > 1), so the station needs far less installed capacity than Σ(individual peaks).',
          formula: 'P_{\\text{group, max}} = \\frac{\\sum P_{i,\\max}}{DF}',
          examTwist: 'Always remember: Load Factor ≤ 1, Diversity Factor ≥ 1. Both higher = LOWER cost per unit!',
          tamil: 'Diversity Factor அதிகமானால் அனைவரும் ஒரே நேரத்தில் அதிக சுமை எடுக்காததால் சிறிய நிலையம் போதும்.'
        };

  // Load Curve SVG (24 hrs)
  const W = 520, H = 175, padL = 40, padB = 26, plotW = W - 56, plotH = H - 40;
  const pts = [];
  for (let h = 0; h <= 24; h++) {
    const bump = Math.exp(-Math.pow((h - 19) / 3.2, 2)) + 0.55 * Math.exp(-Math.pow((h - 10) / 3.5, 2));
    const p = baseLoad + (effPeak - baseLoad) * clamp(bump, 0, 1);
    pts.push([padL + (h / 24) * plotW, 14 + (1 - clamp(p / 160, 0, 1)) * plotH]);
  }
  const areaD = `${buildPath(pts)} L${padL + plotW},${14 + plotH} L${padL},${14 + plotH} Z`;
  const yAvg = 14 + (1 - clamp(avgLoad / 160, 0, 1)) * plotH;
  const yInst = 14 + (1 - clamp(installed / 160, 0, 1)) * plotH;

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Base Load (MW)" value={baseLoad} min={15} max={80} step={5} display={`${baseLoad} MW`} onChange={setBaseLoad} />
        <Slider label="Peak Demand (MW)" value={peakLoad} min={40} max={140} step={5} display={`${effPeak} MW`} onChange={setPeakLoad} />
        <Slider label="Diversity Factor (DF)" value={divFactor} min={1.0} max={2.5} step={0.1} display={divFactor.toFixed(1)} onChange={setDivFactor} />
        <Slider label="Installed Capacity (MW)" value={installed} min={80} max={160} step={5} display={`${installed} MW`} onChange={setInstalled} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart">
        <line x1={padL} y1={14} x2={padL} y2={14 + plotH} className="cs-axis" />
        <line x1={padL} y1={14 + plotH} x2={padL + plotW} y2={14 + plotH} className="cs-axis" />
        <path d={areaD} className="cs-area-primary" />
        <path d={buildPath(pts)} className="cs-curve-primary" />
        <line x1={padL} y1={yAvg} x2={padL + plotW} y2={yAvg} className="cs-curve-secondary" strokeDasharray="5 3" />
        <line x1={padL} y1={yInst} x2={padL + plotW} y2={yInst} className="cs-curve-accent" />
        <text x={padL + 6} y={Math.max(24, yAvg - 4)} className="cs-svg-label">Avg {avgLoad.toFixed(0)} MW</text>
        <text x={W - 118} y={Math.max(24, yInst - 4)} className="cs-svg-muted">Cap {installed} MW</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">24-Hour Daily Load Curve (0 – 24 hrs)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Load Factor: <strong>{loadFactor.toFixed(2)}</strong></span>
        <span>Capacity Factor: <strong>{capFactor.toFixed(2)}</strong></span>
        <span>Σ Indiv. Max: <strong>{sumIndiv.toFixed(0)} MW</strong></span>
        <span>Reserve: <strong>{reserve.toFixed(0)} MW</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 2: Transmission Line Voltage Profile & Ferranti Effect
function FerrantiLab({ showWhy, toggleWhy }) {
  const [lengthKm, setLengthKm] = useState(320);
  const [loadPct, setLoadPct] = useState(15);
  const [shuntComp, setShuntComp] = useState(0);

  const vBase = 400; // kV
  const beta = 0.00105; // rad/km at 50 Hz
  const rawSilRatio = loadPct / 100;
  // Approximate receiving-end voltage multiplier with shunt reactor compensation
  const noLoadVr = 1 / Math.cos(clamp(beta * lengthKm, 0, 1.05));
  const dropFactor = rawSilRatio * 0.14 * (lengthKm / 300);
  const compPull = (shuntComp / 100) * (noLoadVr - 1) * 0.9;
  const vrPu = noLoadVr - compPull - dropFactor;
  const vrKv = vrPu * vBase;
  const vrDiffPct = (vrPu - 1) * 100;

  const event =
    vrPu > 1.03
      ? {
          id: 'ferranti',
          tone: 'warn',
          headline: `Ferranti Effect Triggered! Vr (${vrKv.toFixed(1)} kV) > Vs (400 kV) by +${vrDiffPct.toFixed(1)}%`,
          physics: 'At light load, line shunt capacitance draws leading charging current Ic. Flowing through line series inductance ωL, Ic produces an in-phase voltage RISE from sending to receiving end.',
          formula: 'V_r - V_s \\approx \\frac{\\omega^2 L C l^2}{2}\\,V_s',
          examTwist: 'Increase Shunt Reactor % slider above to absorb excess lagging VARs and pull Vr back to 400 kV!',
          tamil: 'குறைந்த சுமையில் line capacitance எடுக்கும் leading charging current, ωL வழியே பாயும்போது Vr > Vs (Ferranti effect) ஆகிறது.'
        }
      : Math.abs(vrPu - 1) <= 0.03
      ? {
          id: 'flat-sil',
          tone: 'good',
          headline: 'Near Flat Voltage Profile (SIL / Properly Compensated)!',
          physics: 'Reactive power generated by line capacitance (ωCV²) exactly equals reactive power absorbed by line inductance (I²ωL), so voltage stays nearly uniform along the entire line.',
          formula: 'P = \\text{SIL} = \\frac{V_L^2}{Z_c}, \\qquad Z_c = \\sqrt{\\frac{L}{C}}',
          examTwist: 'TNPSC asks: Under SIL, sending & receiving voltages are equal and phase shift is proportional to line length.',
          tamil: 'SIL நிலையில் line உருவாக்கும் மற்றும் உறிஞ்சும் reactive power சமமாக இருப்பதால் மின்னழுத்தம் சீராக இருக்கும்.'
        }
      : {
          id: 'heavy-drop',
          tone: 'danger',
          headline: `Heavy-Load Voltage Drop (${vrDiffPct.toFixed(1)}%) — Needs Series/Shunt Cap!`,
          physics: 'At loads > SIL, inductive reactive drop I²ωL overwhelms capacitive charging ωCV², dragging receiving-end voltage sharply down.',
          formula: '\\Delta V \\approx \\frac{PR + QX}{V_r}',
          examTwist: 'Add shunt capacitors (or reduce shunt reactor %) to restore receiving voltage toward 1.0 pu.',
          tamil: 'அதிக சுமையில் inductive drop அதிகரித்து receiving voltage வேகமாகக் குறையும்.'
        };

  const W = 520, H = 175, padL = 44, padB = 26, plotW = W - 60, plotH = H - 40;
  const pts = [];
  for (let i = 0; i <= 30; i++) {
    const f = i / 30;
    const v = 1 + (vrPu - 1) * Math.pow(f, 1.35);
    pts.push([padL + f * plotW, 14 + (1 - clamp((v - 0.78) / 0.45, 0, 1)) * plotH]);
  }
  const yOne = 14 + (1 - (1.0 - 0.78) / 0.45) * plotH;

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Line Length (km)" value={lengthKm} min={40} max={450} step={10} display={`${lengthKm} km`} onChange={setLengthKm} />
        <Slider label="Load (% of SIL)" value={loadPct} min={0} max={180} step={5} display={`${loadPct}% SIL`} onChange={setLoadPct} />
        <Slider label="Shunt Reactor Compensation" value={shuntComp} min={0} max={100} step={5} display={`${shuntComp}%`} onChange={setShuntComp} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart">
        <line x1={padL} y1={14} x2={padL} y2={14 + plotH} className="cs-axis" />
        <line x1={padL} y1={14 + plotH} x2={padL + plotW} y2={14 + plotH} className="cs-axis" />
        <line x1={padL} y1={yOne} x2={padL + plotW} y2={yOne} className="cs-guide-dashed" />
        <path d={buildPath(pts)} className="cs-curve-primary" />
        <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={5} className={vrPu > 1.03 ? 'cs-dot-accent' : 'cs-dot-primary'} />
        <text x={padL + 6} y={yOne - 5} className="cs-svg-muted">Vs = 1.00 pu (400 kV)</text>
        <text x={W - 108} y={Math.max(24, pts[pts.length - 1][1] - 7)} className="cs-svg-label">Vr = {vrPu.toFixed(3)} pu</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Distance from Sending End (0 → {lengthKm} km)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Receiving Voltage: <strong>{vrKv.toFixed(1)} kV ({vrDiffPct >= 0 ? '+' : ''}{vrDiffPct.toFixed(1)}%)</strong></span>
        <span>Line Class: <strong>{lengthKm < 80 ? 'Short' : lengthKm <= 250 ? 'Medium' : 'Long'} Line</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 3: Corona Loss & Bundled Conductors
function CoronaLab({ showWhy, toggleWhy }) {
  const [vlKv, setVlKv] = useState(220);
  const [radiusCm, setRadiusCm] = useState(1.2);
  const [bundled, setBundled] = useState(false);
  const [stormy, setStormy] = useState(false);

  const vPh = vlKv / Math.sqrt(3);
  const spacingCm = 450;
  const rEff = bundled ? radiusCm * 2.1 : radiusCm;
  const m0 = stormy ? 0.8 : 0.92;
  const delta = stormy ? 0.92 : 1.0;
  const vd = 21.1 * m0 * delta * rEff * Math.log(spacingCm / rEff);
  const excess = Math.max(0, vPh - vd);
  const lossKwKm = (242.2 / delta) * (50 + 25) * Math.sqrt(rEff / spacingCm) * excess * excess * 1e-5 * 3; // 3-ph

  const event =
    vPh > vd
      ? {
          id: 'corona-on',
          tone: stormy ? 'danger' : 'warn',
          headline: `Corona Onset Exceeded! Total 3φ Loss ≈ ${lossKwKm.toFixed(2)} kW/km`,
          physics: 'Peak phase voltage gradient exceeds the dielectric breakdown strength of air (~30 kV/cm peak), ionizing air around conductors into a violet glow + hissing sound + ozone.',
          formula: 'P_c = \\frac{242.2}{\\delta}(f+25)\\sqrt{\\frac{r}{d}}(V_{ph} - V_d)^2 \\times 10^{-5}',
          examTwist: 'Try toggling "Bundled Conductors" ON — increasing effective radius sharply raises Vd and crushes corona loss!',
          tamil: 'காற்றின் மின்காப்புத் திறனை (30 kV/cm peak) விட electric stress உயர்ந்தால் corona ஏற்படும். Bundled conductors இதைத் தடுக்கும்.'
        }
      : {
          id: 'corona-off',
          tone: 'good',
          headline: `Corona-Free Operation! (Vph ${vPh.toFixed(0)} kV < Vd ${vd.toFixed(0)} kV)`,
          physics: 'Surface electric field intensity stays safely below air breakdown strength. Try raising voltage to 400 kV or toggling Stormy weather to watch corona start!',
          formula: 'V_d = 21.1\\,m_0\\,\\delta\\,r\\,\\ln(d/r)\\;\\text{kV(rms/ph)}',
          examTwist: 'TNPSC asks: Which frequency parameter appears in Peek’s formula? Answer: (f + 25) Hz!',
          tamil: 'Vph < Vd ஆக இருப்பதால் காற்று ionize ஆகாமல் corona இழப்பு பூஜ்ஜியமாக உள்ளது.'
        };

  const ratioPct = clamp((vPh / Math.max(vd, 1)) * 100, 0, 180);

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Line Voltage (kV)" value={vlKv} min={66} max={765} step={11} display={`${vlKv} kV`} onChange={setVlKv} />
        <Slider label="Conductor Radius (cm)" value={radiusCm} min={0.6} max={2.5} step={0.1} display={`${radiusCm.toFixed(1)} cm`} onChange={setRadiusCm} />
        <div className="cs-toggle-group">
          <button type="button" className={`cs-mini-toggle ${bundled ? 'active' : ''}`} onClick={() => setBundled(v => !v)}>
            {bundled ? 'Bundled: ON' : 'Bundled: OFF'}
          </button>
          <button type="button" className={`cs-mini-toggle ${stormy ? 'active' : ''}`} onClick={() => setStormy(v => !v)}>
            {stormy ? 'Weather: Storm' : 'Weather: Fair'}
          </button>
        </div>
      </div>
      <div className="plab-meter-row">
        <div className="plab-meter-labels">
          <span>Phase Voltage vs Critical Disruptive Vd</span>
          <strong>{vPh.toFixed(1)} kV / {vd.toFixed(1)} kV ({ratioPct.toFixed(0)}%)</strong>
        </div>
        <div className="plab-meter-track">
          <div
            className={`plab-meter-fill ${vPh > vd ? 'danger' : 'good'}`}
            style={{ width: `${clamp((ratioPct / 150) * 100, 4, 100)}%` }}
          />
          <div className="plab-meter-mark" style={{ left: `${(100 / 150) * 100}%` }} title="Vd Threshold (100%)" />
        </div>
      </div>
      <div className="cs-visual-metrics">
        <span>Effective Radius: <strong>{rEff.toFixed(2)} cm</strong></span>
        <span>Critical Voltage Vd: <strong>{vd.toFixed(1)} kV/ph</strong></span>
        <span>3φ Corona Loss: <strong>{lossKwKm.toFixed(2)} kW/km</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 4: Fault Current Comparison (LLL, LG, LL, LLG)
function FaultLab({ showWhy, toggleWhy }) {
  const [x1, setX1] = useState(0.25);
  const [x0, setX0] = useState(0.10);
  const [xn, setXn] = useState(0.0);

  const z0Eff = x0 + 3 * xn;
  const i3ph = 1 / x1;
  const iLG = 3 / (2 * x1 + z0Eff);
  const iLL = Math.sqrt(3) / (2 * x1);
  // Magnitude of LLG fault current at neutral path (Ia0*3 = 3Ea * X2 / (X1X2 + X2Z0 + X1Z0))
  const iLLG = (3 * x1) / (x1 * x1 + 2 * x1 * z0Eff);
  const maxI = Math.max(i3ph, iLG, iLL, iLLG, 1);

  const event =
    iLG > i3ph
      ? {
          id: 'lg-exceeds',
          tone: 'danger',
          headline: `LG Fault (${iLG.toFixed(2)} pu) EXCEEDS 3-Phase Fault (${i3ph.toFixed(2)} pu)!`,
          physics: `Because Z0_eff (${z0Eff.toFixed(2)} pu) < Z1 (${x1.toFixed(2)} pu), the denominator (Z1+Z2+Z0) is smaller than 3·Z1, pushing LG fault current higher than balanced 3φ!`,
          formula: 'I_{LG} = \\frac{3E_a}{Z_1 + Z_2 + (Z_0 + 3Z_n)} > \\frac{E_a}{Z_1}',
          examTwist: 'Slide Neutral Reactance Xn up — notice how 3·Xn appears in the zero-sequence loop and instantly tames the LG fault!',
          tamil: 'Z0 < Z1 ஆக இருக்கும்போது LG பழுது மின்னோட்டம் 3φ பழுதை விட அதிகமாக இருக்கும். Xn சேர்த்தால் 3Xn ஆக உயர்ந்து LG குறையும்.'
        }
      : {
          id: '3ph-highest',
          tone: 'good',
          headline: `Balanced 3φ Fault (${i3ph.toFixed(2)} pu) is Highest — Protected by Neutral Xn`,
          physics: `Adding neutral reactance Xn (${xn.toFixed(2)} pu) inserts 3×Xn (${(3 * xn).toFixed(2)} pu) into the zero-sequence path, restricting earth-fault currents (LG & LLG) without affecting normal balanced operation.`,
          formula: 'Z_{0,\\text{eff}} = Z_0 + 3 Z_n',
          examTwist: 'LL fault does NOT depend on Xn because zero-sequence current is zero when ground is not involved!',
          tamil: 'Xn மதிப்பு LL பழுதை பாதிக்காது (தரைவழி இல்லை); LG மற்றும் LLG-ஐ மட்டுமே கட்டுப்படுத்தும்.'
        };

  const bars = [
    { name: '3-Phase (LLL)', val: i3ph, cls: 'bar-primary' },
    { name: 'LG (Single-to-Gnd)', val: iLG, cls: iLG > i3ph ? 'bar-danger' : 'bar-amber' },
    { name: 'LL (Line-to-Line)', val: iLL, cls: 'bar-indigo' },
    { name: 'LLG (Ground Fault)', val: iLLG, cls: 'bar-success' }
  ];

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="X₁ = X₂ (pu)" value={x1} min={0.1} max={0.5} step={0.02} display={`${x1.toFixed(2)} pu`} onChange={setX1} />
        <Slider label="Zero-Seq X₀ (pu)" value={x0} min={0.04} max={0.6} step={0.02} display={`${x0.toFixed(2)} pu`} onChange={setX0} />
        <Slider label="Neutral Reactance Xₙ (pu)" value={xn} min={0} max={0.3} step={0.02} display={`${xn.toFixed(2)} pu (3Xₙ=${(3 * xn).toFixed(2)})`} onChange={setXn} />
      </div>
      <div className="plab-bars-wrap">
        {bars.map((b) => (
          <div key={b.name} className="plab-bar-row">
            <span className="plab-bar-name">{b.name}</span>
            <div className="plab-bar-track">
              <div className={`plab-bar-fill ${b.cls}`} style={{ width: `${(b.val / maxI) * 100}%` }} />
            </div>
            <strong className="plab-bar-val">{b.val.toFixed(2)} pu</strong>
          </div>
        ))}
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 5: Distance Relay R-X Plane
function RelayRxLab({ showWhy, toggleWhy }) {
  const [faultPct, setFaultPct] = useState(65);
  const [rArc, setRArc] = useState(1.2);

  const lineR = 2.0, lineX = 8.0; // Total protected line
  const zLine = Math.hypot(lineR, lineX);
  const fR = (faultPct / 100) * lineR + rArc;
  const fX = (faultPct / 100) * lineX;
  const fMag = Math.hypot(fR, fX);

  const impReach = zLine * 0.85;
  const reactReach = lineX * 0.85;
  const mhoTrips = Math.hypot(fR - lineR * 0.42, fX - lineX * 0.42) <= zLine * 0.44;
  const impTrips = fMag <= impReach;
  const reactTrips = fX <= reactReach;

  const event =
    reactTrips && !impTrips
      ? {
          id: 'arc-blinds',
          tone: 'warn',
          headline: 'Arc Resistance Blinded Impedance Relay — Reactance Relay STILL TRIPS!',
          physics: `Total fault impedance Z = ${fMag.toFixed(1)} Ω slipped outside the Impedance circle because of arc resistance R_arc = ${rArc.toFixed(1)} Ω, while X = ${fX.toFixed(1)} Ω stayed inside the Reactance limit!`,
          formula: 'X_{\\text{seen}} = Z_{\\text{seen}}\\sin\\theta \\quad (\\text{independent of } R_{\\text{arc}})',
          examTwist: 'Exact TNPSC reason why Reactance relays dominate SHORT lines where R_arc is large compared to line X!',
          tamil: 'Arc resistance காரணமாக Impedance relay தப்பினாலும் Reactance relay X-ஐ மட்டுமே பார்ப்பதால் பாதுகாப்பாக trip செய்யும்.'
        }
      : mhoTrips
      ? {
          id: 'mho-trip',
          tone: 'good',
          headline: 'All Distance Relays Detect Zone-1 Fault (Mho is Inherently Directional!)',
          physics: 'The fault point sits inside the Mho circle passing through the origin — ideal for long EHV lines because its narrow area resists false tripping during power swings.',
          formula: 'Z_r = Z_{\\text{set}}\\cos(\\theta - \\tau)',
          examTwist: 'TNPSC favorite: Impedance = Medium line, Reactance = Short line, Mho = Long line!',
          tamil: 'Mho relay origin வழியே செல்வதால் இயல்பாகவே directional; நீண்ட EHV line-க்கு சிறந்தது.'
        }
      : {
          id: 'out-of-zone',
          tone: 'warn',
          headline: `Fault Point Outside Zone-1 (fX = ${fX.toFixed(1)} Ω, Z = ${fMag.toFixed(1)} Ω)`,
          physics: 'The impedance seen by the relay falls outside Zone-1 primary reach (85% of line length) — left for Zone-2 backup protection with a time delay.',
          formula: '\\text{Zone-1} \\approx 80\\text{–}85\\%\\,Z_{\\text{line}}',
          examTwist: 'Zone-1 is instantaneous (~1–2 cycles) and intentionally stops at 85% to avoid over-reaching into the next line.',
          tamil: 'Zone-1 பாதுகாப்பு 80–85% வரை மட்டுமே உடனடியாக இயங்கும்; மீதமுள்ளது Zone-2 delay மூலம் பாதுகாக்கப்படும்.'
        };

  // SVG R-X plot (x: -4 to 8, y: -2 to 11)
  const W = 520, H = 220;
  const mapX = (r) => 170 + r * 30;
  const mapY = (x) => 185 - x * 16;

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Fault Distance Along Line" value={faultPct} min={10} max={100} step={5} display={`${faultPct}%`} onChange={setFaultPct} />
        <Slider label="Arc Resistance (R_arc)" value={rArc} min={0} max={7} step={0.2} display={`${rArc.toFixed(1)} Ω`} onChange={setRArc} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart">
        <line x1={mapX(-4)} y1={mapY(0)} x2={mapX(9)} y2={mapY(0)} className="cs-axis" />
        <line x1={mapX(0)} y1={mapY(-1)} x2={mapX(0)} y2={mapY(11)} className="cs-axis" />
        {/* Reactance line */}
        <line x1={mapX(-4)} y1={mapY(reactReach)} x2={mapX(9)} y2={mapY(reactReach)} className="cs-curve-secondary" strokeDasharray="6 3" />
        {/* Impedance circle */}
        <ellipse cx={mapX(0)} cy={mapY(0)} rx={impReach * 30} ry={impReach * 16} className="cs-guide-dashed" fill="none" />
        {/* Mho circle */}
        <ellipse cx={mapX(lineR * 0.42)} cy={mapY(lineX * 0.42)} rx={zLine * 0.44 * 30} ry={zLine * 0.44 * 16} className="cs-curve-primary" />
        {/* Line vector */}
        <line x1={mapX(0)} y1={mapY(0)} x2={mapX(lineR)} y2={mapY(lineX)} stroke="var(--text-muted)" strokeWidth="2" />
        {/* Fault dot */}
        <circle cx={mapX(fR)} cy={mapY(fX)} r={6} className="cs-dot-accent" />
        <text x={mapX(fR) + 8} y={mapY(fX) + 4} className="cs-svg-label">Fault</text>
        <text x={mapX(5.2)} y={mapY(reactReach) - 5} className="cs-svg-muted">Reactance Limit</text>
        <text x={mapX(-3.6)} y={24} className="cs-svg-muted">Mho (Blue) · Impedance (Dashed) · Reactance (Orange)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Impedance: <strong>{impTrips ? 'TRIP' : 'NO TRIP'}</strong></span>
        <span>Reactance: <strong>{reactTrips ? 'TRIP' : 'NO TRIP'}</strong></span>
        <span>Mho: <strong>{mhoTrips ? 'TRIP' : 'NO TRIP'}</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 6: Equal-Area Criterion Transient Stability
function StabilityLab({ showWhy, toggleWhy }) {
  const [pMech, setPMech] = useState(0.75);
  const [clearDeg, setClearDeg] = useState(72);

  const pMax = 1.6;
  const pFaultMax = 0.45;
  const delta0 = (Math.asin(clamp(pMech / pMax, 0, 0.99)) * 180) / Math.PI;
  const deltaMax = 180 - delta0;
  const d0R = (delta0 * Math.PI) / 180;
  const dcR = (clearDeg * Math.PI) / 180;
  const dmR = (deltaMax * Math.PI) / 180;

  const a1 = Math.max(0, pMech * (dcR - d0R) + pFaultMax * (Math.cos(dcR) - Math.cos(d0R)));
  const a2Max = Math.max(0, -pMax * (Math.cos(dmR) - Math.cos(dcR)) - pMech * (dmR - dcR));
  const isStable = a2Max >= a1;

  const event = isStable
    ? {
        id: 'eac-stable',
        tone: 'good',
        headline: `STABLE! Available Decelerating Area A₂ (${a2Max.toFixed(2)}) ≥ Accelerating A₁ (${a1.toFixed(2)})`,
        physics: 'During the fault, excess mechanical power accelerates the rotor (A1). Once cleared at δc, electrical power exceeds mechanical power and brakes the rotor back before δmax!',
        formula: 'A_1 = \\int_{\\delta_0}^{\\delta_c}(P_m - P_{e,\\text{fault}})d\\delta \\le A_2 = \\int_{\\delta_c}^{\\delta_{\\max}}(P_e - P_m)d\\delta',
        examTwist: 'Speeding up circuit breakers (lowering δc) cuts A1 and boosts A2 dramatically!',
        tamil: 'பழுது விரைவில் நீக்கப்பட்டால் (A2 ≥ A1) rotor தனது ஒத்திசைவை (synchronism) இழக்காது.'
      }
    : {
        id: 'eac-unstable',
        tone: 'danger',
        headline: `UNSTABLE! A₁ (${a1.toFixed(2)}) > A₂max (${a2Max.toFixed(2)}) — Pole Slip / Loss of Sync!`,
        physics: 'The fault stayed on too long! Even swinging all the way to δmax cannot absorb the excess kinetic energy gained during the fault, causing the generator to pull out of step.',
        formula: '\\cos\\delta_{cr} = \\frac{P_m(\\delta_{\\max} - \\delta_0) + P_{max}\\cos\\delta_{\\max} - P_{f}\\cos\\delta_0}{P_{max} - P_f}',
        examTwist: 'Reduce Clearing Angle δc or lower Pm to restore transient stability immediately.',
        tamil: 'தாமதமாக fault clear செய்தால் A1 > A2 ஆகி generator synchronism-ஐ இழந்துவிடும்!'
      };

  const W = 520, H = 190, padL = 40, padB = 26, plotW = W - 56, plotH = H - 40;
  const xOf = (deg) => padL + (deg / 180) * plotW;
  const yOf = (p) => 14 + (1 - clamp(p / 1.8, 0, 1)) * plotH;

  const prePts = [], fltPts = [];
  for (let d = 0; d <= 180; d += 3) {
    prePts.push([xOf(d), yOf(pMax * Math.sin((d * Math.PI) / 180))]);
    fltPts.push([xOf(d), yOf(pFaultMax * Math.sin((d * Math.PI) / 180))]);
  }

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Mechanical Input Pₘ (pu)" value={pMech} min={0.3} max={1.2} step={0.05} display={`${pMech.toFixed(2)} pu`} onChange={setPMech} />
        <Slider label="Fault Clearing Angle δc" value={clearDeg} min={Math.round(delta0 + 5)} max={135} step={2} display={`${clearDeg}°`} onChange={setClearDeg} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart">
        <line x1={padL} y1={14} x2={padL} y2={14 + plotH} className="cs-axis" />
        <line x1={padL} y1={14 + plotH} x2={padL + plotW} y2={14 + plotH} className="cs-axis" />
        <path d={buildPath(prePts)} className="cs-curve-primary" />
        <path d={buildPath(fltPts)} className="cs-curve-accent" />
        <line x1={padL} y1={yOf(pMech)} x2={padL + plotW} y2={yOf(pMech)} className="cs-curve-secondary" />
        <line x1={xOf(delta0)} y1={14} x2={xOf(delta0)} y2={14 + plotH} className="cs-guide-dashed" />
        <line x1={xOf(clearDeg)} y1={14} x2={xOf(clearDeg)} y2={14 + plotH} className="cs-guide-dashed" />
        <text x={xOf(delta0) - 10} y={24} className="cs-svg-muted">δ₀={delta0.toFixed(0)}°</text>
        <text x={xOf(clearDeg) + 4} y={24} className="cs-svg-label">δc={clearDeg}°</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Rotor Angle δ (0° – 180°)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Accelerating A₁: <strong>{a1.toFixed(2)}</strong></span>
        <span>Max Braking A₂: <strong>{a2Max.toFixed(2)}</strong></span>
        <span>Verdict: <strong>{isStable ? 'STABLE' : 'UNSTABLE (Pole Slip)'}</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

// LAB 7: Economic Dispatch & Power Factor Correction
function DispatchPfLab({ showWhy, toggleWhy }) {
  const [pDemand, setPDemand] = useState(300);
  const [pfInit, setPfInit] = useState(0.70);
  const [pfTarget, setPfTarget] = useState(0.95);

  // Two units: dC1/dP1 = 0.04*P1 + 20 ; dC2/dP2 = 0.06*P2 + 18
  const lambda = (pDemand + 20 / 0.04 + 18 / 0.06) / (1 / 0.04 + 1 / 0.06);
  const p1 = clamp((lambda - 20) / 0.04, 0, pDemand);
  const p2 = pDemand - p1;

  const pLoadMw = 100;
  const q1 = pLoadMw * Math.tan(Math.acos(pfInit));
  const q2 = pLoadMw * Math.tan(Math.acos(pfTarget));
  const qc = q1 - q2;

  const event =
    pfTarget < pfInit
      ? {
          id: 'pf-worse',
          tone: 'warn',
          headline: `Target PF (${pfTarget.toFixed(2)}) is lower than Initial PF (${pfInit.toFixed(2)})!`,
          physics: 'Capacitor bank supplies leading reactive power (+VARs) only when target PF exceeds initial lagging PF.',
          formula: 'Q_c = P\\,(\\tan\\phi_1 - \\tan\\phi_2)',
          examTwist: 'Never install excessive capacitors at light load — it pushes PF into leading region and causes over-voltage!',
          tamil: 'Target PF எப்போதும் ஆரம்ப PF-ஐ விட அதிகமாக இருந்தால் மட்டுமே capacitor bank தேவைப்படும்.'
        }
      : {
          id: 'opt-dispatch',
          tone: 'good',
          headline: `Equal Incremental Cost λ = ₹${lambda.toFixed(1)}/MWh | Qc = ${qc.toFixed(1)} MVAR`,
          physics: 'For minimum fuel cost (ignoring losses), every active generator MUST operate at the exact same incremental fuel cost dC/dP = λ.',
          formula: '\\frac{dC_1}{dP_1} = \\frac{dC_2}{dP_2} = \\lambda',
          examTwist: 'When transmission losses are included, multiply by penalty factor Lᵢ = 1 / (1 − ∂PL/∂Pi).',
          tamil: 'அனைத்து மின் நிலையங்களின் incremental cost (dC/dP) சமமாக இருந்தால் எரிபொருள் செலவு மிகக் குறைவாகும்.'
        };

  return (
    <div className="plab-card">
      <div className="cs-visual-controls">
        <Slider label="Total Demand P_D (MW)" value={pDemand} min={100} max={500} step={20} display={`${pDemand} MW`} onChange={setPDemand} />
        <Slider label="Initial PF cos φ₁ (lag)" value={pfInit} min={0.55} max={0.90} step={0.05} display={pfInit.toFixed(2)} onChange={setPfInit} />
        <Slider label="Target PF cos φ₂ (lag)" value={pfTarget} min={0.75} max={1.0} step={0.01} display={pfTarget.toFixed(2)} onChange={setPfTarget} />
      </div>
      <div className="plab-bars-wrap">
        <div className="plab-bar-row">
          <span className="plab-bar-name">Gen 1 (0.04P₁ + 20)</span>
          <div className="plab-bar-track"><div className="plab-bar-fill bar-primary" style={{ width: `${(p1 / pDemand) * 100}%` }} /></div>
          <strong className="plab-bar-val">{p1.toFixed(0)} MW</strong>
        </div>
        <div className="plab-bar-row">
          <span className="plab-bar-name">Gen 2 (0.06P₂ + 18)</span>
          <div className="plab-bar-track"><div className="plab-bar-fill bar-indigo" style={{ width: `${(p2 / pDemand) * 100}%` }} /></div>
          <strong className="plab-bar-val">{p2.toFixed(0)} MW</strong>
        </div>
      </div>
      <div className="cs-visual-metrics">
        <span>Optimal λ: <strong>₹{lambda.toFixed(2)}/MWh</strong></span>
        <span>100 MW Load Capacitor Bank Qc: <strong>{Math.max(0, qc).toFixed(1)} MVAR</strong></span>
        <span>I²R Loss Reduction: <strong>{pfTarget > pfInit ? `${(100 * (1 - Math.pow(pfInit / pfTarget, 2))).toFixed(0)}%` : '0%'}</strong></span>
      </div>
      <WhyHappensCard event={event} open={showWhy === event.id} onToggle={() => toggleWhy(event.id)} />
    </div>
  );
}

const LAB_DEFS = [
  { id: 'generation', label: '1. Load Curve', component: GenerationLab },
  { id: 'ferranti', label: '2. Ferranti Effect', component: FerrantiLab },
  { id: 'corona', label: '3. Corona Loss', component: CoronaLab },
  { id: 'faults', label: '4. Faults (LG/3φ)', component: FaultLab },
  { id: 'relay', label: '5. Distance Relay R–X', component: RelayRxLab },
  { id: 'stability', label: '6. Equal-Area Stability', component: StabilityLab },
  { id: 'dispatch', label: '7. Dispatch & PF', component: DispatchPfLab },
  { id: 'insulator', label: '8. Insulator String', component: InsulatorStringLab },
  { id: 'sag', label: '9. Sag & Tension', component: SagTensionLab },
  { id: 'wave', label: '10. Travelling Wave', component: TravellingWaveLab },
  { id: 'rrrv', label: '11. CB Restriking (RRRV)', component: RrrvLab }
];

export default function PowerSystemInteractiveLabs() {
  const [activeLab, setActiveLab] = useState('generation');
  const [openWhyId, setOpenWhyId] = useState('');

  const cur = useMemo(() => LAB_DEFS.find((l) => l.id === activeLab) || LAB_DEFS[0], [activeLab]);
  const ActiveComponent = cur.component;

  const toggleWhy = (id) => {
    setOpenWhyId((prev) => (prev === id ? '' : id));
  };

  return (
    <div className="plab-root">
      <div className="plab-intro-line">
        <Info size={15} />
        <span>Move any slider to trigger real power-system phenomena, then click <strong>Why does this happen?</strong> for the physics, formula, exam twist, and Tamil explanation.</span>
      </div>
      <div className="plab-selector-row" role="tablist" aria-label="Power System interactive labs">
        {LAB_DEFS.map((l) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={activeLab === l.id}
            className={`plab-tab-btn ${activeLab === l.id ? 'active' : ''}`}
            onClick={() => {
              setActiveLab(l.id);
              setOpenWhyId('');
            }}
          >
            <SlidersHorizontal size={13} />
            <span>{l.label}</span>
          </button>
        ))}
      </div>
      <ActiveComponent showWhy={openWhyId} toggleWhy={toggleWhy} />
    </div>
  );
}
