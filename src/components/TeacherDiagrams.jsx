import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Sparkles
} from 'lucide-react';
import { MathInline, MathSymbol } from '../utils/teacherMath';

const TONE_PALETTE = {
  blue: { bg: '#eff6ff', border: '#2563eb', text: '#1e3a8a', badge: '#2563eb', soft: '#dbeafe' },
  green: { bg: '#ecfdf5', border: '#059669', text: '#064e3b', badge: '#059669', soft: '#d1fae5' },
  amber: { bg: '#fffbeb', border: '#d97706', text: '#78350f', badge: '#d97706', soft: '#fef3c7' },
  purple: { bg: '#f5f3ff', border: '#7c3aed', text: '#4c1d95', badge: '#7c3aed', soft: '#ede9fe' },
  rose: { bg: '#fff1f2', border: '#e11d48', text: '#881337', badge: '#e11d48', soft: '#ffe4e6' },
  teal: { bg: '#f0fdfa', border: '#0d9488', text: '#134e4a', badge: '#0d9488', soft: '#ccfbf1' }
};

/**
 * Pill-backed SVG text label so every diagram label is ultra-legible with zero line collisions.
 */
function SvgTag({ x, y, text, color = '#0f172a', bg = '#ffffff', border = '#cbd5e1', anchor = 'middle', fontSize = 11.5, width = null }) {
  const txt = String(text || '');
  const w = width || Math.max(46, Math.round(txt.length * fontSize * 0.62 + 16));
  const h = fontSize + 10;
  const rx = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  const tx = anchor === 'start' ? x + 8 : anchor === 'end' ? x - 8 : x;
  return (
    <g>
      <rect
        x={rx}
        y={y - h / 2}
        width={w}
        height={h}
        rx="6"
        fill={bg}
        stroke={border}
        strokeWidth="1.2"
        fillOpacity="0.96"
      />
      <text
        x={tx}
        y={y + 4}
        textAnchor={anchor}
        fontSize={fontSize}
        fontWeight="700"
        fill={color}
        fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
      >
        {txt}
      </text>
    </g>
  );
}

/**
 * High-contrast, textbook-style SVG schematics for core EEE concepts.
 * Always rendered on a crisp white diagram sheet with solid dark ink & vibrant color coding
 * so text inside diagrams is 100% legible in both light and dark modes.
 */
