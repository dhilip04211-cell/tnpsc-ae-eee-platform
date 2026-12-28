import React, { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildPath(points) {
  if (!points.length) return '';
  return points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`)
    .join(' ');
}

function SliderControl({ label, value, min, max, step, displayValue, onChange }) {
  return (
    <label className="cs-slider-ctrl">
      <div className="cs-slider-head">
        <span>{label}</span>
        <strong>{displayValue}</strong>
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

// Unit 1: Series RLC Resonance Curve
function RlcResonanceVisual() {
  const [qFactor, setQFactor] = useState(4);
  const [rOhm, setROhm] = useState(20);
  const W = 520;
  const H = 200;
  const pad = { l: 42, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const { iPath, zPath, bwRatio, iMax } = useMemo(() => {
    const iPts = [];
    const zPts = [];
    const vSource = 100;
    const im = vSource / rOhm;
    const fMin = 0.25;
    const fMax = 2.0;
    const steps = 120;
    for (let k = 0; k <= steps; k++) {
      const r = fMin + ((fMax - fMin) * k) / steps; // f / f0
      const detune = qFactor * (r - 1 / r);
      const zNorm = Math.sqrt(1 + detune * detune);
      const iNorm = 1 / zNorm;
      const x = pad.l + (k / steps) * plotW;
      const yi = pad.t + (1 - iNorm) * plotH;
      const yz = pad.t + (1 - clamp(zNorm / 6, 0, 1)) * plotH;
      iPts.push([x, yi]);
      zPts.push([x, yz]);
    }
    return {
      iPath: buildPath(iPts),
      zPath: buildPath(zPts),
      bwRatio: 1 / qFactor,
      iMax: im
    };
  }, [qFactor, rOhm, plotH, plotW]);

  const x0 = pad.l + ((1.0 - 0.25) / 1.75) * plotW;
  const yHalf = pad.t + (1 - 0.707) * plotH;

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Quality Factor (Q)"
          value={qFactor}
          min={0.8}
          max={12}
          step={0.2}
          displayValue={qFactor.toFixed(1)}
          onChange={setQFactor}
        />
        <SliderControl
          label="Resistance (R)"
          value={rOhm}
          min={5}
          max={50}
          step={1}
          displayValue={`${rOhm} Ω`}
          onChange={setROhm}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Series RLC Resonance Curve">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <line x1={x0} y1={pad.t} x2={x0} y2={H - pad.b} className="cs-guide-dashed" />
        <line x1={pad.l} y1={yHalf} x2={W - pad.r} y2={yHalf} className="cs-guide-subtle" />
        <path d={zPath} className="cs-curve-secondary" />
        <path d={iPath} className="cs-curve-primary" />
        <circle cx={x0} cy={pad.t} r={4.5} className="cs-dot-primary" />
        <text x={x0 + 6} y={pad.t + 11} className="cs-svg-label">f₀ (Unity PF)</text>
        <text x={pad.l + 4} y={yHalf - 4} className="cs-svg-muted">0.707 Iₘₐₓ (BW)</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Normalized Frequency (f / f₀)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Peak Current I₀ (100 V): <strong>{iMax.toFixed(2)} A</strong></span>
        <span>Fractional BW (Δf/f₀): <strong>{bwRatio.toFixed(3)}</strong></span>
        <span>Selectivity: <strong>{qFactor >= 6 ? 'Sharp (High Q)' : qFactor >= 2 ? 'Moderate' : 'Broad'}</strong></span>
      </div>
    </div>
  );
}

// Unit 2: Magnetic B-H Hysteresis Loop
function BhHysteresisVisual() {
  const [hcFactor, setHcFactor] = useState(0.55);
  const W = 520;
  const H = 200;
  const cx = W / 2;
  const cy = H / 2;
  const rx = 185;
  const ry = 74;

  const { upperPath, lowerPath, lossLabel } = useMemo(() => {
    const up = [];
    const low = [];
    const n = 90;
    const hMax = 1.0;
    for (let i = 0; i <= n; i++) {
      const h = -hMax + (2 * hMax * i) / n;
      const bUp = Math.tanh((h - hcFactor * 0.6) * 3.0);
      const bLow = Math.tanh((h + hcFactor * 0.6) * 3.0);
      up.push([cx + h * rx, cy - bUp * ry]);
      low.push([cx + h * rx, cy - bLow * ry]);
    }
    const label =
      hcFactor < 0.35
        ? 'Soft Iron / Silicon Steel (Low Loss)'
        : hcFactor < 0.72
        ? 'Medium Steel (Moderate Loop)'
        : 'Hard Steel / Alnico (Permanent Magnet)';
    return {
      upperPath: buildPath(up),
      lowerPath: buildPath(low),
      lossLabel: label
    };
  }, [hcFactor, cx, cy]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Coercivity (Hc) / Hardness"
          value={hcFactor}
          min={0.12}
          max={1.0}
          step={0.02}
          displayValue={`${Math.round(hcFactor * 100)}%`}
          onChange={setHcFactor}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="B-H Hysteresis Loop">
        <line x1={cx} y1={14} x2={cx} y2={H - 14} className="cs-axis" />
        <line x1={40} y1={cy} x2={W - 40} y2={cy} className="cs-axis" />
        <path d={upperPath} className="cs-curve-primary" />
        <path d={lowerPath} className="cs-curve-secondary" />
        <text x={cx + 8} y={24} className="cs-svg-label">B (T)</text>
        <text x={W - 46} y={cy - 6} className="cs-svg-label">H (A/m)</text>
        <text x={cx + hcFactor * 0.6 * rx + 6} y={cy + 14} className="cs-svg-muted">+Hc</text>
        <text x={cx - hcFactor * 0.6 * rx - 28} y={cy - 6} className="cs-svg-muted">-Hc</text>
        <text x={cx + 8} y={cy - Math.tanh(hcFactor * 0.6 * 3.0) * ry - 4} className="cs-svg-muted">Br</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Material Class: <strong>{lossLabel}</strong></span>
        <span>Hysteresis Loss: <strong>Wₕ ∝ Loop Area (Steinmetz Bₘ¹·⁶ f)</strong></span>
      </div>
    </div>
  );
}

// Unit 3: Instrument Full-Scale Accuracy Error Explorer
function MeasurementErrorVisual() {
  const [fsAccuracy, setFsAccuracy] = useState(1.5);
  const [readingPct, setReadingPct] = useState(25);
  const W = 520;
  const H = 195;
  const pad = { l: 44, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const { curvePath, dotX, dotY, trueRelErr } = useMemo(() => {
    const pts = [];
    for (let p = 10; p <= 100; p += 2) {
      const err = (fsAccuracy * 100) / p;
      const x = pad.l + ((p - 10) / 90) * plotW;
      const y = pad.t + (1 - clamp(err / 20, 0, 1)) * plotH;
      pts.push([x, y]);
    }
    const curErr = (fsAccuracy * 100) / readingPct;
    return {
      curvePath: buildPath(pts),
      dotX: pad.l + ((readingPct - 10) / 90) * plotW,
      dotY: pad.t + (1 - clamp(curErr / 20, 0, 1)) * plotH,
      trueRelErr: curErr
    };
  }, [fsAccuracy, readingPct, plotH, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Meter FSD Accuracy (±%)"
          value={fsAccuracy}
          min={0.5}
          max={3.0}
          step={0.1}
          displayValue={`±${fsAccuracy.toFixed(1)}%`}
          onChange={setFsAccuracy}
        />
        <SliderControl
          label="Measured Reading (% of FSD)"
          value={readingPct}
          min={10}
          max={100}
          step={1}
          displayValue={`${readingPct}%`}
          onChange={setReadingPct}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Full Scale Error Curve">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <path d={curvePath} className="cs-curve-primary" />
        <line x1={dotX} y1={dotY} x2={dotX} y2={H - pad.b} className="cs-guide-dashed" />
        <circle cx={dotX} cy={dotY} r={5} className="cs-dot-accent" />
        <text x={dotX + 8} y={Math.max(pad.t + 12, dotY - 4)} className="cs-svg-label">±{trueRelErr.toFixed(2)}%</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Reading (% of Full-Scale Deflection)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Guaranteed Error at {readingPct}% FSD: <strong>±{trueRelErr.toFixed(2)}%</strong></span>
        <span>Tip: <strong>Always pick range so reading sits in upper 2/3 of scale.</strong></span>
      </div>
    </div>
  );
}

// Unit 4: 2nd-Order Control System Step Response
function StepResponseVisual() {
  const [zeta, setZeta] = useState(0.35);
  const [wn, setWn] = useState(2.5);
  const W = 520;
  const H = 205;
  const pad = { l: 42, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const { path, mp, tp, ts, regime } = useMemo(() => {
    const tMax = 6;
    const pts = [];
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = (tMax * i) / steps;
      let y = 1;
      if (zeta < 0.999) {
        const wd = wn * Math.sqrt(1 - zeta * zeta);
        const phi = Math.acos(zeta);
        y = 1 - (Math.exp(-zeta * wn * t) / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t + phi);
      } else if (Math.abs(zeta - 1) <= 0.01) {
        y = 1 - Math.exp(-wn * t) * (1 + wn * t);
      } else {
        const s = Math.sqrt(zeta * zeta - 1);
        const r1 = wn * (zeta - s);
        const r2 = wn * (zeta + s);
        y = 1 - (r2 * Math.exp(-r1 * t) - r1 * Math.exp(-r2 * t)) / (r2 - r1);
      }
      const x = pad.l + (t / tMax) * plotW;
      const py = pad.t + (1 - clamp(y / 1.85, 0, 1)) * plotH;
      pts.push([x, py]);
    }
    const peakPct = zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) * 100 : 0;
    const tPeak = zeta < 1 ? Math.PI / (wn * Math.sqrt(1 - zeta * zeta)) : null;
    const tSettle = 4 / (Math.max(0.05, zeta) * wn);
    const label =
      zeta < 0.01
        ? 'Undamped (Oscillatory)'
        : zeta < 0.99
        ? 'Underdamped'
        : zeta <= 1.01
        ? 'Critically Damped'
        : 'Overdamped';
    return { path: buildPath(pts), mp: peakPct, tp: tPeak, ts: tSettle, regime: label };
  }, [zeta, wn, plotH, plotW]);

  const yUnit = pad.t + (1 - 1 / 1.85) * plotH;

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Damping Ratio (ζ)"
          value={zeta}
          min={0.05}
          max={1.6}
          step={0.05}
          displayValue={zeta.toFixed(2)}
          onChange={setZeta}
        />
        <SliderControl
          label="Natural Frequency (ωₙ)"
          value={wn}
          min={1.0}
          max={6.0}
          step={0.1}
          displayValue={`${wn.toFixed(1)} rad/s`}
          onChange={setWn}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="2nd Order Step Response">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={yUnit} x2={W - pad.r} y2={yUnit} className="cs-guide-dashed" />
        <path d={path} className="cs-curve-primary" />
        <text x={pad.l + 6} y={yUnit - 5} className="cs-svg-muted">Steady-State y = 1.0</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Time t (0 – 6 s)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Response: <strong>{regime}</strong></span>
        <span>Overshoot Mₚ: <strong>{mp.toFixed(1)}%</strong></span>
        <span>Peak Time tₚ: <strong>{tp ? `${tp.toFixed(2)} s` : 'None'}</strong></span>
        <span>Settling (2%): <strong>{ts.toFixed(2)} s</strong></span>
      </div>
    </div>
  );
}

// Unit 5: Induction Motor Torque-Slip Curve
function InductionTorqueVisual() {
  const [r2, setR2] = useState(0.25);
  const x2 = 1.0;
  const W = 520;
  const H = 200;
  const pad = { l: 42, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const { path, sMax, tStartNorm, smX, smY } = useMemo(() => {
    const pts = [];
    const sm = r2 / x2;
    const tMax = 1; // normalized
    for (let i = 0; i <= 120; i++) {
      const s = 1 - i / 120; // s from 1 (standstill) to 0 (sync speed)
      const torque = s === 0 ? 0 : (2 * tMax) / (s / sm + sm / s);
      const x = pad.l + (1 - s) * plotW;
      const y = pad.t + (1 - clamp(torque, 0, 1.05)) * plotH;
      pts.push([x, y]);
    }
    const ts = (2 * tMax) / (1 / sm + sm);
    return {
      path: buildPath(pts),
      sMax: sm,
      tStartNorm: ts,
      smX: pad.l + (1 - clamp(sm, 0, 1)) * plotW,
      smY: pad.t + (1 - 1.0) * plotH
    };
  }, [r2, plotH, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Rotor Resistance (R₂ / X₂)"
          value={r2}
          min={0.08}
          max={1.0}
          step={0.02}
          displayValue={r2.toFixed(2)}
          onChange={setR2}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Induction Motor Torque Slip Curve">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <line x1={smX} y1={smY} x2={smX} y2={H - pad.b} className="cs-guide-dashed" />
        <path d={path} className="cs-curve-primary" />
        <circle cx={smX} cy={smY} r={5} className="cs-dot-primary" />
        <text x={smX + 6} y={smY + 12} className="cs-svg-label">Tₘₐₓ @ s = {sMax.toFixed(2)}</text>
        <text x={pad.l + 4} y={H - 6} className="cs-svg-muted">s = 1 (Start)</text>
        <text x={W - 70} y={H - 6} className="cs-svg-muted">s = 0 (Nₛ)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Peak Torque Slip (sₘ = R₂/X₂): <strong>{sMax.toFixed(2)}</strong></span>
        <span>Starting Torque Ratio (Tₛₜ/Tₘₐₓ): <strong>{tStartNorm.toFixed(2)}</strong></span>
        <span>Key Fact: <strong>Tₘₐₓ stays constant; only sₘ shifts!</strong></span>
      </div>
    </div>
  );
}

// Unit 6: Power System Power-Angle Curve
function PowerAngleVisual() {
  const [deltaDeg, setDeltaDeg] = useState(35);
  const [xLine, setXLine] = useState(1.0);
  const W = 520;
  const H = 200;
  const pad = { l: 42, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const pMax = 1 / xLine;
  const pOp = pMax * Math.sin((deltaDeg * Math.PI) / 180);

  const { curvePath, opX, opY, x90 } = useMemo(() => {
    const pts = [];
    for (let d = 0; d <= 180; d += 3) {
      const p = pMax * Math.sin((d * Math.PI) / 180);
      const x = pad.l + (d / 180) * plotW;
      const y = pad.t + (1 - clamp(p / 2.0, 0, 1)) * plotH;
      pts.push([x, y]);
    }
    return {
      curvePath: buildPath(pts),
      opX: pad.l + (deltaDeg / 180) * plotW,
      opY: pad.t + (1 - clamp(pOp / 2.0, 0, 1)) * plotH,
      x90: pad.l + 0.5 * plotW
    };
  }, [deltaDeg, pMax, pOp, plotH, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Load Angle (δ)"
          value={deltaDeg}
          min={5}
          max={165}
          step={1}
          displayValue={`${deltaDeg}°`}
          onChange={setDeltaDeg}
        />
        <SliderControl
          label="Line Reactance (X p.u.)"
          value={xLine}
          min={0.5}
          max={1.8}
          step={0.05}
          displayValue={`${xLine.toFixed(2)} p.u.`}
          onChange={setXLine}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Power Angle Curve">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <line x1={x90} y1={pad.t} x2={x90} y2={H - pad.b} className="cs-guide-dashed" />
        <path d={curvePath} className="cs-curve-primary" />
        <circle cx={opX} cy={opY} r={5} className={deltaDeg <= 90 ? 'cs-dot-primary' : 'cs-dot-accent'} />
        <text x={x90 + 5} y={pad.t + 12} className="cs-svg-muted">δ = 90° (Steady-State Limit)</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Power Angle δ (0° – 180°)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Pₘₐₓ = EV/X: <strong>{pMax.toFixed(2)} p.u.</strong></span>
        <span>Current Power P: <strong>{pOp.toFixed(2)} p.u.</strong></span>
        <span>Region: <strong>{deltaDeg < 90 ? 'Stable (dP/dδ > 0)' : deltaDeg === 90 ? 'Critical Limit' : 'Unstable (dP/dδ < 0)'}</strong></span>
      </div>
    </div>
  );
}

// Unit 7: Op-Amp Closed-Loop Transfer & Saturation Curve
function OpAmpTransferVisual() {
  const [gain, setGain] = useState(5);
  const [vIn, setVIn] = useState(1.2);
  const vSat = 12;
  const W = 520;
  const H = 195;
  const cx = W / 2;
  const cy = H / 2;
  const sx = 34; // px per V input (-6 to +6)
  const sy = 5.5; // px per V output (-15 to +15)

  const vOutRaw = clamp(gain * vIn, -vSat, vSat);
  const isSaturated = Math.abs(gain * vIn) >= vSat;

  const curvePath = useMemo(() => {
    const pts = [];
    for (let xV = -6; xV <= 6; xV += 0.2) {
      const yV = clamp(gain * xV, -vSat, vSat);
      pts.push([cx + xV * sx, cy - yV * sy]);
    }
    return buildPath(pts);
  }, [gain, cx, cy]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Closed-Loop Gain (Rf / R1)"
          value={gain}
          min={1}
          max={15}
          step={0.5}
          displayValue={`${gain.toFixed(1)}×`}
          onChange={setGain}
        />
        <SliderControl
          label="Input Voltage (Vᵢₙ)"
          value={vIn}
          min={-5}
          max={5}
          step={0.2}
          displayValue={`${vIn.toFixed(1)} V`}
          onChange={setVIn}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Op-Amp Transfer Curve">
        <line x1={cx} y1={14} x2={cx} y2={H - 14} className="cs-axis" />
        <line x1={40} y1={cy} x2={W - 40} y2={cy} className="cs-axis" />
        <line x1={40} y1={cy - vSat * sy} x2={W - 40} y2={cy - vSat * sy} className="cs-guide-subtle" />
        <line x1={40} y1={cy + vSat * sy} x2={W - 40} y2={cy + vSat * sy} className="cs-guide-subtle" />
        <path d={curvePath} className="cs-curve-primary" />
        <circle cx={cx + vIn * sx} cy={cy - vOutRaw * sy} r={5} className={isSaturated ? 'cs-dot-accent' : 'cs-dot-primary'} />
        <text x={44} y={cy - vSat * sy - 4} className="cs-svg-muted">+Vsat = +12V</text>
        <text x={44} y={cy + vSat * sy + 12} className="cs-svg-muted">-Vsat = -12V</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Output Vₒ (Non-inv): <strong>{vOutRaw.toFixed(2)} V</strong></span>
        <span>Mode: <strong>{isSaturated ? 'Saturated (Clipped)' : 'Linear Region'}</strong></span>
        <span>Linear Input Limit: <strong>±{(vSat / gain).toFixed(2)} V</strong></span>
      </div>
    </div>
  );
}

// Unit 8: 1-Phase Thyristor Controlled Rectifier Waveform
function ThyristorRectifierVisual() {
  const [alphaDeg, setAlphaDeg] = useState(45);
  const [fullWave, setFullWave] = useState(true);
  const W = 520;
  const H = 195;
  const midY = 112;
  const amp = 74;
  const padL = 32;
  const plotW = W - 48;

  const { sinePath, outPath, fillPath, vdcRatio } = useMemo(() => {
    const sPts = [];
    const oPts = [];
    const fPts = [];
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
      const deg = (360 * i) / steps;
      const rad = (deg * Math.PI) / 180;
      const x = padL + (deg / 360) * plotW;
      const vs = Math.sin(rad);
      sPts.push([x, midY - vs * amp]);

      let vo = 0;
      if (fullWave) {
        if (deg >= alphaDeg && deg <= 180) vo = vs;
        else if (deg >= 180 + alphaDeg && deg <= 360) vo = -vs;
        else if (deg < alphaDeg) vo = -vs;
      } else {
        if (deg >= alphaDeg && deg <= 180) vo = vs;
      }
      oPts.push([x, midY - vo * amp]);
      fPts.push([x, midY - vo * amp]);
    }
    const alphaRad = (alphaDeg * Math.PI) / 180;
    const ratio = fullWave
      ? (2 / Math.PI) * Math.cos(alphaRad)
      : (1 / (2 * Math.PI)) * (1 + Math.cos(alphaRad));

    const areaD = fPts.length
      ? `${buildPath(fPts)} L${fPts[fPts.length - 1][0].toFixed(1)},${midY} L${fPts[0][0].toFixed(1)},${midY} Z`
      : '';
    return { sinePath: buildPath(sPts), outPath: buildPath(oPts), fillPath: areaD, vdcRatio: ratio };
  }, [alphaDeg, fullWave, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Firing Angle (α)"
          value={alphaDeg}
          min={0}
          max={165}
          step={5}
          displayValue={`${alphaDeg}°`}
          onChange={setAlphaDeg}
        />
        <div className="cs-toggle-group" role="group" aria-label="Converter type">
          <button
            type="button"
            className={`cs-mini-toggle ${!fullWave ? 'active' : ''}`}
            onClick={() => setFullWave(false)}
          >
            Half-Wave (R Load)
          </button>
          <button
            type="button"
            className={`cs-mini-toggle ${fullWave ? 'active' : ''}`}
            onClick={() => setFullWave(true)}
          >
            Full-Wave (RL Cont.)
          </button>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Controlled Rectifier Waveform">
        <line x1={padL} y1={midY} x2={padL + plotW} y2={midY} className="cs-axis" />
        <path d={fillPath} className="cs-area-primary" />
        <path d={sinePath} className="cs-guide-dashed" fill="none" />
        <path d={outPath} className="cs-curve-primary" />
        <text x={padL + 6} y={24} className="cs-svg-muted">Supply vₛ (dashed) · Load Output vₒ (solid)</text>
        <text x={W / 2} y={H - 8} textAnchor="middle" className="cs-svg-muted">0° → 180° → 360° (ωt)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>V_dc / Vₘ: <strong>{vdcRatio.toFixed(3)}</strong></span>
        <span>
          Formula: <strong>{fullWave ? '(2Vₘ/π) cos α' : '(Vₘ/2π)(1 + cos α)'}</strong>
        </span>
        <span>
          Mode: <strong>{fullWave && alphaDeg > 90 ? 'Inverter (V_dc < 0)' : 'Rectifier (V_dc ≥ 0)'}</strong>
        </span>
      </div>
    </div>
  );
}

// Unit 9: Amplitude Modulation Envelope Visualizer
function AmModulationVisual() {
  const [mu, setMu] = useState(0.75);
  const W = 520;
  const H = 195;
  const midY = H / 2;
  const padL = 24;
  const plotW = W - 48;

  const { wavePath, envUp, envLo, sbPct } = useMemo(() => {
    const wPts = [];
    const uPts = [];
    const lPts = [];
    const steps = 220;
    const baseAmp = 34;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = padL + t * plotW;
      const env = baseAmp * (1 + mu * Math.sin(2 * Math.PI * 2 * t));
      const y = midY - env * Math.sin(2 * Math.PI * 24 * t);
      wPts.push([x, y]);
      uPts.push([x, midY - env]);
      lPts.push([x, midY + env]);
    }
    const powerRatio = (mu * mu) / (2 + mu * mu);
    return {
      wavePath: buildPath(wPts),
      envUp: buildPath(uPts),
      envLo: buildPath(lPts),
      sbPct: powerRatio * 100
    };
  }, [mu, midY, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Modulation Index (μ)"
          value={mu}
          min={0}
          max={1.4}
          step={0.05}
          displayValue={mu.toFixed(2)}
          onChange={setMu}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Amplitude Modulation Waveform">
        <line x1={padL} y1={midY} x2={padL + plotW} y2={midY} className="cs-axis" />
        <path d={wavePath} className="cs-curve-primary" />
        <path d={envUp} className={mu > 1 ? 'cs-curve-accent' : 'cs-guide-dashed'} fill="none" />
        <path d={envLo} className={mu > 1 ? 'cs-curve-accent' : 'cs-guide-dashed'} fill="none" />
      </svg>
      <div className="cs-visual-metrics">
        <span>Status: <strong>{mu < 1 ? 'Under-Modulated' : mu === 1 ? 'Critical (Max 33.3% Eff.)' : 'Over-Modulated (Distorted!)'}</strong></span>
        <span>Sideband Power %: <strong>{sbPct.toFixed(1)}%</strong></span>
        <span>Total Power: <strong>Pₜ = Pc(1 + μ²/2)</strong></span>
      </div>
    </div>
  );
}

// Unit 10: Solar PV I-V & P-V Curve Explorer
function SolarPvVisual() {
  const [irradiance, setIrradiance] = useState(1000);
  const [tempC, setTempC] = useState(25);
  const W = 520;
  const H = 205;
  const pad = { l: 42, r: 16, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const { ivPath, pvPath, isc, voc, pMax, vMpp, xMpp, yMpp } = useMemo(() => {
    const iSc = 9.0 * (irradiance / 1000);
    const vOc = clamp(42 - 0.14 * (tempC - 25) + 1.2 * Math.log(Math.max(0.1, irradiance / 1000)), 25, 48);
    const vAxisMax = 50;
    const iAxisMax = 10;
    const pAxisMax = 350;
    const ivPts = [];
    const pvPts = [];
    let bestP = 0;
    let bestV = 0;

    for (let k = 0; k <= 100; k++) {
      const v = (vOc * k) / 100;
      const cur = Math.max(0, iSc * (1 - Math.exp((v - vOc) / 3.6)));
      const p = v * cur;
      if (p > bestP) {
        bestP = p;
        bestV = v;
      }
      const x = pad.l + (v / vAxisMax) * plotW;
      ivPts.push([x, pad.t + (1 - clamp(cur / iAxisMax, 0, 1)) * plotH]);
      pvPts.push([x, pad.t + (1 - clamp(p / pAxisMax, 0, 1)) * plotH]);
    }
    return {
      ivPath: buildPath(ivPts),
      pvPath: buildPath(pvPts),
      isc: iSc,
      voc: vOc,
      pMax: bestP,
      vMpp: bestV,
      xMpp: pad.l + (bestV / vAxisMax) * plotW,
      yMpp: pad.t + (1 - clamp(bestP / pAxisMax, 0, 1)) * plotH
    };
  }, [irradiance, tempC, plotH, plotW]);

  return (
    <div className="cs-visual-body">
      <div className="cs-visual-controls">
        <SliderControl
          label="Solar Irradiance (G)"
          value={irradiance}
          min={200}
          max={1000}
          step={50}
          displayValue={`${irradiance} W/m²`}
          onChange={setIrradiance}
        />
        <SliderControl
          label="Cell Temperature (T)"
          value={tempC}
          min={15}
          max={65}
          step={5}
          displayValue={`${tempC}°C`}
          onChange={setTempC}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="cs-svg-chart" role="img" aria-label="Solar PV I-V and P-V Curve">
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} className="cs-axis" />
        <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} className="cs-axis" />
        <path d={ivPath} className="cs-curve-primary" />
        <path d={pvPath} className="cs-curve-secondary" />
        <circle cx={xMpp} cy={yMpp} r={5} className="cs-dot-accent" />
        <text x={Math.min(W - 95, xMpp + 7)} y={Math.max(pad.t + 12, yMpp - 5)} className="cs-svg-label">MPP ({pMax.toFixed(0)} W)</text>
        <text x={pad.l + 6} y={pad.t + 12} className="cs-svg-muted">I–V (Blue) · P–V (Orange)</text>
        <text x={W / 2} y={H - 6} textAnchor="middle" className="cs-svg-muted">Panel Voltage V (0 – 50 V)</text>
      </svg>
      <div className="cs-visual-metrics">
        <span>Iₛc: <strong>{isc.toFixed(2)} A</strong></span>
        <span>Vₒc: <strong>{voc.toFixed(1)} V</strong></span>
        <span>Pₘₐₓ (MPP): <strong>{pMax.toFixed(0)} W @ {vMpp.toFixed(1)} V</strong></span>
      </div>
    </div>
  );
}

const VISUAL_MAP = {
  1: { title: 'Interactive Series RLC Resonance & Bandwidth Curve', component: RlcResonanceVisual },
  2: { title: 'Interactive B–H Hysteresis Loop (Soft vs Hard Magnetic)', component: BhHysteresisVisual },
  3: { title: 'Interactive Meter Full-Scale Relative Error Explorer', component: MeasurementErrorVisual },
  4: { title: 'Interactive 2nd-Order Step Response (ζ & ωₙ)', component: StepResponseVisual },
  5: { title: 'Interactive Induction Motor Torque–Slip Curve (R₂ Control)', component: InductionTorqueVisual },
  6: { title: 'Interactive Power–Angle Curve & Stability Limit', component: PowerAngleVisual },
  7: { title: 'Interactive Op-Amp Gain & Saturation Transfer Curve', component: OpAmpTransferVisual },
  8: { title: 'Interactive 1φ Thyristor Controlled Rectifier Waveform', component: ThyristorRectifierVisual },
  9: { title: 'Interactive AM Modulation Envelope & Power Efficiency', component: AmModulationVisual },
  10: { title: 'Interactive Solar PV I–V & P–V Curve (MPPT)', component: SolarPvVisual }
};

export default function InteractiveUnitVisuals({ unitNumber }) {
  const entry = VISUAL_MAP[Number(unitNumber)];
  if (!entry) return null;
  const VisualComp = entry.component;
  return (
    <section className="cs-visual-card">
      <div className="cs-visual-header">
        <SlidersHorizontal size={16} />
        <h3>{entry.title}</h3>
      </div>
      <VisualComp />
    </section>
  );
}
