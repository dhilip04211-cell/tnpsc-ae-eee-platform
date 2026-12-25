import React from 'react';
import {
  WorkedExampleBoard,
  DcExcitationAnim,
  DcGenCurvesAnim,
  DcBrakingAnim,
  DcTestingAnim,
  TransformerEquivPhasorAnim,
  TransformerAllDayAnim,
  TransformerParallelAnim,
  ThreePhaseClockAnim,
  ScottOpenDeltaAnim,
  InductionCircleAnim,
  InductionSpeedAnim,
  InductionBrakingAnim,
  SinglePhaseTypesAnim,
  SpecialMotorsTrioAnim,
  SyncConstructionAnim,
  SyncDamperHuntingAnim
} from './MachineAnimationsExtra';

/**
 * Live animated SVG engineering diagrams for Unit V (Electrical Machines).
 * Every diagram runs smoothly inside a 16:9 dark blueprint stage (viewBox="0 0 800 450")
 * and freezes cleanly whenever `isPlaying` is false via `.anim-paused`.
 */

function StageBackdrop({ subtitle, badge }) {
  return (
    <>
      <defs>
        <pattern id="bpGrid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148,163,184,0.10)" strokeWidth="1" />
        </pattern>
        <linearGradient id="stageGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0b1526" />
          <stop offset="55%" stopColor="#0f1e36" />
          <stop offset="100%" stopColor="#091220" />
        </linearGradient>
        <linearGradient id="copperGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="fluxGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.2" />
        </linearGradient>
        <marker id="arrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
        </marker>
        <marker id="arrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#fbbf24" />
        </marker>
        <marker id="arrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#4ade80" />
        </marker>
        <marker id="arrowRose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#fb7185" />
        </marker>
      </defs>
      <rect width="800" height="450" fill="url(#stageGlow)" />
      <rect width="800" height="450" fill="url(#bpGrid)" />
      {badge && (
        <g transform="translate(26, 20)">
          <rect width={Math.max(150, badge.length * 7.8 + 26)} height="26" rx="13" fill="rgba(56,189,248,0.14)" stroke="rgba(56,189,248,0.45)" />
          <text x="13" y="17" fill="#7dd3fc" fontSize="11.5" fontWeight="700" letterSpacing="0.06em">
            {badge}
          </text>
        </g>
      )}
      {subtitle && (
        <text x="774" y="38" textAnchor="end" fill="#94a3b8" fontSize="12" fontWeight="600">
          {subtitle}
        </text>
      )}
    </>
  );
}

/* 1. DC Construction, Lap vs Wave, EMF & Solved */
function DcConstructionAnim({ props }) {
  const mode = props?.mode || 'overview';
  return (
    <>
      <StageBackdrop
        badge={mode === 'winding' ? 'LAP vs WAVE WINDING' : mode === 'emf' ? 'EMF & TORQUE' : mode === 'solved' ? 'SOLVED: LAP vs WAVE' : 'DC MACHINE CROSS-SECTION'}
        subtitle="Internal Armature = AC → Commutator = DC"
      />
      {/* Left: Rotating DC Machine */}
      <g transform="translate(245, 232)">
        {/* Outer Yoke */}
        <circle r="152" fill="#172554" stroke="#475569" strokeWidth="14" />
        <text y="-164" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">YOKE (Magnetic Return Path)</text>
        {/* N & S Poles */}
        <path d="M -138 -56 L -90 -44 Q -80 0 -90 44 L -138 56 Z" fill="#dc2626" opacity="0.88" />
        <text x="-116" y="6" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">N</text>
        <path d="M 138 -56 L 90 -44 Q 80 0 90 44 L 138 56 Z" fill="#2563eb" opacity="0.88" />
        <text x="116" y="6" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">S</text>
        {/* Animated Main Flux Lines */}
        <g className="anim-flux-flow">
          <line x1="-82" y1="-26" x2="82" y2="-26" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="8 6" markerEnd="url(#arrowCyan)" />
          <line x1="-84" y1="0" x2="84" y2="0" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="8 6" markerEnd="url(#arrowCyan)" />
          <line x1="-82" y1="26" x2="82" y2="26" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="8 6" markerEnd="url(#arrowCyan)" />
        </g>
        {/* Rotating Armature Core */}
        <g className="anim-spin-slow">
          <circle r="68" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <g key={deg} transform={`rotate(${deg})`}>
              <circle cx="52" cy="0" r="8" fill={deg < 180 ? '#f59e0b' : '#22d3ee'} stroke="#0f172a" strokeWidth="1.5" />
              <text x="52" y="4" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="900">
                {deg < 180 ? '•' : '×'}
              </text>
            </g>
          ))}
          {/* Commutator */}
          <circle r="27" fill="url(#copperGrad)" stroke="#0f172a" strokeWidth="2" />
          <line x1="-27" y1="0" x2="27" y2="0" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="0" y1="-27" x2="0" y2="27" stroke="#0f172a" strokeWidth="2.5" />
          <circle r="10" fill="#334155" />
        </g>
        {/* Carbon Brushes (stationary) */}
        <rect x="-40" y="-9" width="14" height="18" rx="2" fill="#e2e8f0" />
        <rect x="26" y="-9" width="14" height="18" rx="2" fill="#e2e8f0" />
        <text x="-52" y="-16" textAnchor="end" fill="#e2e8f0" fontSize="10.5" fontWeight="700">Brush (+)</text>
        <text x="52" y="-16" textAnchor="start" fill="#e2e8f0" fontSize="10.5" fontWeight="700">Brush (−)</text>
        <text y="176" textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="700">Laminated Armature + Copper Commutator</text>
      </g>

      {/* Right Info Panel */}
      <g transform="translate(465, 86)">
        <rect width="305" height="295" rx="14" fill="rgba(15,23,42,0.78)" stroke="rgba(148,163,184,0.28)" />
        {mode === 'winding' || mode === 'solved' ? (
          <>
            <text x="20" y="34" fill="#fbbf24" fontSize="14" fontWeight="800">
              {mode === 'solved' ? '4-Pole, Z=600, Φ=20 mWb, 1000 rpm' : 'Parallel Paths Comparison'}
            </text>
            {/* Lap card */}
            <rect x="18" y="52" width="269" height="102" rx="10" fill="rgba(56,189,248,0.10)" stroke="rgba(56,189,248,0.35)" />
            <text x="32" y="76" fill="#38bdf8" fontSize="13.5" fontWeight="800">LAP WINDING  →  A = P (= 4)</text>
            <text x="32" y="99" fill="#e2e8f0" fontSize="12">• Low Voltage, High Current (Welding)</text>
            <text x="32" y="119" fill="#e2e8f0" fontSize="12">• Uses EQUALIZER RINGS</text>
            {mode === 'solved' && (
              <text x="32" y="142" fill="#4ade80" fontSize="13.5" fontWeight="800">E = (0.02×600×1000×4)/(60×4) = 200 V</text>
            )}
            {/* Wave card */}
            <rect x="18" y="168" width="269" height="102" rx="10" fill="rgba(251,191,36,0.10)" stroke="rgba(251,191,36,0.35)" />
            <text x="32" y="192" fill="#fbbf24" fontSize="13.5" fontWeight="800">WAVE WINDING  →  A = 2 (Fixed!)</text>
            <text x="32" y="215" fill="#e2e8f0" fontSize="12">• High Voltage, Low Current</text>
            <text x="32" y="235" fill="#e2e8f0" fontSize="12">• Uses DUMMY COILS (mech. balance)</text>
            {mode === 'solved' && (
              <text x="32" y="258" fill="#4ade80" fontSize="13.5" fontWeight="800">E = (0.02×600×1000×4)/(60×2) = 400 V (2×)</text>
            )}
          </>
        ) : (
          <>
            <text x="20" y="34" fill="#38bdf8" fontSize="14" fontWeight="800">Internal AC → External DC</text>
            {/* AC Wave */}
            <text x="20" y="64" fill="#94a3b8" fontSize="11.5">Inside Armature (f = PN/120 Hz):</text>
            <path className="anim-wave-shift" d="M 22 96 Q 48 64 74 96 T 126 96 T 178 96 T 230 96 T 282 96" fill="none" stroke="#fb7185" strokeWidth="3" />
            <line x1="20" y1="96" x2="284" y2="96" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
            {/* Rectified DC Wave */}
            <text x="20" y="138" fill="#94a3b8" fontSize="11.5">After Commutator + Brushes (DC Output):</text>
            <path className="anim-wave-shift" d="M 22 174 Q 48 140 74 174 Q 100 140 126 174 Q 152 140 178 174 Q 204 140 230 174 Q 256 140 282 174" fill="none" stroke="#4ade80" strokeWidth="3" />
            <line x1="20" y1="174" x2="284" y2="174" stroke="#475569" strokeWidth="1" />
            {/* Formulas */}
            <rect x="18" y="198" width="269" height="78" rx="10" fill="rgba(56,189,248,0.09)" stroke="rgba(56,189,248,0.3)" />
            <text x="32" y="224" fill="#e2e8f0" fontSize="13.5" fontWeight="700">EMF:  E = (Φ · Z · N · P) / (60 · A)</text>
            <text x="32" y="250" fill="#fbbf24" fontSize="13.5" fontWeight="700">Torque: Ta = 0.159 (Φ · Z · Ia · P) / A</text>
            <text x="32" y="269" fill="#94a3b8" fontSize="11">Power Link: Pm = Eb · Ia = ω · Ta</text>
          </>
        )}
      </g>
    </>
  );
}