function TextbookSchematicSvg({ kind }) {
  const W = 600;
  const H = 228;
  const midY = 122;

  const arrowDefs = (
    <defs>
      <marker id="tchrArrBlue" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L0,7 L8,3.5 z" fill="#1d4ed8" />
      </marker>
      <marker id="tchrArrGreen" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L0,7 L8,3.5 z" fill="#047857" />
      </marker>
      <marker id="tchrArrAmber" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L0,7 L8,3.5 z" fill="#b45309" />
      </marker>
      <marker id="tchrArrRose" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L0,7 L8,3.5 z" fill="#be123c" />
      </marker>
      <marker id="tchrArrDark" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L0,6 L7,3 z" fill="#334155" />
      </marker>
    </defs>
  );

  // subtle graph paper background
  const grid = (
    <g opacity="0.4">
      {Array.from({ length: 14 }).map((_, i) => (
        <line key={`vx${i}`} x1={40 * (i + 1)} y1="12" x2={40 * (i + 1)} y2={H - 12} stroke="#e2e8f0" strokeWidth="1" />
      ))}
      {Array.from({ length: 5 }).map((_, i) => (
        <line key={`hy${i}`} x1="16" y1={40 * (i + 1)} x2={W - 16} y2={40 * (i + 1)} stroke="#e2e8f0" strokeWidth="1" />
      ))}
    </g>
  );

  if (kind === 'phase_lead' || kind === 'phase_lag') {
    const isLead = kind === 'phase_lead';
    const shift = isLead ? 0.95 : -0.95;
    const ptsV = [];
    const ptsI = [];
    for (let x = 0; x <= 320; x += 4) {
      const th = (x / 320) * Math.PI * 2.5;
      ptsV.push(`${44 + x},${(midY - Math.sin(th) * 62).toFixed(1)}`);
      ptsI.push(`${44 + x},${(midY - Math.sin(th + shift) * 46).toFixed(1)}`);
    }
    const phX = 485;
    const phY = 128;
    const angleDeg = isLead ? -45 : 45;
    const rad = (angleDeg * Math.PI) / 180;
    const ix = phX + Math.cos(rad) * 66;
    const iy = phY + Math.sin(rad) * 66;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label={isLead ? 'Current leads voltage waveform and phasor' : 'Current lags voltage waveform and phasor'}>
        {arrowDefs}
        {grid}
        {/* Waveform panel */}
        <line x1="44" y1="30" x2="44" y2="200" stroke="#334155" strokeWidth="1.8" markerStart="url(#tchrArrDark)" />
        <line x1="44" y1={midY} x2="378" y2={midY} stroke="#334155" strokeWidth="1.8" markerEnd="url(#tchrArrDark)" />
        <polyline points={ptsV.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="3.2" strokeLinecap="round" />
        <polyline points={ptsI.join(' ')} fill="none" stroke="#059669" strokeWidth="3" strokeDasharray="7 4" strokeLinecap="round" />
        <SvgTag x={115} y={34} text="V (Reference)" color="#1e3a8a" bg="#dbeafe" border="#3b82f6" />
        <SvgTag x={245} y={34} text={isLead ? 'I Leads V by φ' : 'I Lags V by φ'} color="#065f46" bg="#d1fae5" border="#10b981" />
        <SvgTag x={356} y={midY + 24} text="ωt →" color="#334155" bg="#f1f5f9" border="#cbd5e1" fontSize={10.5} />

        {/* Divider */}
        <line x1="392" y1="24" x2="392" y2="204" stroke="#cbd5e1" strokeWidth="1.4" strokeDasharray="5 4" />

        {/* Phasor panel */}
        <SvgTag x={488} y={30} text="Phasor Diagram" color="#4c1d95" bg="#ede9fe" border="#8b5cf6" />
        <circle cx={phX} cy={phY} r="72" fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={phX} y1={phY} x2={phX + 78} y2={phY} stroke="#1d4ed8" strokeWidth="3.4" markerEnd="url(#tchrArrBlue)" />
        <line x1={phX} y1={phY} x2={ix} y2={iy} stroke="#059669" strokeWidth="3.2" markerEnd="url(#tchrArrGreen)" />
        <path
          d={isLead ? `M ${phX + 34} ${phY} A 34 34 0 0 0 ${phX + 24} ${phY - 24}` : `M ${phX + 34} ${phY} A 34 34 0 0 1 ${phX + 24} ${phY + 24}`}
          fill="none"
          stroke="#d97706"
          strokeWidth="2.4"
        />
        <text x={phX + 41} y={isLead ? phY - 12 : phY + 20} fontSize="13" fontWeight="800" fill="#b45309">φ</text>
        <SvgTag x={phX + 58} y={phY + (isLead ? 22 : -22)} text="V (0°)" color="#1e3a8a" bg="#eff6ff" border="#60a5fa" fontSize={10.5} />
        <SvgTag x={ix + (isLead ? -8 : -8)} y={isLead ? iy - 18 : iy + 20} text={isLead ? 'I (+φ)' : 'I (−φ)'} color="#065f46" bg="#ecfdf5" border="#34d399" fontSize={10.5} />
        <text x={phX} y={214} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
          {isLead ? 'Capacitive Load (X_C > X_L)' : 'Inductive Load (X_L > X_C)'}
        </text>
      </svg>
    );
  }

  if (kind === 'impedance_triangle' || kind === 'power_triangle') {
    const isPower = kind === 'power_triangle';
    const ax = 120;
    const ay = 180;
    const bx = 420;
    const by = 180;
    const cx = 420;
    const cy = 54;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label={isPower ? 'AC Power Triangle' : 'Impedance Triangle'}>
        {grid}
        <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} fill={isPower ? 'rgba(13,148,136,0.10)' : 'rgba(37,99,235,0.10)'} stroke="none" />
        {/* Base */}
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth="4" />
        {/* Vertical */}
        <line x1={bx} y1={by} x2={cx} y2={cy} stroke="#e11d48" strokeWidth="4" />
        {/* Hypotenuse */}
        <line x1={ax} y1={ay} x2={cx} y2={cy} stroke="#1d4ed8" strokeWidth="4.2" />
        {/* Right-angle marker */}
        <rect x={bx - 18} y={by - 18} width="18" height="18" fill="none" stroke="#334155" strokeWidth="1.8" />
        {/* Angle arc */}
        <path d={`M ${ax + 54} ${ay} A 54 54 0 0 0 ${ax + 49} ${ay - 21}`} fill="none" stroke="#d97706" strokeWidth="2.6" />
        <text x={ax + 64} y={ay - 12} fontSize="14" fontWeight="800" fill="#b45309">φ</text>
        {/* Side labels */}
        <SvgTag x={(ax + bx) / 2} y={ay + 22} text={isPower ? 'Active Power  P = VI cos φ  (kW)' : 'Resistance  R  (Ω)'} color="#065f46" bg="#d1fae5" border="#10b981" />
        <SvgTag x={bx + 86} y={(by + cy) / 2} text={isPower ? 'Reactive  Q = VI sin φ  (kVAR)' : 'Reactance  X_L − X_C  (Ω)'} color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={10.8} />
        <SvgTag x={238} y={92} text={isPower ? 'Apparent  S = VI  (kVA)' : 'Impedance  Z = √(R² + X²)'} color="#1e3a8a" bg="#dbeafe" border="#2563eb" />
        {/* Bottom-left formula callout */}
        <SvgTag x={115} y={32} text={isPower ? 'cos φ = P / S   ·   S² = P² + Q²' : 'cos φ = R / Z   ·   tan φ = X / R'} color="#4c1d95" bg="#ede9fe" border="#8b5cf6" fontSize={11} />
      </svg>
    );
  }

  if (kind === 'transformer_eq') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Single-phase Transformer Magnetic Core Diagram">
        {arrowDefs}
        {grid}
        {/* Core frame */}
        <rect x="200" y="38" width="200" height="148" rx="10" fill="#e2e8f0" stroke="#475569" strokeWidth="2.4" />
        <rect x="242" y="68" width="116" height="88" rx="5" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
        {/* Magnetic flux loop */}
        <rect x="220" y="53" width="160" height="118" rx="7" fill="none" stroke="#7c3aed" strokeWidth="2.4" strokeDasharray="8 5" />
        <SvgTag x={300} y={50} text="Mutual Flux  Φ_m (Wb)" color="#4c1d95" bg="#ede9fe" border="#7c3aed" fontSize={11} />
        <SvgTag x={300} y={112} text="Iron Core" color="#334155" bg="#f8fafc" border="#cbd5e1" fontSize={11} />
        <SvgTag x={300} y={176} text="V₁/V₂ = N₁/N₂ = I₂/I₁ = K" color="#0f172a" bg="#fef3c7" border="#f59e0b" fontSize={11} />

        {/* Primary winding */}
        {[82, 100, 118, 136].map((yy) => (
          <path key={`p${yy}`} d={`M 186 ${yy} Q 214 ${yy - 6} 214 ${yy + 4} Q 214 ${yy + 14} 186 ${yy + 10}`} fill="none" stroke="#1d4ed8" strokeWidth="3.2" />
        ))}
        <line x1="120" y1="82" x2="186" y2="82" stroke="#1d4ed8" strokeWidth="2.6" markerEnd="url(#tchrArrBlue)" />
        <line x1="120" y1="146" x2="186" y2="146" stroke="#1d4ed8" strokeWidth="2.6" />
        <circle cx="96" cy="114" r="22" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.2" />
        <text x="96" y="119" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1e3a8a">~ V₁</text>
        <SvgTag x={96} y={42} text="Primary (N₁, I₁)" color="#1e3a8a" bg="#dbeafe" border="#3b82f6" />

        {/* Secondary winding */}
        {[82, 100, 118, 136].map((yy) => (
          <path key={`s${yy}`} d={`M 414 ${yy} Q 386 ${yy - 6} 386 ${yy + 4} Q 386 ${yy + 14} 414 ${yy + 10}`} fill="none" stroke="#059669" strokeWidth="3.2" />
        ))}
        <line x1="414" y1="82" x2="480" y2="82" stroke="#059669" strokeWidth="2.6" markerEnd="url(#tchrArrGreen)" />
        <line x1="414" y1="146" x2="480" y2="146" stroke="#059669" strokeWidth="2.6" />
        <rect x="482" y="84" width="60" height="60" rx="8" fill="#d1fae5" stroke="#059669" strokeWidth="2.2" />
        <text x="512" y="118" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#065f46">Load Z</text>
        <SvgTag x={504} y={42} text="Secondary (N₂, I₂)" color="#065f46" bg="#d1fae5" border="#10b981" />
        <SvgTag x={512} y={176} text="V₂ ≈ E₂" color="#065f46" bg="#ecfdf5" border="#34d399" fontSize={10.5} />
      </svg>
    );
  }

  if (kind === 'rlc_series') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Series RLC AC Circuit Diagram">
        {arrowDefs}
        {grid}
        {/* Outer loop wires */}
        <line x1="90" y1="74" x2="155" y2="74" stroke="#334155" strokeWidth="2.6" />
        <line x1="230" y1="74" x2="275" y2="74" stroke="#334155" strokeWidth="2.6" />
        <line x1="365" y1="74" x2="425" y2="74" stroke="#334155" strokeWidth="2.6" />
        <line x1="447" y1="74" x2="520" y2="74" stroke="#334155" strokeWidth="2.6" />
        <line x1="520" y1="74" x2="520" y2="176" stroke="#334155" strokeWidth="2.6" />
        <line x1="90" y1="176" x2="520" y2="176" stroke="#334155" strokeWidth="2.6" />
        <line x1="90" y1="142" x2="90" y2="176" stroke="#334155" strokeWidth="2.6" />
        <line x1="90" y1="74" x2="90" y2="96" stroke="#334155" strokeWidth="2.6" />

        {/* AC Source */}
        <circle cx="90" cy="119" r="23" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.4" />
        <path d="M 78 119 Q 84 108 90 119 T 102 119" fill="none" stroke="#1e3a8a" strokeWidth="2.4" />
        <SvgTag x={90} y={202} text="AC Supply  V∠0°" color="#1e3a8a" bg="#dbeafe" border="#3b82f6" fontSize={10.5} />

        {/* Resistor R */}
        <rect x="155" y="59" width="75" height="30" rx="5" fill="#d1fae5" stroke="#059669" strokeWidth="2.6" />
        <text x="192" y="79" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065f46">R</text>
        <SvgTag x={192} y={36} text="V_R = I·R" color="#065f46" bg="#ecfdf5" border="#10b981" fontSize={10.8} />

        {/* Inductor L */}
        <path d="M 275 74 A 11 11 0 0 1 297 74 A 11 11 0 0 1 319 74 A 11 11 0 0 1 341 74 A 11 11 0 0 1 363 74" fill="none" stroke="#d97706" strokeWidth="3.4" />
        <text x="320" y="103" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#b45309">L  (X_L = ωL)</text>
        <SvgTag x={320} y={36} text="V_L (+90°)" color="#92400e" bg="#fef3c7" border="#f59e0b" fontSize={10.8} />

        {/* Capacitor C */}
        <line x1="425" y1="50" x2="425" y2="98" stroke="#e11d48" strokeWidth="4" />
        <line x1="447" y1="50" x2="447" y2="98" stroke="#e11d48" strokeWidth="4" />
        <text x="436" y="116" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#9f1239">C  (X_C)</text>
        <SvgTag x={436} y={36} text="V_C (−90°)" color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={10.8} />

        {/* Current arrow */}
        <line x1="118" y1="62" x2="148" y2="62" stroke="#7c3aed" strokeWidth="2.4" markerEnd="url(#tchrArrDark)" />
        <text x="132" y="54" textAnchor="middle" fontSize="11" fontWeight="800" fill="#5b21b6">I</text>

        <SvgTag x={316} y={176} text="KVL:  V = √[ V_R² + (V_L − V_C)² ]" color="#0f172a" bg="#f8fafc" border="#64748b" fontSize={11.5} />
      </svg>
    );
  }

  if (kind === 'step_response') {
    const pts = [];
    for (let x = 0; x <= 480; x += 4) {
      const t = x / 72;
      const yVal = 1 - Math.exp(-0.55 * t) * Math.cos(1.85 * t);
      pts.push(`${58 + x},${(178 - yVal * 96).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Underdamped second-order step response">
        {arrowDefs}
        {grid}
        {/* ±2% settling band */}
        <rect x="58" y="76" width="490" height="12" fill="rgba(16,185,129,0.16)" />
        <line x1="58" y1="22" x2="58" y2="188" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
        <line x1="58" y1="178" x2="560" y2="178" stroke="#334155" strokeWidth="1.9" markerEnd="url(#tchrArrDark)" />
        <line x1="58" y1="82" x2="554" y2="82" stroke="#d97706" strokeWidth="1.8" strokeDasharray="7 4" />
        <polyline points={pts.join(' ')} fill="none" stroke="#6d28d9" strokeWidth="3.4" strokeLinecap="round" />
        {/* Peak dot */}
        <circle cx="179" cy="44" r="5" fill="#e11d48" />
        <line x1="179" y1="44" x2="179" y2="178" stroke="#e11d48" strokeWidth="1.4" strokeDasharray="4 4" />
        {/* Rise time dot */}
        <circle cx="120" cy="82" r="4.5" fill="#059669" />
        <line x1="120" y1="82" x2="120" y2="178" stroke="#059669" strokeWidth="1.4" strokeDasharray="4 4" />
        <SvgTag x={215} y={30} text="Peak Overshoot (%M_p)" color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={11} />
        <SvgTag x={436} y={76} text="Steady State = 1.0 (±2% band)" color="#065f46" bg="#d1fae5" border="#10b981" fontSize={10.8} />
        <SvgTag x={120} y={200} text="t_r (Rise)" color="#065f46" bg="#ecfdf5" border="#34d399" fontSize={10.5} />
        <SvgTag x={198} y={200} text="t_p (Peak)" color="#9f1239" bg="#fff1f2" border="#fb7185" fontSize={10.5} />
        <SvgTag x={430} y={200} text="t_s (Settling Time)" color="#1e3a8a" bg="#dbeafe" border="#60a5fa" fontSize={10.5} />
      </svg>
    );
  }

  if (kind === 'resonance') {
    const pts = [];
    for (let x = 0; x <= 480; x += 4) {
      const d = (x - 240) / 56;
      const yVal = 1 / (1 + d * d);
      pts.push(`${58 + x},${(180 - yVal * 124).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Series RLC resonance curve">
        {arrowDefs}
        {grid}
        {/* Bandwidth shaded zone */}
        <rect x="242" y="56" width="112" height="124" fill="rgba(245,158,11,0.12)" />
        <line x1="58" y1="24" x2="58" y2="188" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
        <line x1="58" y1="180" x2="560" y2="180" stroke="#334155" strokeWidth="1.9" markerEnd="url(#tchrArrDark)" />
        {/* Resonant peak line */}
        <line x1="298" y1="50" x2="298" y2="180" stroke="#059669" strokeWidth="2" strokeDasharray="5 4" />
        {/* Half-power line */}
        <line x1="58" y1="92" x2="430" y2="92" stroke="#d97706" strokeWidth="1.8" strokeDasharray="6 4" />
        <polyline points={pts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="298" cy="56" r="5" fill="#059669" />
        <circle cx="242" cy="92" r="4.5" fill="#d97706" />
        <circle cx="354" cy="92" r="4.5" fill="#d97706" />
        <SvgTag x={298} y={32} text="f₀ = 1/(2π√LC)  →  I_max = V/R" color="#065f46" bg="#d1fae5" border="#10b981" fontSize={11} />
        <SvgTag x={135} y={92} text="0.707 · I_max" color="#92400e" bg="#fef3c7" border="#f59e0b" fontSize={10.5} />
        <SvgTag x={298} y={136} text="BW = f₂ − f₁" color="#78350f" bg="#fef3c7" border="#d97706" fontSize={10.8} />
        <SvgTag x={236} y={202} text="f₁" color="#b45309" bg="#fffbeb" border="#fcd34d" fontSize={10.5} />
        <SvgTag x={298} y={202} text="f₀ (X_L = X_C)" color="#065f46" bg="#ecfdf5" border="#34d399" fontSize={10.5} />
        <SvgTag x={360} y={202} text="f₂" color="#b45309" bg="#fffbeb" border="#fcd34d" fontSize={10.5} />
      </svg>
    );
  }

  if (kind === 'bh_loop') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="B-H Hysteresis Loop">
        {arrowDefs}
        {grid}
        <line x1="300" y1="18" x2="300" y2="206" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
        <line x1="88" y1="114" x2="516" y2="114" stroke="#334155" strokeWidth="1.9" markerEnd="url(#tchrArrDark)" />
        <path
          d="M 164 172 C 232 172 270 156 300 66 C 328 46 390 42 436 42 C 368 42 330 62 300 154 C 272 176 212 172 164 172 Z"
          fill="rgba(124, 58, 237, 0.16)"
          stroke="#6d28d9"
          strokeWidth="3.5"
        />
        <circle cx="300" cy="66" r="4.5" fill="#059669" />
        <circle cx="238" cy="114" r="4.5" fill="#e11d48" />
        <circle cx="436" cy="42" r="4.5" fill="#1d4ed8" />
        <SvgTag x={300} y={20} text="+B (Flux Density)" color="#0f172a" bg="#f1f5f9" border="#94a3b8" fontSize={10.5} />
        <SvgTag x={502} y={136} text="+H" color="#0f172a" bg="#f1f5f9" border="#94a3b8" fontSize={10.5} />
        <SvgTag x={386} y={76} text="Retentivity (+B_r)" color="#065f46" bg="#d1fae5" border="#10b981" fontSize={10.5} />
        <SvgTag x={165} y={96} text="Coercivity (−H_c)" color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={10.5} />
        <SvgTag x={464} y={38} text="Saturation" color="#1e3a8a" bg="#dbeafe" border="#3b82f6" fontSize={10.5} />
        <SvgTag x={302} y={198} text="Loop Area = Hysteresis Energy Loss / Cycle" color="#4c1d95" bg="#ede9fe" border="#8b5cf6" fontSize={10.8} />
      </svg>
    );
  }

  if (kind === 'rectifier') {
    const ptsIn = [];
    const ptsOut = [];
    for (let x = 0; x <= 480; x += 4) {
      const th = (x / 480) * Math.PI * 4;
      ptsIn.push(`${58 + x},${(122 - Math.sin(th) * 68).toFixed(1)}`);
      ptsOut.push(`${58 + x},${(122 - Math.abs(Math.sin(th)) * 68).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Full-wave rectified output waveform">
        {arrowDefs}
        {grid}
        <line x1="58" y1="26" x2="58" y2="202" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
        <line x1="58" y1="122" x2="556" y2="122" stroke="#334155" strokeWidth="1.8" markerEnd="url(#tchrArrDark)" />
        <polyline points={ptsIn.join(' ')} fill="none" stroke="#94a3b8" strokeWidth="2.1" strokeDasharray="6 4" />
        <polyline points={ptsOut.join(' ')} fill="none" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="58" y1="78" x2="546" y2="78" stroke="#d97706" strokeWidth="2" strokeDasharray="7 4" />
        <SvgTag x={165} y={32} text="Rectified Output  |V_m sin ωt|" color="#134e4a" bg="#ccfbf1" border="#0d9488" fontSize={11} />
        <SvgTag x={445} y={76} text="V_dc = 2V_m / π ≈ 0.637 V_m" color="#92400e" bg="#fef3c7" border="#f59e0b" fontSize={10.8} />
        <SvgTag x={445} y={172} text="Dashed: Input AC (negative flipped)" color="#475569" bg="#f1f5f9" border="#cbd5e1" fontSize={10.5} />
      </svg>
    );
  }

  if (kind === 'square') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Square and switching pulse waveform">
        {arrowDefs}
        {grid}
        <line x1="58" y1="24" x2="58" y2="202" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
        <line x1="58" y1={midY} x2="556" y2={midY} stroke="#334155" strokeWidth="1.8" markerEnd="url(#tchrArrDark)" />
        <polyline
          points="66,122 66,58 186,58 186,186 306,186 306,58 426,58 426,186 520,186 520,122"
          fill="none"
          stroke="#d97706"
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        <SvgTag x={126} y={40} text="T_ON (+V_m)" color="#065f46" bg="#d1fae5" border="#10b981" fontSize={10.8} />
        <SvgTag x={246} y={204} text="T_OFF (−V_m)" color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={10.8} />
        <line x1="66" y1="28" x2="306" y2="28" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#tchrArrBlue)" />
        <SvgTag x={440} y={36} text="Duty Cycle D = T_ON / T" color="#1e3a8a" bg="#dbeafe" border="#3b82f6" fontSize={10.8} />
      </svg>
    );
  }

  // Default: rich textbook sine wave with key amplitude labels
  const pts = [];
  for (let x = 0; x <= 480; x += 4) {
    const th = (x / 480) * Math.PI * 2;
    pts.push(`${58 + x},${(midY - Math.sin(th) * 68).toFixed(1)}`);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Sinusoidal AC waveform">
      {arrowDefs}
      {grid}
      <line x1="58" y1="26" x2="58" y2="202" stroke="#334155" strokeWidth="1.9" markerStart="url(#tchrArrDark)" />
      <line x1="58" y1={midY} x2="556" y2={midY} stroke="#334155" strokeWidth="1.8" markerEnd="url(#tchrArrDark)" />
      <line x1="58" y1="74" x2="540" y2="74" stroke="#059669" strokeWidth="1.8" strokeDasharray="6 4" />
      <polyline points={pts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="178" cy="54" r="5" fill="#e11d48" />
      <SvgTag x={178} y={32} text="Peak  V_m  (at 90°)" color="#9f1239" bg="#ffe4e6" border="#f43f5e" fontSize={10.8} />
      <SvgTag x={442} y={74} text="RMS = V_m / √2 ≈ 0.707 V_m" color="#065f46" bg="#d1fae5" border="#10b981" fontSize={10.8} />
      <SvgTag x={298} y={144} text="π (180°)" color="#334155" bg="#f1f5f9" border="#cbd5e1" fontSize={10.5} />
      <SvgTag x={534} y={144} text="2π (T)" color="#334155" bg="#f1f5f9" border="#cbd5e1" fontSize={10.5} />
    </svg>
  );
}

export default function TeacherDiagram({ diagram }) {
  const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram?.edges) ? diagram.edges : [];
  const showWave = diagram?.waveformKind && diagram.waveformKind !== 'none' && diagram.type !== 'none';

  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
    setAutoPlay(false);
  }, [diagram?.title, nodes.length]);

  useEffect(() => {
    if (!autoPlay || nodes.length < 2) return undefined;
    const t = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % nodes.length);
    }, 2400);
    return () => window.clearInterval(t);
  }, [autoPlay, nodes.length]);

  if (!diagram || diagram.type === 'none') return null;
  if (!showWave && nodes.length === 0) return null;

  const activeNode = nodes[activeIdx] || null;
  const activePalette = activeNode ? (TONE_PALETTE[activeNode.tone] || TONE_PALETTE.blue) : TONE_PALETTE.blue;

  return (
    <div className={`tchr-diagram-card ${expanded ? 'is-expanded' : ''}`}>
      <div className="tchr-diag-head">
        <div className="tchr-section-label is-purple" style={{ marginBottom: 0 }}>
          <Sparkles size={14} />
          <span>{diagram.title || 'Interactive Visual Diagram'}</span>
        </div>

        <div className="tchr-diag-controls">
          {nodes.length > 1 && (
            <>
              <button
                type="button"
                className="tchr-diag-btn"
                onClick={() => {
                  setAutoPlay(false);
                  setActiveIdx((i) => (i - 1 + nodes.length) % nodes.length);
                }}
                aria-label="Previous step"
                title="Previous concept step"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                className={`tchr-diag-btn ${autoPlay ? 'is-playing' : ''}`}
                onClick={() => setAutoPlay((p) => !p)}
                title={autoPlay ? 'Pause step walkthrough' : 'Auto-step through diagram'}
              >
                {autoPlay ? <Pause size={12} /> : <Play size={12} />}
                <span>{autoPlay ? 'Pause' : 'Step Play'}</span>
              </button>
              <button
                type="button"
                className="tchr-diag-btn"
                onClick={() => {
                  setAutoPlay(false);
                  setActiveIdx((i) => (i + 1) % nodes.length);
                }}
                aria-label="Next step"
                title="Next concept step"
              >
                <ChevronRight size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            className="tchr-diag-btn"
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? 'Shrink diagram' : 'Expand diagram'}
            aria-label={expanded ? 'Shrink diagram' : 'Expand diagram'}
          >
            {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {showWave && (
        <div className="tchr-wave-wrap">
          <TextbookSchematicSvg kind={diagram.waveformKind} />
        </div>
      )}

      {nodes.length > 0 && (
        <>
          <div className={`tchr-diagram-nodes is-${diagram.type === 'comparison' ? 'comparison' : 'flow'}`}>
            {nodes.map((node, idx) => {
              const p = TONE_PALETTE[node.tone] || TONE_PALETTE.blue;
              const isActive = idx === activeIdx;
              return (
                <React.Fragment key={idx}>
                  <button
                    type="button"
                    className={`tchr-dnode ${isActive ? 'is-active' : ''}`}
                    style={{
                      background: p.bg,
                      borderColor: p.border,
                      color: p.text,
                      boxShadow: isActive ? `0 0 0 3px ${p.soft}, 0 6px 14px rgba(15,23,42,0.12)` : undefined
                    }}
                    onClick={() => {
                      setAutoPlay(false);
                      setActiveIdx(idx);
                    }}
                  >
                    <span className="tchr-dnode-num" style={{ background: p.badge }}>
                      {idx + 1}
                    </span>
                    <strong className="tchr-dnode-title">
                      <MathInline text={node.label} />
                    </strong>
                    {node.sublabel && (
                      <span className="tchr-dnode-sub">
                        <MathInline text={node.sublabel} />
                      </span>
                    )}
                    {node.formula && (
                      <span className="tchr-dnode-formula" style={{ borderColor: p.border, color: p.text }}>
                        <MathSymbol symbol={node.formula} />
                      </span>
                    )}
                  </button>
                  {diagram.type !== 'comparison' && idx < nodes.length - 1 && (
                    <div className="tchr-dedge" aria-hidden="true">
                      {edges[idx] ? (
                        <span className="tchr-dedge-lbl">
                          <MathInline text={edges[idx]} />
                        </span>
                      ) : null}
                      <ArrowRight size={18} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {activeNode && (activeNode.detail || activeNode.sublabel) && (
            <div
              className="tchr-diag-spotlight"
              style={{
                background: activePalette.bg,
                borderColor: activePalette.border,
                color: activePalette.text
              }}
            >
              <span className="tchr-diag-spot-num" style={{ background: activePalette.badge }}>
                Step {activeIdx + 1} of {nodes.length}
              </span>
              <div className="tchr-diag-spot-body">
                <strong><MathInline text={activeNode.label} />:</strong>{' '}
                <span><MathInline text={activeNode.detail || activeNode.sublabel} /></span>
              </div>
            </div>
          )}
        </>
      )}

      {diagram.caption && (
        <p className="tchr-diagram-cap">
          <MathInline text={diagram.caption} />
        </p>
      )}
    </div>
  );
}
