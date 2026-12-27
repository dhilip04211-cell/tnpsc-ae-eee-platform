import React from 'react';

export default function ExtraUnitStage({ animationType, playing = true }) {
  const cls = playing ? 'eu-stage-playing' : 'eu-stage-paused';

  return (
    <div className={`eu-stage ${cls}`} aria-label="Animated engineering diagram">
      {animationType === 'circuit-kcl' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <defs>
            <linearGradient id="bgKcl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="600" height="280" rx="14" fill="url(#bgKcl)" />
          <line x1="60" y1="140" x2="290" y2="140" stroke="#38bdf8" strokeWidth="6" strokeDasharray="16 10" className="eu-flow-fast" />
          <line x1="290" y1="140" x2="530" y2="65" stroke="#34d399" strokeWidth="5" strokeDasharray="14 10" className="eu-flow-med" />
          <line x1="290" y1="140" x2="530" y2="140" stroke="#fbbf24" strokeWidth="5" strokeDasharray="14 10" className="eu-flow-med" />
          <line x1="290" y1="140" x2="530" y2="215" stroke="#a78bfa" strokeWidth="4" strokeDasharray="12 10" className="eu-flow-slow" />
          <circle cx="290" cy="140" r="24" fill="#0284c7" stroke="#bae6fd" strokeWidth="4" />
          <text x="290" y="145" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">NODE</text>
          <text x="155" y="120" textAnchor="middle" fill="#7dd3fc" fontSize="16" fontWeight="700">I_in = 18 A →</text>
          <text x="425" y="55" textAnchor="middle" fill="#6ee7b7" fontSize="15" fontWeight="700">I₁ = 6 A (Lights)</text>
          <text x="435" y="128" textAnchor="middle" fill="#fde68a" fontSize="15" fontWeight="700">I₂ = 8 A (AC)</text>
          <text x="430" y="238" textAnchor="middle" fill="#ddd6fe" fontSize="15" fontWeight="700">I₃ = 4 A (Sockets)</text>
          <text x="300" y="264" textAnchor="middle" fill="#94a3b8" fontSize="13">KCL: 18 A = 6 A + 8 A + 4 A (Conservation of Charge)</text>
        </svg>
      )}

      {animationType === 'circuit-kvl' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="105" y="62" width="390" height="156" rx="12" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="16 10" className="eu-flow-fast" />
          <rect x="75" y="106" width="60" height="68" rx="8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
          <text x="105" y="137" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">+12V</text>
          <text x="105" y="155" textAnchor="middle" fill="#bfdbfe" fontSize="11">Rise</text>
          <rect x="240" y="40" width="120" height="44" rx="8" fill="#065f46" stroke="#34d399" strokeWidth="2" />
          <text x="300" y="67" textAnchor="middle" fill="#ecfdf5" fontSize="14" fontWeight="700">R₁ = 2Ω (−4V)</text>
          <rect x="440" y="108" width="110" height="64" rx="8" fill="#7c2d12" stroke="#fb923c" strokeWidth="2" />
          <text x="495" y="136" textAnchor="middle" fill="#fff7ed" fontSize="14" fontWeight="700">R₂ = 4Ω</text>
          <text x="495" y="155" textAnchor="middle" fill="#fed7aa" fontSize="13">(−8V drop)</text>
          <text x="300" y="150" textAnchor="middle" fill="#7dd3fc" fontSize="16" fontWeight="700">↻ I = 2 A Loop</text>
          <text x="300" y="254" textAnchor="middle" fill="#cbd5e1" fontSize="14">KVL: +12 V − 4 V − 8 V = 0 V (Conservation of Energy)</text>
        </svg>
      )}

      {animationType === 'circuit-thevenin' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="44" y="66" width="230" height="148" rx="14" fill="#1e293b" stroke="#475569" strokeDasharray="6 5" strokeWidth="2" />
          <text x="159" y="92" textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="700">THÉVENIN EQUIVALENT</text>
          <circle cx="105" cy="145" r="28" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="3" />
          <text x="105" y="150" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">V_th</text>
          <line x1="133" y1="145" x2="170" y2="145" stroke="#38bdf8" strokeWidth="4" />
          <rect x="170" y="128" width="76" height="34" rx="6" fill="#0f766e" stroke="#5eead4" strokeWidth="2" />
          <text x="208" y="150" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">R_th</text>
          <line x1="246" y1="145" x2="395" y2="145" stroke="#fbbf24" strokeWidth="4" strokeDasharray="14 8" className="eu-flow-fast" />
          <rect x="395" y="102" width="128" height="86" rx="12" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="3" />
          <text x="459" y="140" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">Load R_L</text>
          <text x="459" y="162" textAnchor="middle" fill="#ddd6fe" fontSize="13">= R_th (MPT)</text>
          <text x="300" y="252" textAnchor="middle" fill="#fde68a" fontSize="14" fontWeight="700">Max Power: P_max = V_th² / (4 R_th) · Efficiency = 50%</text>
        </svg>
      )}

      {animationType === 'circuit-rlc' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="60" y1="210" x2="540" y2="210" stroke="#64748b" strokeWidth="2" />
          <line x1="300" y1="45" x2="300" y2="210" stroke="#34d399" strokeDasharray="6 6" strokeWidth="2" />
          <path d="M 70 205 C 180 202, 235 190, 270 100 C 288 55, 312 55, 330 100 C 365 190, 420 202, 530 205" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="300" cy="66" r="9" fill="#34d399" className="eu-pulse-dot" />
          <text x="300" y="38" textAnchor="middle" fill="#6ee7b7" fontSize="14" fontWeight="700">Peak Current I_max = V/R (f = f_r)</text>
          <text x="155" y="150" textAnchor="middle" fill="#f9a8d4" fontSize="13">X_C &gt; X_L (Leading)</text>
          <text x="450" y="150" textAnchor="middle" fill="#fde68a" fontSize="13">X_L &gt; X_C (Lagging)</text>
          <text x="300" y="236" textAnchor="middle" fill="#cbd5e1" fontSize="13">f_r = 1 / (2π√LC)</text>
          <text x="300" y="258" textAnchor="middle" fill="#94a3b8" fontSize="12">At Resonance: Z = R (min) · Power Factor = 1.0 (Unity)</text>
        </svg>
      )}

      {animationType === 'circuit-3phase' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <g transform="translate(170,138)">
            <circle r="76" fill="none" stroke="#334155" strokeWidth="2" />
            <g className="eu-spin-slow">
              <line x1="0" y1="0" x2="0" y2="-68" stroke="#ef4444" strokeWidth="5" />
              <line x1="0" y1="0" x2="59" y2="34" stroke="#facc15" strokeWidth="5" />
              <line x1="0" y1="0" x2="-59" y2="34" stroke="#3b82f6" strokeWidth="5" />
            </g>
            <circle r="6" fill="#fff" />
            <text y="102" textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="700">120° Balanced Phasors (R-Y-B)</text>
          </g>
          <rect x="330" y="64" width="225" height="68" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <text x="442" y="92" textAnchor="middle" fill="#7dd3fc" fontSize="14" fontWeight="700">STAR (Y)</text>
          <text x="442" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="13">V_L = √3 V_ph · I_L = I_ph</text>
          <rect x="330" y="152" width="225" height="68" rx="10" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
          <text x="442" y="180" textAnchor="middle" fill="#6ee7b7" fontSize="14" fontWeight="700">DELTA (Δ)</text>
          <text x="442" y="202" textAnchor="middle" fill="#e2e8f0" fontSize="13">V_L = V_ph · I_L = √3 I_ph</text>
        </svg>
      )}

      {animationType === 'control-feedback' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="40" y1="115" x2="128" y2="115" stroke="#38bdf8" strokeWidth="4" strokeDasharray="12 8" className="eu-flow-fast" />
          <circle cx="150" cy="115" r="22" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="3" />
          <text x="150" y="121" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">Σ</text>
          <text x="116" y="103" fill="#6ee7b7" fontSize="14" fontWeight="700">+</text>
          <text x="164" y="152" fill="#f87171" fontSize="14" fontWeight="700">−</text>
          <line x1="172" y1="115" x2="255" y2="115" stroke="#38bdf8" strokeWidth="4" strokeDasharray="12 8" className="eu-flow-fast" />
          <rect x="255" y="82" width="140" height="66" rx="10" fill="#4c1d95" stroke="#a78bfa" strokeWidth="3" />
          <text x="325" y="112" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">Plant G(s)</text>
          <text x="325" y="132" textAnchor="middle" fill="#ddd6fe" fontSize="12">Forward Gain</text>
          <line x1="395" y1="115" x2="545" y2="115" stroke="#34d399" strokeWidth="4" strokeDasharray="12 8" className="eu-flow-fast" />
          <path d="M 465 115 L 465 208 L 375 208" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="12 8" className="eu-flow-med" />
          <rect x="255" y="182" width="120" height="52" rx="10" fill="#78350f" stroke="#fbbf24" strokeWidth="2.5" />
          <text x="315" y="213" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Sensor H(s)</text>
          <path d="M 255 208 L 150 208 L 150 137" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="12 8" className="eu-flow-med" />
          <text x="72" y="100" textAnchor="middle" fill="#bae6fd" fontSize="13" fontWeight="700">R(s)</text>
          <text x="520" y="100" textAnchor="middle" fill="#6ee7b7" fontSize="13" fontWeight="700">C(s)</text>
          <text x="300" y="260" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700">Closed-Loop T(s) = G(s) / [1 + G(s)H(s)]</text>
        </svg>
      )}

      {animationType === 'control-damping' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="68" y1="215" x2="545" y2="215" stroke="#64748b" strokeWidth="2" />
          <line x1="68" y1="45" x2="68" y2="215" stroke="#64748b" strokeWidth="2" />
          <line x1="68" y1="125" x2="545" y2="125" stroke="#475569" strokeDasharray="6 6" strokeWidth="1.5" />
          <path d="M 68 215 Q 115 35, 165 110 T 275 128 T 395 125 L 540 125" fill="none" stroke="#f472b6" strokeWidth="3.5" />
          <path d="M 68 215 C 125 140, 175 125, 290 125 L 540 125" fill="none" stroke="#34d399" strokeWidth="3.5" />
          <path d="M 68 215 C 180 185, 310 140, 540 128" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="8 5" />
          <text x="148" y="60" fill="#f9a8d4" fontSize="13" fontWeight="700">Underdamped (0&lt;ζ&lt;1)</text>
          <text x="270" y="106" fill="#6ee7b7" fontSize="13" fontWeight="700">Critical (ζ=1)</text>
          <text x="395" y="168" fill="#fde68a" fontSize="13" fontWeight="700">Overdamped (ζ&gt;1)</text>
          <text x="300" y="250" textAnchor="middle" fill="#cbd5e1" fontSize="13">Target Setpoint = 1.0 · Lower ζ = faster rise, higher overshoot</text>
        </svg>
      )}

      {animationType === 'control-splane' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="45" y="34" width="255" height="198" fill="#064e3b" opacity="0.35" />
          <rect x="300" y="34" width="255" height="198" fill="#7f1d1d" opacity="0.35" />
          <line x1="300" y1="24" x2="300" y2="242" stroke="#f8fafc" strokeWidth="2.5" />
          <line x1="36" y1="133" x2="564" y2="133" stroke="#94a3b8" strokeWidth="2" />
          <text x="172" y="58" textAnchor="middle" fill="#6ee7b7" fontSize="14" fontWeight="700">LHP — STABLE</text>
          <text x="428" y="58" textAnchor="middle" fill="#fca5a5" fontSize="14" fontWeight="700">RHP — UNSTABLE</text>
          <text x="180" y="105" textAnchor="middle" fill="#34d399" fontSize="22" fontWeight="700">×</text>
          <text x="180" y="176" textAnchor="middle" fill="#34d399" fontSize="22" fontWeight="700">×</text>
          <text x="120" y="140" textAnchor="middle" fill="#34d399" fontSize="22" fontWeight="700">×</text>
          <text x="415" y="140" textAnchor="middle" fill="#f87171" fontSize="24" fontWeight="700" className="eu-pulse-dot">×</text>
          <text x="300" y="262" textAnchor="middle" fill="#cbd5e1" fontSize="13">All closed-loop poles must stay in LHP (Re(s) &lt; 0) · Sign changes in Routh col 1 = # RHP poles</text>
        </svg>
      )}

      {animationType === 'power-ferranti' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="44" y="96" width="110" height="72" rx="10" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2.5" />
          <text x="99" y="128" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Sending V_S</text>
          <text x="99" y="148" textAnchor="middle" fill="#93c5fd" fontSize="13">400 kV</text>
          <line x1="154" y1="120" x2="438" y2="120" stroke="#38bdf8" strokeWidth="5" strokeDasharray="16 8" className="eu-flow-fast" />
          <line x1="255" y1="120" x2="255" y2="195" stroke="#a78bfa" strokeWidth="3" />
          <line x1="340" y1="120" x2="340" y2="195" stroke="#a78bfa" strokeWidth="3" />
          <text x="298" y="210" textAnchor="middle" fill="#c4b5fd" fontSize="13" fontWeight="700">Shunt Capacitance I_c (Charging)</text>
          <rect x="438" y="84" width="120" height="96" rx="10" fill="#7c2d12" stroke="#fb923c" strokeWidth="3" />
          <text x="498" y="122" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Receiving V_R</text>
          <text x="498" y="146" textAnchor="middle" fill="#fde68a" fontSize="15" fontWeight="700" className="eu-pulse-dot">432 kV (!)</text>
          <text x="498" y="166" textAnchor="middle" fill="#fed7aa" fontSize="11">No-Load Rise</text>
          <text x="300" y="255" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="700">Ferranti Effect: V_R &gt; V_S at no load · Controlled by Shunt Reactors</text>
        </svg>
      )}

      {animationType === 'power-fault' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="55" y1="75" x2="545" y2="75" stroke="#ef4444" strokeWidth="5" />
          <line x1="55" y1="115" x2="545" y2="115" stroke="#facc15" strokeWidth="5" />
          <line x1="55" y1="155" x2="545" y2="155" stroke="#3b82f6" strokeWidth="5" />
          <line x1="330" y1="155" x2="330" y2="215" stroke="#fb923c" strokeWidth="5" strokeDasharray="8 6" className="eu-flow-fast" />
          <circle cx="330" cy="184" r="22" fill="#f97316" opacity="0.45" className="eu-pulse-dot" />
          <text x="330" y="190" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">⚡</text>
          <line x1="295" y1="215" x2="365" y2="215" stroke="#94a3b8" strokeWidth="4" />
          <text x="330" y="236" textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="700">Earth (LG Fault · ~75% of all faults)</text>
          <text x="120" y="64" fill="#fca5a5" fontSize="12" fontWeight="700">R-Phase</text>
          <text x="120" y="104" fill="#fde68a" fontSize="12" fontWeight="700">Y-Phase</text>
          <text x="120" y="144" fill="#93c5fd" fontSize="12" fontWeight="700">B-Phase</text>
          <text x="300" y="264" textAnchor="middle" fill="#cbd5e1" fontSize="12">Most Frequent: LG · Most Severe: 3-Phase Symmetrical Fault</text>
        </svg>
      )}

      {animationType === 'power-relay' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="45" y1="120" x2="215" y2="120" stroke="#38bdf8" strokeWidth="5" strokeDasharray="14 8" className="eu-flow-fast" />
          <rect x="215" y="72" width="170" height="96" rx="12" fill="#065f46" stroke="#34d399" strokeWidth="3" />
          <text x="300" y="114" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">Transformer</text>
          <text x="300" y="136" textAnchor="middle" fill="#a7f3d0" fontSize="12">Protected Zone</text>
          <line x1="385" y1="120" x2="555" y2="120" stroke="#38bdf8" strokeWidth="5" strokeDasharray="14 8" className="eu-flow-fast" />
          <text x="130" y="102" textAnchor="middle" fill="#7dd3fc" fontSize="14" fontWeight="700">CT₁: I₁</text>
          <text x="470" y="102" textAnchor="middle" fill="#7dd3fc" fontSize="14" fontWeight="700">CT₂: I₂</text>
          <path d="M 140 120 L 140 212 L 245 212" fill="none" stroke="#fbbf24" strokeWidth="3" />
          <path d="M 460 120 L 460 212 L 355 212" fill="none" stroke="#fbbf24" strokeWidth="3" />
          <rect x="245" y="186" width="110" height="50" rx="10" fill="#7c2d12" stroke="#fb923c" strokeWidth="2.5" />
          <text x="300" y="216" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">87 Diff Relay</text>
          <text x="300" y="262" textAnchor="middle" fill="#fde68a" fontSize="13">Normal: |I₁ − I₂| = 0 · Internal Fault: Trips CB Instantly!</text>
        </svg>
      )}

      {animationType === 'em-gauss' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <circle cx="300" cy="132" r="76" fill="none" stroke="#8b5cf6" strokeWidth="3" strokeDasharray="8 6" className="eu-spin-slow" />
          <circle cx="300" cy="132" r="22" fill="#db2777" className="eu-pulse-dot" />
          <text x="300" y="138" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">+Q</text>
          <line x1="300" y1="106" x2="300" y2="34" stroke="#38bdf8" strokeWidth="3" strokeDasharray="10 6" className="eu-flow-fast" />
          <line x1="300" y1="158" x2="300" y2="230" stroke="#38bdf8" strokeWidth="3" strokeDasharray="10 6" className="eu-flow-fast" />
          <line x1="274" y1="132" x2="180" y2="132" stroke="#38bdf8" strokeWidth="3" strokeDasharray="10 6" className="eu-flow-fast" />
          <line x1="326" y1="132" x2="420" y2="132" stroke="#38bdf8" strokeWidth="3" strokeDasharray="10 6" className="eu-flow-fast" />
          <text x="455" y="110" fill="#c4b5fd" fontSize="13" fontWeight="700">Gaussian Surface</text>
          <text x="300" y="258" textAnchor="middle" fill="#e2e8f0" fontSize="14">∮ D · dS = Q_enc  |  ∇ · D = ρᵥ  |  ∇ · B = 0</text>
        </svg>
      )}

      {animationType === 'em-faraday' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="95" y="96" width="120" height="72" rx="10" fill="#dc2626" stroke="#fca5a5" strokeWidth="2" className="eu-pulse-dot" />
          <text x="155" y="138" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">N  |  S</text>
          <line x1="215" y1="115" x2="345" y2="115" stroke="#fbbf24" strokeWidth="4" strokeDasharray="10 6" className="eu-flow-fast" />
          <line x1="215" y1="145" x2="345" y2="145" stroke="#fbbf24" strokeWidth="4" strokeDasharray="10 6" className="eu-flow-fast" />
          <rect x="345" y="70" width="145" height="122" rx="14" fill="none" stroke="#38bdf8" strokeWidth="5" strokeDasharray="12 6" className="eu-flow-med" />
          <text x="417" y="132" textAnchor="middle" fill="#7dd3fc" fontSize="15" fontWeight="700">N-Turn Coil</text>
          <text x="417" y="152" textAnchor="middle" fill="#cbd5e1" fontSize="12">Induced e = −N dΦ/dt</text>
          <text x="300" y="252" textAnchor="middle" fill="#fde68a" fontSize="13">Lenz's Law (− sign): Induced current opposes flux change</text>
        </svg>
      )}

      {animationType === 'meas-pmmc' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <path d="M 105 185 A 195 195 0 0 1 495 185" fill="none" stroke="#38bdf8" strokeWidth="5" />
          <line x1="300" y1="205" x2="395" y2="95" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" className="eu-pulse-dot" />
          <circle cx="300" cy="205" r="14" fill="#cbd5e1" />
          <text x="150" y="128" fill="#6ee7b7" fontSize="13" fontWeight="700">PMMC: Linear Scale</text>
          <text x="450" y="128" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="700">MI: Cramped I²</text>
          <text x="300" y="248" textAnchor="middle" fill="#e2e8f0" fontSize="13">PMMC → DC Avg Only  |  MI → AC &amp; DC RMS</text>
        </svg>
      )}

      {animationType === 'meas-bridge' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <polygon points="300,36 460,132 300,228 140,132" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="12 6" className="eu-flow-slow" />
          <line x1="140" y1="132" x2="460" y2="132" stroke="#fbbf24" strokeWidth="3" />
          <circle cx="300" cy="132" r="24" fill="#065f46" stroke="#34d399" strokeWidth="3" className="eu-pulse-dot" />
          <text x="300" y="137" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">G = 0</text>
          <text x="200" y="76" fill="#7dd3fc" fontSize="15" fontWeight="700">P</text>
          <text x="392" y="76" fill="#7dd3fc" fontSize="15" fontWeight="700">Q</text>
          <text x="200" y="198" fill="#7dd3fc" fontSize="15" fontWeight="700">R</text>
          <text x="392" y="198" fill="#6ee7b7" fontSize="15" fontWeight="700">S (Rx)</text>
          <text x="300" y="262" textAnchor="middle" fill="#cbd5e1" fontSize="13">Balanced Bridge: P · S = Q · R  (Galvanometer I_g = 0)</text>
        </svg>
      )}

      {animationType === 'elec-opamp' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <polygon points="240,68 410,136 240,204" fill="#1e293b" stroke="#db2777" strokeWidth="4" />
          <text x="260" y="114" fill="#f9a8d4" fontSize="18" fontWeight="700">−</text>
          <text x="260" y="168" fill="#6ee7b7" fontSize="18" fontWeight="700">+</text>
          <line x1="70" y1="108" x2="240" y2="108" stroke="#38bdf8" strokeWidth="4" strokeDasharray="10 6" className="eu-flow-fast" />
          <path d="M 185 108 L 185 40 L 455 40 L 455 136 L 410 136" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="10 6" className="eu-flow-med" />
          <rect x="285" y="24" width="76" height="32" rx="6" fill="#78350f" stroke="#fbbf24" strokeWidth="2" />
          <text x="323" y="45" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">R_f</text>
          <rect x="105" y="92" width="60" height="32" rx="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
          <text x="135" y="113" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">R₁</text>
          <line x1="410" y1="136" x2="535" y2="136" stroke="#34d399" strokeWidth="4" strokeDasharray="10 6" className="eu-flow-fast" />
          <text x="300" y="250" textAnchor="middle" fill="#fbcfe8" fontSize="14" fontWeight="700">Virtual Short (V− ≈ V+)  |  Gain Av = −R_f / R₁</text>
        </svg>
      )}

      {animationType === 'elec-gates' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="70" y="68" width="180" height="128" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
          <text x="160" y="118" textAnchor="middle" fill="#7dd3fc" fontSize="20" fontWeight="700">NAND</text>
          <text x="160" y="148" textAnchor="middle" fill="#e2e8f0" fontSize="13">Universal Gate</text>
          <text x="160" y="172" textAnchor="middle" fill="#94a3b8" fontSize="12">NOT=1 · AND=2 · OR=3</text>
          <rect x="350" y="68" width="180" height="128" rx="14" fill="#1e293b" stroke="#a78bfa" strokeWidth="3" />
          <text x="440" y="118" textAnchor="middle" fill="#ddd6fe" fontSize="20" fontWeight="700">NOR</text>
          <text x="440" y="148" textAnchor="middle" fill="#e2e8f0" fontSize="13">Universal Gate</text>
          <text x="440" y="172" textAnchor="middle" fill="#94a3b8" fontSize="12">XOR=4 NAND / 5 NOR</text>
          <circle cx="300" cy="132" r="14" fill="#f43f5e" className="eu-pulse-dot" />
          <text x="300" y="248" textAnchor="middle" fill="#fde68a" fontSize="13">De Morgan: (A·B)' = A' + B'   |   (A+B)' = A' · B'</text>
        </svg>
      )}

      {animationType === 'pe-scr' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="80" y1="210" x2="520" y2="210" stroke="#64748b" strokeWidth="2" />
          <line x1="160" y1="40" x2="160" y2="230" stroke="#64748b" strokeWidth="2" />
          <path d="M 160 210 Q 340 205 420 175 Q 350 140 315 100 L 315 48" fill="none" stroke="#fb923c" strokeWidth="5" />
          <circle cx="315" cy="95" r="8" fill="#34d399" className="eu-pulse-dot" />
          <circle cx="315" cy="128" r="8" fill="#fbbf24" className="eu-pulse-dot" />
          <text x="345" y="96" fill="#6ee7b7" fontSize="13" fontWeight="700">I_L (Latching · Turn-ON)</text>
          <text x="345" y="132" fill="#fde68a" fontSize="13" fontWeight="700">I_H (Holding · Turn-OFF)</text>
          <text x="300" y="254" textAnchor="middle" fill="#e2e8f0" fontSize="14">Always I_L &gt; I_H  |  SCR: 4-Layer (PNPN), 3-Junction</text>
        </svg>
      )}

      {animationType === 'pe-chopper' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <path d="M 60 190 L 60 95 L 180 95 L 180 190 L 280 190 L 280 95 L 400 95 L 400 190 L 520 190" fill="none" stroke="#38bdf8" strokeWidth="5" />
          <line x1="60" y1="138" x2="520" y2="138" stroke="#34d399" strokeWidth="3" strokeDasharray="10 6" className="eu-flow-fast" />
          <text x="120" y="82" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="700">T_on (D = T_on / T)</text>
          <text x="460" y="128" textAnchor="middle" fill="#6ee7b7" fontSize="13" fontWeight="700">Avg V_o</text>
          <text x="300" y="248" textAnchor="middle" fill="#fde68a" fontSize="14">Buck: V_o = D·V_s   |   Boost: V_o = V_s / (1 − D)</text>
        </svg>
      )}

      {animationType === 'dp-8085' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <rect x="65" y="75" width="165" height="120" rx="12" fill="#0f766e" stroke="#5eead4" strokeWidth="3" />
          <text x="147" y="126" textAnchor="middle" fill="#fff" fontSize="19" fontWeight="700">8085 CPU</text>
          <text x="147" y="152" textAnchor="middle" fill="#ccfbf1" fontSize="12">8-bit Data · 16-bit Addr</text>
          <line x1="230" y1="112" x2="365" y2="112" stroke="#38bdf8" strokeWidth="5" strokeDasharray="10 6" className="eu-flow-fast" />
          <line x1="230" y1="158" x2="365" y2="158" stroke="#fbbf24" strokeWidth="5" strokeDasharray="10 6" className="eu-flow-med" />
          <rect x="365" y="75" width="165" height="120" rx="12" fill="#1e293b" stroke="#60a5fa" strokeWidth="3" />
          <text x="447" y="124" textAnchor="middle" fill="#93c5fd" fontSize="17" fontWeight="700">64 KB RAM</text>
          <text x="447" y="148" textAnchor="middle" fill="#cbd5e1" fontSize="12">2¹⁶ Address Locations</text>
          <text x="300" y="248" textAnchor="middle" fill="#fde68a" fontSize="13">Priority: TRAP &gt; RST 7.5 &gt; RST 6.5 &gt; RST 5.5 &gt; INTR</text>
        </svg>
      )}

      {animationType === 'dp-sampling' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <path d="M 60 140 Q 125 55 190 140 T 320 140 T 450 140 T 540 140" fill="none" stroke="#38bdf8" strokeWidth="4" />
          {[95, 140, 185, 230, 275, 320, 365, 410, 455, 500].map((x) => (
            <line key={x} x1={x} y1="140" x2={x} y2="95" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="4 4" className="eu-pulse-dot" />
          ))}
          <text x="300" y="232" textAnchor="middle" fill="#6ee7b7" fontSize="15" fontWeight="700">Nyquist Theorem: f_s ≥ 2 f_m</text>
          <text x="300" y="256" textAnchor="middle" fill="#cbd5e1" fontSize="12">If f_s &lt; 2 f_m → Aliasing Distortion</text>
        </svg>
      )}

      {animationType === 're-solar' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="80" y1="205" x2="520" y2="205" stroke="#64748b" strokeWidth="2" />
          <line x1="95" y1="45" x2="95" y2="220" stroke="#64748b" strokeWidth="2" />
          <path d="M 95 75 L 360 75 Q 435 80 450 140 L 460 205" fill="none" stroke="#38bdf8" strokeWidth="5" />
          <circle cx="408" cy="92" r="10" fill="#22c55e" className="eu-pulse-dot" />
          <text x="415" y="64" textAnchor="middle" fill="#86efac" fontSize="13" fontWeight="700">MPP (V_mp, I_mp)</text>
          <text x="145" y="64" fill="#7dd3fc" fontSize="12">I_sc</text>
          <text x="470" y="224" fill="#cbd5e1" fontSize="12">V_oc</text>
          <text x="300" y="255" textAnchor="middle" fill="#fde68a" fontSize="13">Fill Factor FF = (V_mp · I_mp) / (V_oc · I_sc)</text>
        </svg>
      )}

      {animationType === 're-wind' && (
        <svg viewBox="0 0 600 280" className="eu-svg">
          <rect width="600" height="280" rx="14" fill="#0f172a" />
          <line x1="55" y1="95" x2="215" y2="95" stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" className="eu-flow-fast" />
          <line x1="55" y1="135" x2="215" y2="135" stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" className="eu-flow-fast" />
          <line x1="295" y1="130" x2="295" y2="230" stroke="#94a3b8" strokeWidth="10" />
          <g transform="translate(295,122)">
            <g className="eu-spin-slow">
              <line x1="0" y1="0" x2="0" y2="-70" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              <line x1="0" y1="0" x2="60" y2="35" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              <line x1="0" y1="0" x2="-60" y2="35" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
            </g>
            <circle r="11" fill="#fff" />
          </g>
          <text x="455" y="122" textAnchor="middle" fill="#86efac" fontSize="15" fontWeight="700">Betz Limit: 59.3%</text>
          <text x="455" y="148" textAnchor="middle" fill="#e2e8f0" fontSize="13">P = ½ ρ A v³ Cₚ</text>
          <text x="300" y="260" textAnchor="middle" fill="#fde68a" fontSize="13">Double wind speed → 8× Power (Cubic Law!)</text>
        </svg>
      )}
    </div>
  );
}