/* 2. DC Armature Reaction & Interpoles */
function DcArmatureReactionAnim({ props }) {
  const isInterpoles = props?.mode === 'interpoles';
  return (
    <>
      <StageBackdrop
        badge={isInterpoles ? 'COMMUTATION & INTERPOLES' : 'ARMATURE REACTION & MNA SHIFT'}
        subtitle="Gen: MNA Forward | Motor: MNA Backward"
      />
      <g transform="translate(260, 232)">
        {/* N & S Poles */}
        <path d="M -170 -65 L -110 -52 L -110 52 L -170 65 Z" fill="#dc2626" opacity="0.85" />
        <text x="-140" y="7" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800">N</text>
        <path d="M 170 -65 L 110 -52 L 110 52 L 170 65 Z" fill="#2563eb" opacity="0.85" />
        <text x="140" y="7" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800">S</text>

        {/* GNA (Vertical Reference) */}
        <line x1="0" y1="-155" x2="0" y2="155" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="6 6" />
        <text x="0" y="-164" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">GNA (Fixed)</text>

        {/* Animated MNA Shift */}
        <g className={isInterpoles ? '' : 'anim-mna-shift'}>
          <line x1="0" y1="-145" x2="0" y2="145" stroke={isInterpoles ? '#4ade80' : '#fbbf24'} strokeWidth="3" />
          <text x="12" y="-130" fill={isInterpoles ? '#4ade80' : '#fbbf24'} fontSize="12" fontWeight="800">
            {isInterpoles ? 'MNA Locked (Spark-Free!)' : 'MNA Shifted (θm)'}
          </text>
        </g>

        {/* Interpoles */}
        {isInterpoles && (
          <>
            <rect x="-18" y="-128" width="36" height="32" rx="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
            <text x="0" y="-108" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="900">n</text>
            <rect x="-18" y="96" width="36" height="32" rx="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
            <text x="0" y="116" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="900">s</text>
          </>
        )}

        {/* Distorted flux curves */}
        <g className="anim-flux-flow">
          <path d="M -108 -34 Q 0 -64 108 -18" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeDasharray="7 5" markerEnd="url(#arrowCyan)" />
          <path d="M -108 0 Q 0 -16 108 16" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeDasharray="7 5" markerEnd="url(#arrowCyan)" />
          <path d="M -108 34 Q 0 18 108 42" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeDasharray="7 5" markerEnd="url(#arrowCyan)" />
        </g>

        {/* Armature Circle */}
        <circle r="64" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
        <text y="-4" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">Armature</text>
        <text y="14" textAnchor="middle" fill="#38bdf8" fontSize="11">Rotation ↻</text>
      </g>

      {/* Right Summary Box */}
      <g transform="translate(475, 92)">
        <rect width="295" height="282" rx="14" fill="rgba(15,23,42,0.78)" stroke="rgba(148,163,184,0.28)" />
        {isInterpoles ? (
          <>
            <text x="20" y="34" fill="#4ade80" fontSize="14.5" fontWeight="800">Interpole Polarity Rule</text>
            <text x="20" y="64" fill="#e2e8f0" fontSize="12.5">Connected ALWAYS in SERIES</text>
            <text x="20" y="84" fill="#94a3b8" fontSize="11.5">with armature → works at ALL loads!</text>
            <rect x="20" y="106" width="255" height="62" rx="9" fill="rgba(56,189,248,0.12)" stroke="rgba(56,189,248,0.35)" />
            <text x="34" y="131" fill="#38bdf8" fontSize="13" fontWeight="800">GENERATOR</text>
            <text x="34" y="152" fill="#e2e8f0" fontSize="12">Same as NEXT main pole ahead</text>
            <rect x="20" y="182" width="255" height="62" rx="9" fill="rgba(251,191,36,0.12)" stroke="rgba(251,191,36,0.35)" />
            <text x="34" y="207" fill="#fbbf24" fontSize="13" fontWeight="800">MOTOR</text>
            <text x="34" y="228" fill="#e2e8f0" fontSize="12">Same as PREVIOUS main pole behind</text>
            <text x="20" y="266" fill="#fb7185" fontSize="11.5" fontWeight="700">Reactance V: er = L · (2Ic / Tc)</text>
          </>
        ) : (
          <>
            <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">Two Armature Reaction Effects</text>
            <rect x="20" y="54" width="255" height="64" rx="9" fill="rgba(56,189,248,0.12)" />
            <text x="34" y="79" fill="#38bdf8" fontSize="13" fontWeight="800">1. Cross-Magnetizing</text>
            <text x="34" y="100" fill="#e2e8f0" fontSize="12">Distorts main flux & shifts MNA</text>
            <rect x="20" y="130" width="255" height="64" rx="9" fill="rgba(251,113,133,0.12)" />
            <text x="34" y="155" fill="#fb7185" fontSize="13" fontWeight="800">2. Demagnetizing</text>
            <text x="34" y="176" fill="#e2e8f0" fontSize="12">Reduces total net flux per pole</text>
            <text x="20" y="222" fill="#4ade80" fontSize="12.5" fontWeight="800">Fix: Compensating Windings</text>
            <text x="20" y="242" fill="#cbd5e1" fontSize="11.5">In pole-face slots, in SERIES</text>
            <text x="20" y="260" fill="#cbd5e1" fontSize="11.5">with armature (heavy-duty motors)</text>
          </>
        )}
      </g>
    </>
  );
}

/* 3. DC Motor & Generator Characteristics + Max Power */
function DcCharacteristicsAnim({ props }) {
  const mode = props?.mode || 'motor_curves';
  return (
    <>
      <StageBackdrop
        badge={mode === 'max_power' || mode === 'solved' ? 'MAX POWER: Eb = V/2 (2026 Q194)' : mode === 'buildup' ? 'GENERATOR BUILD-UP (Rf < Rc)' : 'DC CHARACTERISTICS CURVES'}
        subtitle="Shunt: T ∝ Ia  |  Series: T ∝ Ia² (No-Load DANGER!)"
      />
      {/* Left animated graph */}
      <g transform="translate(65, 85)">
        <rect width="390" height="295" rx="12" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
        {/* Axes */}
        <line x1="56" y1="245" x2="360" y2="245" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrowCyan)" />
        <line x1="56" y1="245" x2="56" y2="34" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrowCyan)" />
        {mode === 'max_power' || mode === 'solved' ? (
          <>
            <text x="210" y="274" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">Armature Current (Ia)</text>
            <text x="24" y="140" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700" transform="rotate(-90 24 140)">Mech. Power (Pm)</text>
            {/* Parabola Pm = V Ia - Ia^2 Ra */}
            <path className="anim-draw-line" d="M 56 245 Q 204 -30 348 245" fill="none" stroke="#4ade80" strokeWidth="4" />
            <line x1="202" y1="108" x2="202" y2="245" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 5" />
            <circle className="anim-pulse-dot" cx="202" cy="108" r="7" fill="#fbbf24" />
            <text x="202" y="88" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="800">Pm,max = V² / 4Ra</text>
            <text x="202" y="262" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="700">Ia = V / 2Ra</text>
            <text x="295" y="142" fill="#fb7185" fontSize="11.5" fontWeight="700">η &lt; 50% at peak!</text>
          </>
        ) : (
          <>
            <text x="210" y="274" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">Armature Current (Ia)</text>
            <text x="24" y="140" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700" transform="rotate(-90 24 140)">Torque (T) & Speed (N)</text>
            {/* Series T ∝ Ia^2 */}
            <path className="anim-draw-line" d="M 56 245 Q 190 230 320 55" fill="none" stroke="#fbbf24" strokeWidth="3.5" />
            <text x="256" y="64" fill="#fbbf24" fontSize="12" fontWeight="800">Series T ∝ Ia²</text>
            {/* Shunt T ∝ Ia */}
            <path className="anim-draw-line" d="M 56 245 L 335 128" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
            <text x="275" y="122" fill="#38bdf8" fontSize="12" fontWeight="800">Shunt T ∝ Ia</text>
            {/* Series Speed runaway curve */}
            <path className="anim-draw-line" d="M 80 42 Q 112 180 340 218" fill="none" stroke="#fb7185" strokeWidth="2.8" strokeDasharray="6 4" />
            <text x="90" y="54" fill="#fb7185" fontSize="11.5" fontWeight="800">N → ∞ at No-Load!</text>
          </>
        )}
      </g>
      {/* Right summary card */}
      <g transform="translate(480, 85)">
        <rect width="285" height="295" rx="14" fill="rgba(15,23,42,0.78)" stroke="rgba(148,163,184,0.28)" />
        {mode === 'solved' ? (
          <>
            <text x="20" y="38" fill="#4ade80" fontSize="15" fontWeight="800">Solved: 220 V, Ra = 0.5 Ω</text>
            <text x="20" y="78" fill="#e2e8f0" fontSize="13">1. Eb = V / 2 = 220 / 2</text>
            <text x="36" y="102" fill="#fbbf24" fontSize="16" fontWeight="800">Eb = 110 V</text>
            <text x="20" y="142" fill="#e2e8f0" fontSize="13">2. Ia = (220 − 110) / 0.5</text>
            <text x="36" y="166" fill="#38bdf8" fontSize="16" fontWeight="800">Ia = 220 A</text>
            <text x="20" y="206" fill="#e2e8f0" fontSize="13">3. Pm,max = Eb × Ia = V²/4Ra</text>
            <text x="36" y="236" fill="#4ade80" fontSize="19" fontWeight="900">24.2 kW</text>
          </>
        ) : (
          <>
            <text x="20" y="36" fill="#38bdf8" fontSize="14.5" fontWeight="800">Key Rules & Warnings</text>
            <text x="20" y="68" fill="#fbbf24" fontSize="12.5" fontWeight="700">• Build-Up: Rf &lt; Rc  &amp;  N &gt; Nc</text>
            <text x="20" y="96" fill="#e2e8f0" fontSize="12.5">• Residual flux + right polarity</text>
            <text x="20" y="128" fill="#4ade80" fontSize="12.5" fontWeight="700">• Parallel Series/Compound:</text>
            <text x="32" y="149" fill="#cbd5e1" fontSize="12">Needs EQUALIZER BAR!</text>
            <text x="20" y="182" fill="#38bdf8" fontSize="12.5" fontWeight="700">• Cumulative Compound:</text>
            <text x="32" y="203" fill="#cbd5e1" fontSize="12">High torque + safe no-load speed</text>
            <text x="20" y="236" fill="#fb7185" fontSize="12.5" fontWeight="800">⚠ Series Motor: NEVER no-load!</text>
            <text x="20" y="264" fill="#fbbf24" fontSize="12" fontWeight="700">★ Max Power: Eb = V/2 (2026 Q194)</text>
          </>
        )}
      </g>
    </>
  );
}

/* 4. DC Starters, Speed Control, Braking & Testing */
function DcStarterSpeedAnim({ props }) {
  const mode = props?.mode || 'starter';
  return (
    <>
      <StageBackdrop
        badge={mode === 'speed_control' ? 'CONSTANT TORQUE vs POWER' : mode === 'braking' ? 'REGEN · DYNAMIC · PLUGGING' : mode === 'testing' ? 'SWINBURNE vs HOPKINSON' : '3-POINT vs 4-POINT STARTER'}
        subtitle="At N = 0, Eb = 0 → Starting Resistor Limits Ia"
      />
      {mode === 'speed_control' ? (
        <g transform="translate(80, 92)">
          <rect width="640" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
          <line x1="65" y1="230" x2="585" y2="230" stroke="#94a3b8" strokeWidth="2" />
          <line x1="65" y1="230" x2="65" y2="38" stroke="#94a3b8" strokeWidth="2" />
          {/* Base Speed Line */}
          <line x1="310" y1="42" x2="310" y2="230" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" />
          <text x="310" y="252" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="800">Base Speed (Nb)</text>
          {/* Left Region Shading */}
          <rect x="66" y="42" width="243" height="187" fill="rgba(56,189,248,0.08)" />
          <text x="187" y="64" textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="800">Armature V Control</text>
          <text x="187" y="82" textAnchor="middle" fill="#94a3b8" fontSize="11.5">(CONSTANT TORQUE)</text>
          {/* Right Region Shading */}
          <rect x="311" y="42" width="270" height="187" fill="rgba(74,222,128,0.08)" />
          <text x="446" y="64" textAnchor="middle" fill="#4ade80" fontSize="13" fontWeight="800">Field Flux Control</text>
          <text x="446" y="82" textAnchor="middle" fill="#94a3b8" fontSize="11.5">(CONSTANT POWER)</text>
          {/* Torque curve */}
          <path className="anim-draw-line" d="M 65 110 L 310 110 Q 410 115 570 175" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <text x="145" y="102" fill="#38bdf8" fontSize="12" fontWeight="700">Torque = Const</text>
          {/* Power curve */}
          <path className="anim-draw-line" d="M 65 228 L 310 128 L 570 128" fill="none" stroke="#4ade80" strokeWidth="4" />
          <text x="445" y="118" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="700">Power = Const</text>
        </g>
      ) : (
        <g transform="translate(60, 92)">
          <rect width="335" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
          {/* Animated starter resistors */}
          <text x="167" y="34" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="800">Step-by-Step Resistance Cut-Out</text>
          {[0, 1, 2, 3, 4].map(i => (
            <rect key={i} x={48 + i * 48} y="92" width="38" height="26" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          ))}
          <text x="167" y="140" textAnchor="middle" fill="#94a3b8" fontSize="11">R1 → R2 → R3 → R4 → R5 (Run)</text>
          {/* Moving contact arm */}
          <g transform="translate(55, 222)">
            <g className="anim-starter-arm">
              <line x1="0" y1="0" x2="215" y2="-100" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />
              <circle cx="215" cy="-100" r="8" fill="#4ade80" />
            </g>
            <circle r="10" fill="#cbd5e1" />
          </g>
          <text x="167" y="260" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="700">3-Pt: NVC in Field | 4-Pt: NVC Separate</text>

          {/* Right comparison boxes */}
          <g transform="translate(360, 0)">
            <rect width="320" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
            <text x="20" y="34" fill="#38bdf8" fontSize="14" fontWeight="800">Braking & Testing Cheat Sheet</text>
            <rect x="18" y="50" width="284" height="58" rx="8" fill="rgba(74,222,128,0.12)" />
            <text x="30" y="73" fill="#4ade80" fontSize="12.5" fontWeight="800">Regenerative Braking: Eb &gt; V</text>
            <text x="30" y="93" fill="#cbd5e1" fontSize="11.5">Energy returns to supply (most efficient)</text>
            <rect x="18" y="118" width="284" height="58" rx="8" fill="rgba(251,113,133,0.12)" />
            <text x="30" y="141" fill="#fb7185" fontSize="12.5" fontWeight="800">Plugging: V + Eb ≈ 2V (Fastest!)</text>
            <text x="30" y="161" fill="#cbd5e1" fontSize="11.5">Highest heat loss; needs extra resistor</text>
            <rect x="18" y="186" width="284" height="78" rx="8" fill="rgba(251,191,36,0.11)" />
            <text x="30" y="210" fill="#fbbf24" fontSize="12.5" fontWeight="800">Swinburne Test (No-Load)</text>
            <text x="30" y="230" fill="#e2e8f0" fontSize="11.5">✘ CANNOT test DC Series motor!</text>
            <text x="30" y="249" fill="#4ade80" fontSize="11.5">✔ Hopkinson: Full-load temp rise (2 units)</text>
          </g>
        </g>
      )}
    </>
  );
}

/* 5. Transformer Core, OC/SC & Sumpner Test */
function TransformerCoreAnim({ props }) {
  const mode = props?.mode || 'flux';
  return (
    <>
      <StageBackdrop
        badge={mode === 'oc_sc' ? 'OC (LV, Pi) vs SC (HV, Pcu,FL)' : mode === 'sumpner' ? 'SUMPNER BACK-TO-BACK (2026 Q195)' : 'TRANSFORMER FLUX & EMF'}
        subtitle="E = 4.44 f N Φm  |  NEVER connect to DC!"
      />
      {/* Transformer Core */}
      <g transform="translate(88, 108)">
        <rect x="0" y="0" width="330" height="236" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="14" />
        <rect x="64" y="46" width="202" height="144" rx="8" fill="#0b1526" stroke="#475569" strokeWidth="3" />
        {/* Animated AC Flux Loop */}
        <rect className="anim-flux-loop" x="32" y="23" width="266" height="190" rx="10" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="16 10" />
        <text x="165" y="114" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="800">AC Flux Φ(t)</text>
        <text x="165" y="135" textAnchor="middle" fill="#94a3b8" fontSize="11.5">CRGO Laminations</text>
        {/* Primary Winding */}
        {[0, 1, 2, 3, 4].map(i => (
          <rect key={`p-${i}`} x="-16" y={54 + i * 26} width="36" height="14" rx="7" fill="url(#copperGrad)" stroke="#0f172a" />
        ))}
        <text x="-28" y="124" textAnchor="end" fill="#fbbf24" fontSize="13" fontWeight="800">N1</text>
        <text x="-28" y="142" textAnchor="end" fill="#94a3b8" fontSize="11">V1, I1</text>
        {/* Secondary Winding */}
        {[0, 1, 2].map(i => (
          <rect key={`s-${i}`} x="310" y={78 + i * 32} width="36" height="16" rx="8" fill="url(#copperGrad)" stroke="#0f172a" />
        ))}
        <text x="358" y="124" fill="#4ade80" fontSize="13" fontWeight="800">N2</text>
        <text x="358" y="142" fill="#94a3b8" fontSize="11">V2, I2</text>
      </g>

      {/* Right Panel */}
      <g transform="translate(490, 92)">
        <rect width="280" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        {mode === 'oc_sc' ? (
          <>
            <text x="20" y="34" fill="#38bdf8" fontSize="14.5" fontWeight="800">OC vs SC Quick Hook</text>
            <rect x="18" y="54" width="244" height="92" rx="10" fill="rgba(56,189,248,0.12)" />
            <text x="32" y="79" fill="#38bdf8" fontSize="13.5" fontWeight="800">OC Test  (O-L-V-C)</text>
            <text x="32" y="101" fill="#e2e8f0" fontSize="12">• LV side, Rated Voltage</text>
            <text x="32" y="121" fill="#e2e8f0" fontSize="12">• Finds Core Loss Pi, R0, X0</text>
            <text x="32" y="138" fill="#fbbf24" fontSize="11">Uses LPF Wattmeter!</text>
            <rect x="18" y="160" width="244" height="96" rx="10" fill="rgba(251,191,36,0.12)" />
            <text x="32" y="185" fill="#fbbf24" fontSize="13.5" fontWeight="800">SC Test  (S-H-I-Cu)</text>
            <text x="32" y="207" fill="#e2e8f0" fontSize="12">• HV side, Rated Current (5–10% V)</text>
            <text x="32" y="227" fill="#e2e8f0" fontSize="12">• Finds Full-Load Pcu,FL</text>
            <text x="32" y="245" fill="#e2e8f0" fontSize="12">• Finds Req, Xeq</text>
          </>
        ) : (
          <>
            <text x="20" y="34" fill="#fbbf24" fontSize="14" fontWeight="800">Key Protection & Facts</text>
            <text x="20" y="66" fill="#4ade80" fontSize="12.5" fontWeight="700">• Silica Gel Breather:</text>
            <text x="34" y="86" fill="#e2e8f0" fontSize="12">Dry = BLUE → Moist = PINK</text>
            <text x="20" y="118" fill="#38bdf8" fontSize="12.5" fontWeight="700">• Buchholz Relay:</text>
            <text x="34" y="138" fill="#e2e8f0" fontSize="12">Gas relay: Tank ↔ Conservator</text>
            <text x="20" y="170" fill="#fbbf24" fontSize="12.5" fontWeight="700">• Sumpner Test (2026 Q195):</text>
            <text x="34" y="190" fill="#e2e8f0" fontSize="12">2 identical units → Full-load</text>
            <text x="34" y="208" fill="#e2e8f0" fontSize="12">temp rise at small power draw!</text>
            <text x="20" y="244" fill="#fb7185" fontSize="12.5" fontWeight="800">Z2′ = (N1/N2)² · Z2  (a² rule!)</text>
          </>
        )}
      </g>
    </>
  );
}

/* 6. Transformer Efficiency, All-Day & VR */
function TransformerEffVrAnim({ props }) {
  const mode = props?.mode || 'efficiency';
  return (
    <>
      <StageBackdrop
        badge={mode === 'vr' ? 'VOLTAGE REGULATION: LAG vs LEAD' : mode === 'allday' ? 'ALL-DAY EFFICIENCY (2026 Q196)' : 'MAX EFFICIENCY: x = √(Pi/Pcu,FL)'}
        subtitle="Distribution Tx: Low Pi, Peak at 50–60% Load"
      />
      <g transform="translate(65, 88)">
        <rect width="390" height="292" rx="12" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
        <line x1="56" y1="238" x2="358" y2="238" stroke="#94a3b8" strokeWidth="2" />
        <line x1="56" y1="238" x2="56" y2="34" stroke="#94a3b8" strokeWidth="2" />
        {mode === 'vr' ? (
          <>
            <line x1="56" y1="184" x2="358" y2="184" stroke="#475569" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x="48" y="188" textAnchor="end" fill="#94a3b8" fontSize="10.5">0%</text>
            <path className="anim-draw-line" d="M 60 112 Q 145 48 220 120 Q 290 184 352 218" fill="none" stroke="#38bdf8" strokeWidth="4" />
            <circle className="anim-pulse-dot" cx="145" cy="80" r="6" fill="#fb7185" />
            <text x="145" y="64" textAnchor="middle" fill="#fb7185" fontSize="12" fontWeight="800">Max VR (Lag): tanφ=X/R</text>
            <circle className="anim-pulse-dot" cx="290" cy="184" r="6" fill="#4ade80" />
            <text x="290" y="166" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">Zero VR (Lead)</text>
            <text x="206" y="266" textAnchor="middle" fill="#cbd5e1" fontSize="12">Lag PF  ←  UPF  →  Lead PF</text>
          </>
        ) : (
          <>
            <path className="anim-draw-line" d="M 56 238 Q 92 48 232 54 Q 320 62 356 122" fill="none" stroke="#4ade80" strokeWidth="4" />
            <line x1="204" y1="53" x2="204" y2="238" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" />
            <circle className="anim-pulse-dot" cx="204" cy="53" r="6" fill="#fbbf24" />
            <text x="204" y="40" textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="800">η max (x²Pcu = Pi)</text>
            <text x="204" y="262" textAnchor="middle" fill="#cbd5e1" fontSize="12">Load Fraction (x)</text>
            <text x="26" y="138" textAnchor="middle" fill="#cbd5e1" fontSize="12" transform="rotate(-90 26 138)">Efficiency (η %)</text>
          </>
        )}
      </g>
      <g transform="translate(480, 88)">
        <rect width="285" height="292" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">2024–2026 Exam Locks</text>
        <text x="20" y="68" fill="#4ade80" fontSize="12.5" fontWeight="700">• Solved (2024 Q152):</text>
        <text x="32" y="90" fill="#e2e8f0" fontSize="12">100 kVA, Pi=900, Pcu=1600</text>
        <text x="32" y="110" fill="#fbbf24" fontSize="13.5" fontWeight="800">Smaxη = 100√(9/16) = 75 kVA</text>
        <text x="20" y="146" fill="#38bdf8" fontSize="12.5" fontWeight="700">• All-Day η (2026 Q196):</text>
        <text x="32" y="166" fill="#e2e8f0" fontSize="12">24h kWh basis; depends on</text>
        <text x="32" y="184" fill="#e2e8f0" fontSize="12">AMOUNT + DURATION of load</text>
        <text x="20" y="218" fill="#fb7185" fontSize="12.5" fontWeight="700">• Parallel Operation:</text>
        <text x="32" y="238" fill="#e2e8f0" fontSize="12">Same polarity, V-ratio, phase</text>
        <text x="32" y="256" fill="#e2e8f0" fontSize="12">seq &amp; vector group (0° shift)</text>
      </g>
    </>
  );
}

/* 7. Three-Phase, Open-Delta, Scott & Autotransformer */
function ThreePhaseAutoAnim({ props }) {
  const mode = props?.mode || 'autotransformer';
  return (
    <>
      <StageBackdrop
        badge={mode === 'open_delta' ? 'OPEN-DELTA (57.7%) & SCOTT' : mode === 'vector_groups' ? '3φ VECTOR GROUPS (30°/hr)' : 'AUTOTRANSFORMER (AE 2026 Q199)'}
        subtitle="Conductive = K·P  |  Inductive = (1−K)·P"
      />
      <g transform="translate(62, 92)">
        {/* Power Split Visual for Autotransformer */}
        <rect width="676" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        {/* Left: Open-Delta Triangle */}
        <g transform="translate(155, 148)">
          <polygon points="0,-82 -86,62 86,62" fill="none" stroke="rgba(148,163,184,0.3)" strokeWidth="3" strokeDasharray="6 6" />
          <line x1="0" y1="-82" x2="-86" y2="62" stroke="#38bdf8" strokeWidth="5" />
          <line x1="0" y1="-82" x2="86" y2="62" stroke="#38bdf8" strokeWidth="5" />
          <text x="0" y="84" textAnchor="middle" fill="#fb7185" fontSize="11.5" fontWeight="700">1 Unit Removed (V–V)</text>
          <text x="0" y="-96" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="800">Open-Delta = 57.7%</text>
          <text x="0" y="14" textAnchor="middle" fill="#4ade80" fontSize="15" fontWeight="900">1 / √3</text>
          <text x="0" y="34" textAnchor="middle" fill="#cbd5e1" fontSize="11.5">Each unit: 86.6%</text>
        </g>

        <line x1="312" y1="28" x2="312" y2="254" stroke="rgba(148,163,184,0.22)" />

        {/* Right: Autotransformer Conductive + Inductive Split Bar */}
        <g transform="translate(344, 42)">
          <text x="0" y="0" fill="#fbbf24" fontSize="14.5" fontWeight="800">Autotransformer (220/200 V)</text>
          <text x="0" y="24" fill="#cbd5e1" fontSize="12">K = VL / VH = 200 / 220 = 10/11 (0.909)</text>

          {/* Animated Bar */}
          <text x="0" y="60" fill="#4ade80" fontSize="12" fontWeight="700">Conductive Power = K·P (90.9%)</text>
          <rect x="0" y="70" width="298" height="32" rx="6" fill="#1e293b" />
          <rect className="anim-bar-grow" x="0" y="70" width="271" height="32" rx="6" fill="#22c55e" />
          <text x="12" y="91" fill="#052e16" fontSize="12" fontWeight="900">200 kVA Direct</text>

          <text x="0" y="130" fill="#38bdf8" fontSize="12" fontWeight="700">Inductive Power = (1−K)·P (9.1%)</text>
          <rect x="0" y="140" width="298" height="32" rx="6" fill="#1e293b" />
          <rect className="anim-bar-grow" x="0" y="140" width="44" height="32" rx="6" fill="#38bdf8" />
          <text x="54" y="161" fill="#38bdf8" fontSize="12" fontWeight="800">20 kVA (Original 2W rating)</text>

          <rect x="0" y="186" width="298" height="44" rx="8" fill="rgba(251,191,36,0.12)" stroke="rgba(251,191,36,0.35)" />
          <text x="149" y="205" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="800">Total Output = 220 kVA  |  Cu Saved = 90.9%</text>
          <text x="149" y="222" textAnchor="middle" fill="#fb7185" fontSize="11">⚠ Disadvantage: NO electrical isolation</text>
        </g>
      </g>
    </>
  );
}

/* 8. 3-Phase Induction Motor RMF */
function InductionRmfAnim() {
  return (
    <>
      <StageBackdrop
        badge="3-PHASE ROTATING MAGNETIC FIELD (RMF)"
        subtitle="Ns = 120f/P  |  Relative Speed (Stator RMF vs Rotor RMF) = 0"
      />
      <g transform="translate(245, 232)">
        {/* Stator Ring */}
        <circle r="142" fill="#172554" stroke="#64748b" strokeWidth="10" />
        {/* 3-phase coils */}
        <circle cx="0" cy="-120" r="14" fill="#ef4444" /><text x="0" y="-115" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">R</text>
        <circle cx="104" cy="60" r="14" fill="#facc15" /><text x="104" y="65" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="800">Y</text>
        <circle cx="-104" cy="60" r="14" fill="#3b82f6" /><text x="-104" y="65" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">B</text>
        {/* Fast Rotating Stator RMF Vector */}
        <g className="anim-spin-fast">
          <line x1="0" y1="0" x2="106" y2="0" stroke="#38bdf8" strokeWidth="5" markerEnd="url(#arrowCyan)" />
          <text x="62" y="-12" fill="#38bdf8" fontSize="11.5" fontWeight="800">1.5Φm (Ns)</text>
        </g>
        {/* Slower Spinning Squirrel-Cage Rotor */}
        <g className="anim-spin-slower">
          <circle r="68" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(d => (
            <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 56} cy={Math.sin((d * Math.PI) / 180) * 56} r="4.5" fill="#fbbf24" />
          ))}
        </g>
        <text y="6" textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="800">Rotor (Nr &lt; Ns)</text>
      </g>

      <g transform="translate(465, 92)">
        <rect width="300" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#38bdf8" fontSize="14.5" fontWeight="800">RMF &amp; Slip Essentials</text>
        <text x="20" y="68" fill="#e2e8f0" fontSize="13">• Ns = 120 f / P (Sync Speed)</text>
        <text x="20" y="96" fill="#e2e8f0" fontSize="13">• Slip: s = (Ns − Nr) / Ns</text>
        <text x="20" y="124" fill="#fbbf24" fontSize="13" fontWeight="700">• Rotor Frequency: fr = s · f</text>
        <rect x="20" y="148" width="260" height="68" rx="10" fill="rgba(74,222,128,0.12)" stroke="rgba(74,222,128,0.35)" />
        <text x="34" y="174" fill="#4ade80" fontSize="12.5" fontWeight="800">SUPER-TRAP (Exam Favorite):</text>
        <text x="34" y="196" fill="#e2e8f0" fontSize="12">Relative speed between stator RMF</text>
        <text x="34" y="211" fill="#e2e8f0" fontSize="12">&amp; rotor RMF = ZERO (both move at Ns)!</text>
        <text x="20" y="252" fill="#94a3b8" fontSize="12">Standstill s = 1  |  No-load s → 0</text>
      </g>
    </>
  );
}

/* 9. Induction Motor Torque-Slip, Power Flow & Crawling */
function InductionTorqueSlipAnim({ props }) {
  const mode = props?.mode || 'torque_slip';
  return (
    <>
      <StageBackdrop
        badge={mode === 'crawling' ? 'CRAWLING (Ns/7) & COGGING' : mode === 'power_flow' ? 'POWER FLOW: 1 : s : (1 − s)' : 'TORQUE-SLIP CURVE & R2 EFFECT'}
        subtitle="Tmax is INDEPENDENT of Rotor Resistance R2!"
      />
      <g transform="translate(62, 88)">
        <rect width="405" height="292" rx="12" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
        <line x1="56" y1="238" x2="375" y2="238" stroke="#94a3b8" strokeWidth="2" />
        <line x1="56" y1="238" x2="56" y2="34" stroke="#94a3b8" strokeWidth="2" />
        <text x="56" y="258" textAnchor="middle" fill="#cbd5e1" fontSize="11">s = 1 (Start)</text>
        <text x="358" y="258" textAnchor="middle" fill="#cbd5e1" fontSize="11">s = 0 (Ns)</text>
        <text x="216" y="276" textAnchor="middle" fill="#94a3b8" fontSize="11.5">Speed Nr  →</text>
        {/* Curve 1: Normal R2 */}
        <path className="anim-draw-line" d="M 56 178 Q 180 140 288 64 Q 326 42 360 238" fill="none" stroke="#38bdf8" strokeWidth="4" />
        {/* Curve 2: Higher R2 (Same Tmax!) */}
        <path className="anim-draw-line" d="M 56 126 Q 112 72 178 64 Q 260 66 360 238" fill="none" stroke="#fbbf24" strokeWidth="3.2" strokeDasharray="7 5" />
        {/* Same Tmax dashed line */}
        <line x1="56" y1="62" x2="352" y2="62" stroke="#4ade80" strokeWidth="1.8" strokeDasharray="5 4" />
        <text x="200" y="48" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">Same Tmax! (Independent of R2)</text>
        {mode === 'crawling' && (
          <>
            <circle className="anim-pulse-dot" cx="106" cy="196" r="8" fill="#fb7185" />
            <text x="148" y="218" fill="#fb7185" fontSize="11.5" fontWeight="800">7th Harmonic Dip (Ns/7)</text>
          </>
        )}
      </g>
      <g transform="translate(490, 88)">
        <rect width="275" height="292" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">Power Split &amp; Tests</text>
        <rect x="20" y="54" width="235" height="32" rx="6" fill="#1e293b" />
        <rect className="anim-bar-grow" x="20" y="54" width="235" height="32" rx="6" fill="#38bdf8" />
        <text x="30" y="75" fill="#082f49" fontSize="12" fontWeight="900">Air-Gap Power Pg = 1</text>
        <rect x="20" y="96" width="235" height="28" rx="6" fill="#1e293b" />
        <rect className="anim-bar-grow" x="20" y="96" width="210" height="28" rx="6" fill="#4ade80" />
        <text x="30" y="114" fill="#052e16" fontSize="11.5" fontWeight="900">Mech Power Pm = (1−s) = 96%</text>
        <rect x="20" y="132" width="235" height="22" rx="5" fill="#1e293b" />
        <rect className="anim-bar-grow" x="20" y="132" width="28" height="22" rx="5" fill="#fb7185" />
        <text x="56" y="147" fill="#fb7185" fontSize="11.5" fontWeight="800">Pcu,r = s = 4%</text>
        <text x="20" y="186" fill="#e2e8f0" fontSize="12">• T ∝ V² (10% drop ⇒ −19% T)</text>
        <text x="20" y="210" fill="#e2e8f0" fontSize="12">• Tst = Tmax when R2′ = Xeq</text>
        <text x="20" y="234" fill="#fbbf24" fontSize="12">• Crawling: 7th space harmonic</text>
        <text x="20" y="258" fill="#38bdf8" fontSize="12">• Cogging: skewed bars prevent</text>
      </g>
    </>
  );
}

/* 10. Induction Starters Comparison */
function InductionStartersAnim() {
  const bars = [
    { label: 'DOL (< 5 HP)', i: 100, t: 100, color: '#fb7185', note: '100% Isc, 100% T' },
    { label: 'Stator Resistor (x=0.58)', i: 58, t: 33, color: '#fbbf24', note: 'x·Isc, x²·T' },
    { label: 'Autotransformer (x=0.58)', i: 33, t: 33, color: '#38bdf8', note: 'x²·Isc, x²·T (BEST)' },
    { label: 'Star-Delta (x=1/√3)', i: 33, t: 33, color: '#4ade80', note: '1/3 Isc, 1/3 T' }
  ];
  return (
    <>
      <StageBackdrop
        badge="IM STARTERS · SPEED · BRAKING"
        subtitle="Star-Delta = 1/3 Line Current & 1/3 Torque of DOL"
      />
      <g transform="translate(72, 92)">
        <rect width="656" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="28" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">Starting Line Current vs Starting Torque (% of DOL)</text>
        {bars.map((b, idx) => {
          const y = 62 + idx * 52;
          return (
            <g key={b.label} transform={`translate(28, ${y})`}>
              <text x="0" y="14" fill="#e2e8f0" fontSize="12.5" fontWeight="700">{b.label}</text>
              <text x="598" y="14" textAnchor="end" fill={b.color} fontSize="12" fontWeight="800">{b.note}</text>
              <rect x="0" y="22" width="598" height="16" rx="5" fill="#1e293b" />
              <rect className="anim-bar-grow" x="0" y="22" width={b.i * 5.98} height="8" rx="4" fill={b.color} />
              <rect className="anim-bar-grow" x="0" y="31" width={b.t * 5.98} height="7" rx="3" fill="rgba(255,255,255,0.55)" />
            </g>
          );
        })}
        <text x="28" y="270" fill="#94a3b8" fontSize="11.5">Top bar = Line Current  |  Bottom bar = Starting Torque  |  Plugging slip s′ = 2 − s ≈ 2  |  Regen: s &lt; 0</text>
      </g>
    </>
  );
}

/* 11. Single-Phase Double Revolving Field & Special Motors */
function SinglePhaseSpecialAnim({ props }) {
  const mode = props?.mode || 'double_field';
  return (
    <>
      <StageBackdrop
        badge={mode === 'special' || mode === 'solved' ? 'LIM · HYSTERESIS (Q147) · RELUCTANCE' : 'DOUBLE REVOLVING FIELD THEORY'}
        subtitle="At s = 1: Forward Torque = Backward Torque ⇒ Net T = 0"
      />
      <g transform="translate(220, 232)">
        <circle r="118" fill="#172554" stroke="#64748b" strokeWidth="6" />
        {/* Forward field */}
        <g className="anim-spin-fast">
          <line x1="0" y1="0" x2="92" y2="0" stroke="#4ade80" strokeWidth="5" markerEnd="url(#arrowGreen)" />
          <text x="48" y="-12" fill="#4ade80" fontSize="12" fontWeight="800">+Φm/2 (s)</text>
        </g>
        {/* Backward field */}
        <g className="anim-spin-reverse">
          <line x1="0" y1="0" x2="92" y2="0" stroke="#fb7185" strokeWidth="5" markerEnd="url(#arrowRose)" />
          <text x="48" y="22" fill="#fb7185" fontSize="12" fontWeight="800">−Φm/2 (2−s)</text>
        </g>
        <circle r="12" fill="#fbbf24" />
        <text y="150" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">Pulsating 1φ Field = 2 Counter-Rotating Vectors</text>
      </g>
      <g transform="translate(425, 92)">
        <rect width="340" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">Special &amp; 1φ Motors Map</text>
        <text x="20" y="68" fill="#38bdf8" fontSize="12.5" fontWeight="700">• Shaded-Pole:</text>
        <text x="34" y="88" fill="#e2e8f0" fontSize="12">Unshaded → Shaded (fixed dir)</text>
        <text x="20" y="118" fill="#4ade80" fontSize="12.5" fontWeight="700">• PSC: Ceiling fan | Cap-Start: 300–400%</text>
        <text x="20" y="150" fill="#fbbf24" fontSize="12.5" fontWeight="700">• Hysteresis (AE 2024 Q147):</text>
        <text x="34" y="170" fill="#e2e8f0" fontSize="12">Smooth unslotted hard steel, silent sync</text>
        <text x="20" y="202" fill="#fb7185" fontSize="12.5" fontWeight="700">• Reluctance:</text>
        <text x="34" y="222" fill="#e2e8f0" fontSize="12">T ∝ sin(2δ), peaks at δ = 45° (no DC!)</text>
        <text x="20" y="256" fill="#7dd3fc" fontSize="12.5" fontWeight="700">• LIM: vs = 2·τp·f (End effect)</text>
      </g>
    </>
  );
}

/* 12. Synchronous Alternator, VR Methods & Power-Angle */
function SyncAlternatorAnim({ props }) {
  const mode = props?.mode || 'power_angle';
  return (
    <>
      <StageBackdrop
        badge={mode === 'infinite_bus' ? 'INFINITE BUS: GOV → P | EXC → Q' : mode === 'vr_methods' ? 'EMF · MMF · ZPF (POTIER)' : 'SYNCHRONOUS POWER-ANGLE CURVE'}
        subtitle="Xs = Xa + Xl (AE 2024 Q143)  |  SCR = 1 / Xs(pu)"
      />
      <g transform="translate(65, 88)">
        <rect width="390" height="292" rx="12" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
        <line x1="52" y1="238" x2="362" y2="238" stroke="#94a3b8" strokeWidth="2" />
        <line x1="52" y1="238" x2="52" y2="34" stroke="#94a3b8" strokeWidth="2" />
        {/* Cylindrical Sine Curve */}
        <path className="anim-draw-line" d="M 52 238 Q 130 50 207 50 T 360 238" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
        {/* Salient-pole (stiffer, higher peak earlier) */}
        <path className="anim-draw-line" d="M 52 238 Q 108 32 174 34 Q 252 62 360 238" fill="none" stroke="#fbbf24" strokeWidth="3.2" strokeDasharray="7 5" />
        <text x="176" y="28" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="800">Salient (δ &lt; 90°)</text>
        <text x="278" y="96" fill="#38bdf8" fontSize="11.5" fontWeight="800">Cylindrical (90°)</text>
        <text x="206" y="266" textAnchor="middle" fill="#cbd5e1" fontSize="12">Power Angle (δ)</text>
        <text x="24" y="138" textAnchor="middle" fill="#cbd5e1" fontSize="12" transform="rotate(-90 24 138)">Power (P)</text>
      </g>
      <g transform="translate(480, 88)">
        <rect width="285" height="292" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#38bdf8" fontSize="14.5" fontWeight="800">VR &amp; Infinite Bus Rules</text>
        <text x="20" y="68" fill="#fb7185" fontSize="12.5" fontWeight="700">• EMF Method: Pessimistic (High)</text>
        <text x="20" y="94" fill="#fbbf24" fontSize="12.5" fontWeight="700">• MMF Method: Optimistic (Low)</text>
        <text x="20" y="120" fill="#4ade80" fontSize="12.5" fontWeight="800">• ZPF / Potier: MOST ACCURATE</text>
        <rect x="20" y="142" width="245" height="72" rx="10" fill="rgba(56,189,248,0.11)" />
        <text x="34" y="166" fill="#38bdf8" fontSize="12.5" fontWeight="800">Infinite Bus Controls</text>
        <text x="34" y="187" fill="#e2e8f0" fontSize="12">Governor → Real Power P &amp; δ</text>
        <text x="34" y="205" fill="#fbbf24" fontSize="12">Excitation → Reactive Q &amp; PF</text>
        <text x="20" y="246" fill="#e2e8f0" fontSize="12">5th Harmonic Pitch: α = 180°/5 = 36°</text>
        <text x="20" y="268" fill="#94a3b8" fontSize="11.5">Salient-pole: Xd &gt; Xq (Hydro)</text>
      </g>
    </>
  );
}

/* 13. V-Curves, PMSM vs BLDC & Stepper Motor */
function SyncVCurvesModernAnim({ props }) {
  const mode = props?.mode || 'v_curves';
  return (
    <>
      <StageBackdrop
        badge={mode === 'pmsm_bldc' ? 'PMSM (SINE) vs PMBLDC (TRAPEZOIDAL)' : mode === 'stepper' || mode === 'solved' ? 'STEPPER MOTOR (AE 2024 Q141–Q142)' : 'V-CURVE & DAMPER (AE 2024 Q144–145)'}
        subtitle="Under-Exc = Lag  |  UPF = Min Ia  |  Over-Exc = Lead"
      />
      {mode === 'pmsm_bldc' ? (
        <g transform="translate(65, 92)">
          <rect width="670" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
          {/* PMSM Sine */}
          <text x="36" y="42" fill="#38bdf8" fontSize="14.5" fontWeight="800">PMSM — Pure Sinusoidal Back-EMF (+ Encoder/Resolver)</text>
          <path className="anim-wave-shift" d="M 36 96 Q 92 42 148 96 T 260 96 T 372 96 T 484 96 T 596 96" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <line x1="36" y1="96" x2="630" y2="96" stroke="#475569" strokeDasharray="4 4" />
          {/* BLDC Trapezoidal */}
          <text x="36" y="168" fill="#fbbf24" fontSize="14.5" fontWeight="800">PMBLDC — Trapezoidal 120° Back-EMF (+ 3 Hall Sensors)</text>
          <path className="anim-wave-shift" d="M 36 226 L 62 186 L 142 186 L 168 226 L 194 266 L 274 266 L 300 226 L 326 186 L 406 186 L 432 226 L 458 266 L 538 266 L 564 226" fill="none" stroke="#fbbf24" strokeWidth="4" />
          <line x1="36" y1="226" x2="630" y2="226" stroke="#475569" strokeDasharray="4 4" />
        </g>
      ) : mode === 'stepper' || mode === 'solved' ? (
        <g transform="translate(65, 92)">
          <rect width="670" height="282" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
          {/* Animated Stepping Rotor */}
          <g transform="translate(175, 142)">
            <circle r="102" fill="#172554" stroke="#64748b" strokeWidth="6" />
            <g className="anim-step-rotate">
              <circle r="60" fill="#1e293b" stroke="#fbbf24" strokeWidth="3" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
                <rect key={deg} x="52" y="-6" width="16" height="12" rx="2" fill="#fbbf24" transform={`rotate(${deg})`} />
              ))}
              <line x1="0" y1="0" x2="46" y2="0" stroke="#4ade80" strokeWidth="4" markerEnd="url(#arrowGreen)" />
            </g>
            <text y="122" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" fontWeight="700">Discrete Step Motion (θs)</text>
          </g>
          <g transform="translate(330, 34)">
            <text x="0" y="0" fill="#fbbf24" fontSize="15" fontWeight="800">Stepper Formulas &amp; Facts</text>
            <text x="0" y="34" fill="#38bdf8" fontSize="13.5" fontWeight="700">θs = 360° / (Np · Nr)</text>
            <text x="0" y="62" fill="#4ade80" fontSize="13.5" fontWeight="700">N (rpm) = (f_pulse · θs) / 6</text>
            <text x="0" y="96" fill="#e2e8f0" fontSize="12.5">• Hybrid: 1.8°/step (200 steps/rev)</text>
            <text x="0" y="122" fill="#e2e8f0" fontSize="12.5">• VR: Zero magnet ⇒ Detent T = 0</text>
            <text x="0" y="148" fill="#fb7185" fontSize="12.5" fontWeight="700">• Holding T (ON) &gt; Detent T (OFF)</text>
            <rect x="0" y="168" width="308" height="50" rx="8" fill="rgba(74,222,128,0.12)" />
            <text x="154" y="190" textAnchor="middle" fill="#4ade80" fontSize="12.5" fontWeight="800">Solved: Np=4, Nr=50, f=1200 pps</text>
            <text x="154" y="208" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="800">θs = 1.8°  |  N = 360 rpm</text>
          </g>
        </g>
      ) : (
        <g transform="translate(65, 88)">
          <rect width="390" height="292" rx="12" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
          <line x1="56" y1="238" x2="360" y2="238" stroke="#94a3b8" strokeWidth="2" />
          <line x1="56" y1="238" x2="56" y2="34" stroke="#94a3b8" strokeWidth="2" />
          {/* V-Curves */}
          <path className="anim-draw-line" d="M 88 74 Q 204 265 322 74" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <path className="anim-draw-line" d="M 104 54 Q 204 218 306 54" fill="none" stroke="#fbbf24" strokeWidth="2.8" strokeDasharray="6 4" />
          {/* UPF locus */}
          <line x1="204" y1="40" x2="204" y2="238" stroke="#4ade80" strokeWidth="2" strokeDasharray="5 4" />
          <circle className="anim-pulse-dot" cx="204" cy="170" r="6" fill="#4ade80" />
          <text x="116" y="220" textAnchor="middle" fill="#fb7185" fontSize="11.5" fontWeight="700">Lag (Under)</text>
          <text x="204" y="34" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">UPF (min Ia)</text>
          <text x="296" y="220" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="700">Lead (Over)</text>
          <text x="206" y="268" textAnchor="middle" fill="#cbd5e1" fontSize="12">Field Current (If)</text>
          <text x="24" y="138" textAnchor="middle" fill="#cbd5e1" fontSize="12" transform="rotate(-90 24 138)">Armature I (Ia)</text>

          <g transform="translate(415, 0)">
            <rect width="285" height="292" rx="14" fill="rgba(15,23,42,0.8)" stroke="rgba(148,163,184,0.28)" />
            <text x="20" y="36" fill="#fbbf24" fontSize="14.5" fontWeight="800">2024 PYQ Checklist</text>
            <text x="20" y="72" fill="#38bdf8" fontSize="12.5" fontWeight="700">• Q144: V-Curve = Ia vs If</text>
            <text x="20" y="98" fill="#cbd5e1" fontSize="12">Inverted-V = cosφ vs If</text>
            <text x="20" y="134" fill="#4ade80" fontSize="12.5" fontWeight="700">• Synchronous Condenser:</text>
            <text x="20" y="156" fill="#cbd5e1" fontSize="12">Over-excited, NO-LOAD → Lead PF</text>
            <text x="20" y="192" fill="#fbbf24" fontSize="12.5" fontWeight="700">• Q145: Damper Winding:</text>
            <text x="20" y="214" fill="#e2e8f0" fontSize="12">1. Self-starting (IM action)</text>
            <text x="20" y="236" fill="#e2e8f0" fontSize="12">2. Stops hunting oscillations</text>
          </g>
        </g>
      )}
    </>
  );
}

export default function MachineStage({ type, props, isPlaying }) {
  const renderScene = () => {
    switch (type) {
      case 'dc_construction':
        return <DcConstructionAnim props={props} />;
      case 'dc_armature_reaction':
        return <DcArmatureReactionAnim props={props} />;
      case 'dc_characteristics':
        return <DcCharacteristicsAnim props={props} />;
      case 'dc_starter_speed':
        return <DcStarterSpeedAnim props={props} />;
      case 'transformer_core':
        return <TransformerCoreAnim props={props} />;
      case 'transformer_efficiency_vr':
        return <TransformerEffVrAnim props={props} />;
      case 'three_phase_auto_tx':
        return <ThreePhaseAutoAnim props={props} />;
      case 'induction_rmf':
        return <InductionRmfAnim props={props} />;
      case 'induction_torque_slip':
        return <InductionTorqueSlipAnim props={props} />;
      case 'induction_starters':
        return <InductionStartersAnim props={props} />;
      case 'single_phase_special':
        return <SinglePhaseSpecialAnim props={props} />;
      case 'sync_alternator':
        return <SyncAlternatorAnim props={props} />;
      case 'sync_v_curves_modern':
        return <SyncVCurvesModernAnim props={props} />;
      case 'worked_example':
        return <WorkedExampleBoard props={props} />;
      case 'dc_excitation':
        return <DcExcitationAnim />;
      case 'dc_gen_curves':
        return <DcGenCurvesAnim />;
      case 'dc_braking_modes':
        return <DcBrakingAnim />;
      case 'dc_testing_modes':
        return <DcTestingAnim />;
      case 'transformer_equiv_phasor':
        return <TransformerEquivPhasorAnim />;
      case 'transformer_allday':
        return <TransformerAllDayAnim />;
      case 'transformer_parallel':
        return <TransformerParallelAnim />;
      case 'three_phase_connections':
        return <ThreePhaseClockAnim />;
      case 'scott_open_delta':
        return <ScottOpenDeltaAnim />;
      case 'induction_circle_tests':
        return <InductionCircleAnim />;
      case 'induction_speed_control':
        return <InductionSpeedAnim />;
      case 'induction_braking_modes':
        return <InductionBrakingAnim />;
      case 'single_phase_types':
        return <SinglePhaseTypesAnim />;
      case 'special_motors_trio':
        return <SpecialMotorsTrioAnim />;
      case 'sync_construction':
        return <SyncConstructionAnim />;
      case 'sync_damper_hunting':
        return <SyncDamperHuntingAnim />;
      default:
        return <DcConstructionAnim props={props} />;
    }
  };

  return (
    <div className={`machine-stage ${isPlaying ? 'anim-playing' : 'anim-paused'}`}>
      <svg
        viewBox="0 0 800 450"
        preserveAspectRatio="xMidYMid meet"
        className="machine-stage-svg"
        role="img"
        aria-label={`Animated electrical machine diagram: ${type}`}
      >
        {renderScene()}
      </svg>
    </div>
  );
}
