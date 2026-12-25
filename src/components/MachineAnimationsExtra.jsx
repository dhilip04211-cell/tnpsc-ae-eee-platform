import React from 'react';

/* Extra dedicated animated diagrams so every single Unit V syllabus point & example has its own clear visualization. */

function ExtraBackdrop({ badge, subtitle }) {
  return (
    <>
      <rect width="800" height="450" fill="#0b1526" />
      <rect width="800" height="450" fill="url(#bpGrid)" />
      {badge && (
        <g transform="translate(26, 20)">
          <rect
            width={Math.max(160, badge.length * 7.8 + 28)}
            height="26"
            rx="13"
            fill="rgba(56,189,248,0.14)"
            stroke="rgba(56,189,248,0.48)"
          />
          <text x="14" y="17" fill="#7dd3fc" fontSize="11.5" fontWeight="700" letterSpacing="0.05em">
            {badge}
          </text>
        </g>
      )}
      {subtitle && (
        <text x="774" y="38" textAnchor="end" fill="#94a3b8" fontSize="11.5" fontWeight="600">
          {subtitle}
        </text>
      )}
    </>
  );
}

/* Step-by-Step Animated Worked Example Whiteboard */
export function WorkedExampleBoard({ props }) {
  const title = props?.title || 'Worked Example';
  const given = props?.given || [];
  const steps = props?.steps || [];
  const answer = props?.answer || '';
  const note = props?.note || '';

  return (
    <>
      <ExtraBackdrop badge="SOLVED WORKED EXAMPLE" subtitle="Step-by-Step Calculation" />
      <g transform="translate(46, 68)">
        <rect width="708" height="346" rx="16" fill="rgba(15,23,42,0.88)" stroke="rgba(56,189,248,0.35)" strokeWidth="2" />
        {/* Header */}
        <rect x="0" y="0" width="708" height="50" rx="16" fill="rgba(30,58,138,0.48)" />
        <text x="26" y="32" fill="#fbbf24" fontSize="16" fontWeight="800">
          {title}
        </text>

        {/* Left: Given Box */}
        <g transform="translate(24, 68)">
          <rect width="222" height="202" rx="12" fill="rgba(30,41,59,0.75)" stroke="rgba(148,163,184,0.28)" />
          <text x="16" y="28" fill="#38bdf8" fontSize="13" fontWeight="800" letterSpacing="0.04em">
            GIVEN DATA
          </text>
          {given.map((line, i) => (
            <text key={i} x="16" y={58 + i * 32} fill="#e2e8f0" fontSize="13" fontWeight="600">
              • {line}
            </text>
          ))}
        </g>

        {/* Right: Animated Steps */}
        <g transform="translate(266, 68)">
          <rect width="418" height="202" rx="12" fill="rgba(30,41,59,0.55)" stroke="rgba(148,163,184,0.22)" />
          <text x="18" y="28" fill="#4ade80" fontSize="13" fontWeight="800" letterSpacing="0.04em">
            STEP-BY-STEP SOLUTION
          </text>
          {steps.map((st, i) => (
            <g
              key={i}
              transform={`translate(18, ${48 + i * 38})`}
              className={`anim-step-reveal anim-step-d${Math.min(i + 1, 4)}`}
            >
              <circle cx="11" cy="8" r="11" fill="#0284c7" />
              <text x="11" y="12" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">
                {i + 1}
              </text>
              <text x="30" y="12" fill="#f1f5f9" fontSize="13.2" fontWeight="600">
                {st}
              </text>
            </g>
          ))}
        </g>

        {/* Answer Banner */}
        <g transform="translate(24, 284)">
          <rect width="660" height="46" rx="10" fill="rgba(34,197,94,0.18)" stroke="#4ade80" strokeWidth="1.8" />
          <text x="20" y="29" fill="#4ade80" fontSize="16" fontWeight="900">
            ✓ ANSWER: {answer}
          </text>
          {note && (
            <text x="642" y="28" textAnchor="end" fill="#fde68a" fontSize="11.5" fontWeight="700">
              {note}
            </text>
          )}
        </g>
      </g>
    </>
  );
}

/* DC Excitation Methods (Separate, Shunt, Series, Short- & Long-Shunt Compound) */
export function DcExcitationAnim() {
  const cards = [
    { x: 42, y: 74, w: 170, h: 165, title: 'Separately Excited', color: '#38bdf8', desc: 'Independent DC supply', sub: 'Wide voltage control' },
    { x: 226, y: 74, w: 170, h: 165, title: 'Shunt Excited', color: '#4ade80', desc: 'Field ∥ Armature', sub: 'Many turns, thin wire' },
    { x: 410, y: 74, w: 170, h: 165, title: 'Series Excited', color: '#fbbf24', desc: 'Field in series (Ia)', sub: 'Few turns, thick wire' },
    { x: 594, y: 74, w: 164, h: 165, title: 'Compound', color: '#c084fc', desc: 'Shunt + Series fields', sub: 'Short & Long Shunt' }
  ];
  return (
    <>
      <ExtraBackdrop badge="DC EXCITATION METHODS" subtitle="Self-Excited requires Residual Magnetism" />
      {cards.map(c => (
        <g key={c.title} transform={`translate(${c.x}, ${c.y})`}>
          <rect width={c.w} height={c.h} rx="12" fill="rgba(15,23,42,0.85)" stroke={c.color} strokeWidth="2" />
          <text x={c.w / 2} y="24" textAnchor="middle" fill={c.color} fontSize="13" fontWeight="800">
            {c.title}
          </text>
          {/* Mini schematic */}
          <g transform={`translate(${c.w / 2 - 22}, 68)`}>
            <circle cx="0" cy="0" r="18" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
            <text x="0" y="5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">A</text>
            {/* Current animation dot */}
            <circle className="anim-pulse-dot" cx="0" cy="-22" r="4" fill={c.color} />
            <rect x="28" y="-14" width="16" height="28" rx="4" fill="none" stroke={c.color} strokeWidth="2.5" />
            <line x1="18" y1="0" x2="28" y2="0" stroke={c.color} strokeWidth="2" />
            <line x1="0" y1="18" x2="0" y2="30" stroke="#94a3b8" strokeWidth="2" />
            <line x1="0" y1="-18" x2="0" y2="-30" stroke="#94a3b8" strokeWidth="2" />
          </g>
          <text x={c.w / 2} y="128" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="700">{c.desc}</text>
          <text x={c.w / 2} y="147" textAnchor="middle" fill="#94a3b8" fontSize="10.5">{c.sub}</text>
        </g>
      ))}
      <g transform="translate(42, 260)">
        <rect width="716" height="150" rx="14" fill="rgba(15,23,42,0.82)" stroke="rgba(148,163,184,0.28)" />
        <text x="24" y="32" fill="#fbbf24" fontSize="14.5" fontWeight="800">Compound Winding Connection Rule (Short-Shunt vs Long-Shunt)</text>
        <g transform="translate(24, 52)">
          <rect width="320" height="78" rx="10" fill="rgba(56,189,248,0.11)" />
          <text x="16" y="25" fill="#38bdf8" fontSize="13" fontWeight="800">Short-Shunt Compound</text>
          <text x="16" y="46" fill="#e2e8f0" fontSize="12">Shunt field connected directly across Armature.</text>
          <text x="16" y="64" fill="#94a3b8" fontSize="11.5">Ish = (V + IL·Rse) / Rsh  (for Generator)</text>
        </g>
        <g transform="translate(366, 52)">
          <rect width="326" height="78" rx="10" fill="rgba(192,132,252,0.11)" />
          <text x="16" y="25" fill="#c084fc" fontSize="13" fontWeight="800">Long-Shunt Compound</text>
          <text x="16" y="46" fill="#e2e8f0" fontSize="12">Shunt field across Armature + Series field.</text>
          <text x="16" y="64" fill="#94a3b8" fontSize="11.5">Ish = V / Rsh  |  Ia = IL + Ish</text>
        </g>
      </g>
    </>
  );
}

/* DC Generator OCC, Critical Resistance, Internal & External Characteristics */
export function DcGenCurvesAnim() {
  return (
    <>
      <ExtraBackdrop badge="DC GENERATOR: OCC · INTERNAL · EXTERNAL" subtitle="Rf < Rc  &  N > Nc for Build-Up" />
      {/* Left: OCC & Critical Resistance */}
      <g transform="translate(46, 78)">
        <rect width="342" height="328" rx="12" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="171" y="28" textAnchor="middle" fill="#38bdf8" fontSize="13.5" fontWeight="800">1. OCC &amp; Critical Resistance (Rc)</text>
        <line x1="48" y1="274" x2="314" y2="274" stroke="#94a3b8" strokeWidth="2" />
        <line x1="48" y1="274" x2="48" y2="52" stroke="#94a3b8" strokeWidth="2" />
        {/* Residual voltage start */}
        <path className="anim-draw-line" d="M 48 258 Q 100 105 304 82" fill="none" stroke="#38bdf8" strokeWidth="3.8" />
        <text x="58" y="256" fill="#fde68a" fontSize="10.5" fontWeight="700">Er (Residual)</text>
        {/* Field line Rf < Rc */}
        <line x1="48" y1="274" x2="292" y2="66" stroke="#4ade80" strokeWidth="2.6" />
        <text x="234" y="132" fill="#4ade80" fontSize="11.5" fontWeight="800">Rf &lt; Rc ✓</text>
        {/* Critical tangent Rc */}
        <line x1="48" y1="274" x2="180" y2="48" stroke="#fb7185" strokeWidth="2.2" strokeDasharray="6 4" />
        <text x="122" y="72" fill="#fb7185" fontSize="11" fontWeight="800">Rc (Tangent)</text>
        <circle className="anim-pulse-dot" cx="256" cy="96" r="6" fill="#fbbf24" />
        <text x="178" y="304" textAnchor="middle" fill="#cbd5e1" fontSize="11.5">Field Current (If)</text>
        <text x="22" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" transform="rotate(-90 22 164)">No-Load E0</text>
      </g>

      {/* Right: Internal & External Curves */}
      <g transform="translate(412, 78)">
        <rect width="342" height="328" rx="12" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="171" y="28" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="800">2. Internal &amp; External Curves</text>
        <line x1="48" y1="274" x2="314" y2="274" stroke="#94a3b8" strokeWidth="2" />
        <line x1="48" y1="274" x2="48" y2="52" stroke="#94a3b8" strokeWidth="2" />
        {/* No-load E0 */}
        <line x1="48" y1="84" x2="296" y2="84" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="292" y="76" textAnchor="end" fill="#94a3b8" fontSize="10.5">E0 (No-load)</text>
        {/* Over-compound rising */}
        <path className="anim-draw-line" d="M 48 84 Q 160 66 286 78" fill="none" stroke="#c084fc" strokeWidth="2.8" strokeDasharray="6 4" />
        <text x="190" y="64" fill="#c084fc" fontSize="10.5" fontWeight="700">Over-Compound</text>
        {/* Internal (Eg vs Ia) */}
        <path className="anim-draw-line" d="M 48 84 Q 180 100 286 146" fill="none" stroke="#38bdf8" strokeWidth="3.2" />
        <text x="215" y="114" fill="#38bdf8" fontSize="11" fontWeight="700">Internal (Eg)</text>
        {/* External (V vs IL) drooping */}
        <path className="anim-draw-line" d="M 48 84 Q 190 120 264 218" fill="none" stroke="#4ade80" strokeWidth="3.5" />
        <text x="180" y="182" fill="#4ade80" fontSize="11" fontWeight="700">External (V = Eg−IaRa)</text>
        <text x="178" y="304" textAnchor="middle" fill="#cbd5e1" fontSize="11.5">Load Current (IL / Ia)</text>
        <text x="22" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" transform="rotate(-90 22 164)">Voltage (V)</text>
      </g>
    </>
  );
}

/* DC Braking 3-Mode Dedicated Visual */
export function DcBrakingAnim() {
  const items = [
    {
      x: 38,
      title: '1. Regenerative',
      badge: 'Eb > V (Downhill)',
      color: '#4ade80',
      flow: 'Motor → Supply (Returns Energy!)',
      p1: 'Highest efficiency',
      p2: 'Cannot stop to 0 rpm alone'
    },
    {
      x: 282,
      title: '2. Dynamic (Rheostatic)',
      badge: 'R_brake Connected',
      color: '#38bdf8',
      flow: 'Armature → Resistor (Heat Loss)',
      p1: 'Supply disconnected',
      p2: 'Smooth, safe braking'
    },
    {
      x: 526,
      title: '3. Plugging (Reverse)',
      badge: 'V + Eb ≈ 2V (FASTEST)',
      color: '#fb7185',
      flow: 'Armature Reversed while Running!',
      p1: 'Huge I²R heat & shock',
      p2: 'Extra resistor mandatory'
    }
  ];
  return (
    <>
      <ExtraBackdrop badge="DC MOTOR ELECTRIC BRAKING" subtitle="Compare Current Flow & Stopping Torque" />
      {items.map(it => (
        <g key={it.title} transform={`translate(${it.x}, 82)`}>
          <rect width="234" height="320" rx="14" fill="rgba(15,23,42,0.86)" stroke={it.color} strokeWidth="2.2" />
          <text x="117" y="32" textAnchor="middle" fill={it.color} fontSize="15" fontWeight="800">{it.title}</text>
          <rect x="24" y="46" width="186" height="24" rx="12" fill="rgba(255,255,255,0.08)" />
          <text x="117" y="62" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">{it.badge}</text>
          {/* Mini Armature + Arrow */}
          <g transform="translate(117, 148)">
            <circle r="44" fill="#1e293b" stroke={it.color} strokeWidth="3" />
            <text y="5" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800">M / G</text>
            <g className="anim-flux-flow">
              <line
                x1={it.title.startsWith('1') ? 48 : -86}
                y1="0"
                x2={it.title.startsWith('1') ? 90 : -46}
                y2="0"
                stroke={it.color}
                strokeWidth="4"
                strokeDasharray="6 4"
                markerEnd={it.title.startsWith('1') ? 'url(#arrowGreen)' : 'url(#arrowAmber)'}
              />
            </g>
          </g>
          <text x="117" y="226" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="700">{it.flow}</text>
          <text x="20" y="262" fill="#e2e8f0" fontSize="12">• {it.p1}</text>
          <text x="20" y="286" fill="#e2e8f0" fontSize="12">• {it.p2}</text>
        </g>
      ))}
    </>
  );
}

/* DC Testing: Swinburne, Hopkinson, Brake Test & Losses */
export function DcTestingAnim() {
  return (
    <>
      <ExtraBackdrop badge="DC MACHINE TESTING & LOSSES" subtitle="Max Efficiency: Ia²Ra = W_const" />
      <g transform="translate(40, 82)">
        {/* Top Row: Swinburne vs Hopkinson */}
        <rect width="348" height="162" rx="12" fill="rgba(15,23,42,0.85)" stroke="#fbbf24" strokeWidth="2" />
        <text x="18" y="28" fill="#fbbf24" fontSize="14.5" fontWeight="800">Swinburne’s Test (No-Load)</text>
        <text x="18" y="54" fill="#e2e8f0" fontSize="12.5">• Very low power drawn (economical)</text>
        <text x="18" y="78" fill="#e2e8f0" fontSize="12.5">• W_const = V·I0 − Ia0²·Ra</text>
        <text x="18" y="102" fill="#fb7185" fontSize="12.5" fontWeight="800">✘ CANNOT test DC SERIES motor!</text>
        <text x="18" y="126" fill="#94a3b8" fontSize="11.5">✘ Cannot measure full-load temp rise</text>
        <text x="18" y="146" fill="#4ade80" fontSize="11.5" fontWeight="700">Predicts η at any desired load</text>
      </g>

      <g transform="translate(412, 82)">
        <rect width="348" height="162" rx="12" fill="rgba(15,23,42,0.85)" stroke="#4ade80" strokeWidth="2" />
        <text x="18" y="28" fill="#4ade80" fontSize="14.5" fontWeight="800">Hopkinson’s (Back-to-Back)</text>
        <text x="18" y="54" fill="#e2e8f0" fontSize="12.5">• 2 identical coupled machines (M + G)</text>
        <text x="18" y="78" fill="#e2e8f0" fontSize="12.5">• Full-load test + accurate temp rise!</text>
        <text x="18" y="102" fill="#38bdf8" fontSize="12.5" fontWeight="700">✔ Supply feeds ONLY total losses</text>
        <text x="18" y="126" fill="#94a3b8" fontSize="11.5">Also: Brake test (small motors, pulley)</text>
        <text x="18" y="146" fill="#94a3b8" fontSize="11.5">&amp; Retardation test (large machines)</text>
      </g>

      {/* Bottom: Losses Breakdown Bar */}
      <g transform="translate(40, 268)">
        <rect width="720" height="136" rx="14" fill="rgba(15,23,42,0.85)" stroke="rgba(148,163,184,0.28)" />
        <text x="22" y="30" fill="#38bdf8" fontSize="14" fontWeight="800">DC Machine Losses Breakdown</text>
        <g transform="translate(22, 48)">
          <rect className="anim-bar-grow" width="215" height="36" rx="6" fill="#f59e0b" />
          <text x="108" y="23" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900">Constant: Iron + Mech</text>
          <rect className="anim-bar-grow" x="225" width="230" height="36" rx="6" fill="#38bdf8" />
          <text x="340" y="23" textAnchor="middle" fill="#082f49" fontSize="12" fontWeight="900">Variable: Arm. Cu (Ia²Ra)</text>
          <rect className="anim-bar-grow" x="465" width="210" height="36" rx="6" fill="#fb7185" />
          <text x="570" y="23" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">Stray Load (~1%)</text>
        </g>
        <text x="360" y="114" textAnchor="middle" fill="#4ade80" fontSize="14.5" fontWeight="800">
          Maximum Efficiency Condition:  Ia² · Ra = W_const  ⇒  Ia = √(W_const / Ra)
        </text>
      </g>
    </>
  );
}

/* Transformer Equivalent Circuit & Phasor Diagram */
export function TransformerEquivPhasorAnim() {
  return (
    <>
      <ExtraBackdrop badge="EQUIVALENT CIRCUIT & PHASOR DIAGRAM" subtitle="Referred to Primary: Z2′ = (N1/N2)² · Z2" />
      {/* Left: Approximate Equivalent Circuit */}
      <g transform="translate(38, 86)">
        <rect width="420" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="28" fill="#38bdf8" fontSize="13.5" fontWeight="800">Approximate Equivalent Circuit (Primary Side)</text>
        {/* Top wire */}
        <line x1="30" y1="100" x2="170" y2="100" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Req box */}
        <rect x="170" y="88" width="66" height="24" rx="4" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.5" />
        <text x="203" y="105" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="800">Req</text>
        <line x1="236" y1="100" x2="262" y2="100" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Xeq box */}
        <rect x="262" y="88" width="66" height="24" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
        <text x="295" y="105" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="800">jXeq</text>
        <line x1="328" y1="100" x2="390" y2="100" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Load ZL' */}
        <rect x="372" y="138" width="32" height="90" rx="4" fill="#1e293b" stroke="#4ade80" strokeWidth="2.5" />
        <text x="388" y="187" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="800" transform="rotate(-90 388 187)">Load ZL′</text>
        <line x1="390" y1="100" x2="390" y2="138" stroke="#e2e8f0" strokeWidth="2.5" />
        <line x1="390" y1="228" x2="390" y2="264" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Bottom wire */}
        <line x1="30" y1="264" x2="390" y2="264" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Shunt branch R0 || X0 */}
        <line x1="96" y1="100" x2="96" y2="146" stroke="#fb7185" strokeWidth="2" />
        <rect x="64" y="146" width="30" height="72" rx="4" fill="#1e293b" stroke="#fb7185" strokeWidth="2" />
        <text x="79" y="186" textAnchor="middle" fill="#fb7185" fontSize="10.5" fontWeight="800">R0</text>
        <rect x="102" y="146" width="30" height="72" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
        <text x="117" y="186" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="800">X0</text>
        <line x1="79" y1="146" x2="117" y2="146" stroke="#94a3b8" strokeWidth="2" />
        <line x1="79" y1="218" x2="117" y2="218" stroke="#94a3b8" strokeWidth="2" />
        <line x1="96" y1="218" x2="96" y2="264" stroke="#fb7185" strokeWidth="2" />
        <text x="98" y="294" textAnchor="middle" fill="#94a3b8" fontSize="11">I0 = Iw + jIm (from OC test)</text>
        <text x="274" y="294" textAnchor="middle" fill="#fbbf24" fontSize="11">Req, Xeq (from SC test)</text>
        <text x="34" y="184" fill="#fbbf24" fontSize="13" fontWeight="800">V1</text>
      </g>

      {/* Right: Phasor Diagram */}
      <g transform="translate(480, 86)">
        <rect width="282" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="141" y="28" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="800">Phasor Diagram (No-Load + Load)</text>
        <g transform="translate(92, 198)">
          {/* Flux horizontal */}
          <line x1="0" y1="0" x2="146" y2="0" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#arrowCyan)" />
          <text x="150" y="4" fill="#38bdf8" fontSize="12" fontWeight="800">Φm</text>
          {/* Magnetizing Im */}
          <line x1="0" y1="0" x2="72" y2="0" stroke="#4ade80" strokeWidth="2.5" markerEnd="url(#arrowGreen)" />
          <text x="64" y="18" fill="#4ade80" fontSize="11" fontWeight="700">Im</text>
          {/* E1 / V1 leads Φm by 90° */}
          <line x1="0" y1="0" x2="0" y2="-130" stroke="#fbbf24" strokeWidth="3.5" markerEnd="url(#arrowAmber)" />
          <text x="-8" y="-128" textAnchor="end" fill="#fbbf24" fontSize="12" fontWeight="800">V1</text>
          {/* Core loss Iw */}
          <line x1="0" y1="0" x2="0" y2="-52" stroke="#fb7185" strokeWidth="2.5" markerEnd="url(#arrowRose)" />
          <text x="-8" y="-44" textAnchor="end" fill="#fb7185" fontSize="10.5" fontWeight="700">Iw</text>
          {/* No-load I0 */}
          <line x1="0" y1="0" x2="72" y2="-52" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="4 3" markerEnd="url(#arrowCyan)" />
          <text x="78" y="-50" fill="#e2e8f0" fontSize="11" fontWeight="700">I0 (75°–85°)</text>
          {/* E2 lags Φm by 90° */}
          <line x1="0" y1="0" x2="0" y2="82" stroke="#c084fc" strokeWidth="3" markerEnd="url(#arrowAmber)" />
          <text x="-8" y="80" textAnchor="end" fill="#c084fc" fontSize="11.5" fontWeight="700">E1, E2</text>
        </g>
        <text x="141" y="296" textAnchor="middle" fill="#94a3b8" fontSize="10.5">Very low No-Load PF → Use LPF Wattmeter!</text>
      </g>
    </>
  );
}

/* Transformer 24-Hour All-Day Efficiency Profile */
export function TransformerAllDayAnim() {
  const slots = [
    { label: '0–6h', load: 0.25, h: 42, color: '#38bdf8' },
    { label: '6–12h', load: 0.65, h: 108, color: '#4ade80' },
    { label: '12–18h', load: 0.90, h: 152, color: '#fbbf24' },
    { label: '18–24h', load: 0.50, h: 86, color: '#c084fc' }
  ];
  return (
    <>
      <ExtraBackdrop badge="ALL-DAY EFFICIENCY (24h kWh)" subtitle="AE 2026 Q196: Amount + Duration of Load" />
      <g transform="translate(52, 84)">
        <rect width="415" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="207" y="30" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="800">Typical 24-Hour Distribution Load Curve</text>
        <line x1="48" y1="252" x2="386" y2="252" stroke="#94a3b8" strokeWidth="2" />
        {/* Continuous Core Loss band */}
        <rect x="49" y="228" width="336" height="23" fill="rgba(251,113,133,0.28)" />
        <text x="380" y="244" textAnchor="end" fill="#fb7185" fontSize="10.5" fontWeight="800">24 × Pi Core Loss (ALWAYS ON)</text>
        {slots.map((s, i) => (
          <g key={s.label} transform={`translate(${66 + i * 80}, 0)`}>
            <rect className="anim-bar-grow" x="0" y={228 - s.h} width="54" height={s.h} rx="6" fill={s.color} opacity="0.88" />
            <text x="27" y={220 - s.h} textAnchor="middle" fill="#fff" fontSize="11.5" fontWeight="800">{Math.round(s.load * 100)}%</text>
            <text x="27" y="274" textAnchor="middle" fill="#cbd5e1" fontSize="11">{s.label}</text>
          </g>
        ))}
        <text x="207" y="300" textAnchor="middle" fill="#94a3b8" fontSize="11">Distribution Tx designed with LOW Pi → peak η at 50–60%</text>
      </g>
      <g transform="translate(490, 84)">
        <rect width="272" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#38bdf8" fontSize="14" fontWeight="800">Power vs Distribution Tx</text>
        <rect x="18" y="54" width="236" height="106" rx="10" fill="rgba(56,189,248,0.12)" />
        <text x="30" y="79" fill="#38bdf8" fontSize="13" fontWeight="800">Power Transformer</text>
        <text x="30" y="102" fill="#e2e8f0" fontSize="12">• Commercial η (kW basis)</text>
        <text x="30" y="122" fill="#e2e8f0" fontSize="12">• Pi ≈ Pcu,FL</text>
        <text x="30" y="142" fill="#4ade80" fontSize="12" fontWeight="700">• Peak η near 90–100% load</text>
        <rect x="18" y="176" width="236" height="114" rx="10" fill="rgba(251,191,36,0.12)" />
        <text x="30" y="201" fill="#fbbf24" fontSize="13" fontWeight="800">Distribution Transformer</text>
        <text x="30" y="224" fill="#e2e8f0" fontSize="12">• All-day η (24h kWh basis)</text>
        <text x="30" y="244" fill="#e2e8f0" fontSize="12">• LOW iron loss Pi</text>
        <text x="30" y="264" fill="#4ade80" fontSize="12" fontWeight="700">• Peak η near 50–60% load</text>
      </g>
    </>
  );
}

/* Transformer Parallel Operation & Load Sharing */
export function TransformerParallelAnim() {
  return (
    <>
      <ExtraBackdrop badge="PARALLEL OPERATION & LOAD SHARING" subtitle="SA = S · ZB / (ZA + ZB)" />
      <g transform="translate(62, 86)">
        <rect width="676" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        {/* Busbars */}
        <line x1="80" y1="68" x2="596" y2="68" stroke="#fbbf24" strokeWidth="5" />
        <text x="338" y="54" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="800">Primary Bus (V1)</text>
        <line x1="80" y1="210" x2="596" y2="210" stroke="#4ade80" strokeWidth="5" />
        <text x="338" y="232" textAnchor="middle" fill="#4ade80" fontSize="12.5" fontWeight="800">Secondary Bus (V2) → Shared Load S</text>
        {/* Tx A */}
        <rect x="148" y="102" width="142" height="74" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
        <text x="219" y="134" textAnchor="middle" fill="#38bdf8" fontSize="15" fontWeight="800">Tx A (ZA)</text>
        <text x="219" y="156" textAnchor="middle" fill="#e2e8f0" fontSize="11.5">Lower Z → More Load!</text>
        <line x1="219" y1="68" x2="219" y2="102" stroke="#e2e8f0" strokeWidth="2.5" />
        <line x1="219" y1="176" x2="219" y2="210" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Tx B */}
        <rect x="386" y="102" width="142" height="74" rx="10" fill="#1e293b" stroke="#c084fc" strokeWidth="3" />
        <text x="457" y="134" textAnchor="middle" fill="#c084fc" fontSize="15" fontWeight="800">Tx B (ZB)</text>
        <text x="457" y="156" textAnchor="middle" fill="#e2e8f0" fontSize="11.5">Higher Z → Less Load</text>
        <line x1="457" y1="68" x2="457" y2="102" stroke="#e2e8f0" strokeWidth="2.5" />
        <line x1="457" y1="176" x2="457" y2="210" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Checklist */}
        <rect x="44" y="250" width="588" height="48" rx="8" fill="rgba(56,189,248,0.12)" />
        <text x="338" y="271" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="800">
          MUST: Same Polarity · Same Voltage Ratio · Same Phase Seq &amp; Vector Group (0° Shift)
        </text>
        <text x="338" y="289" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="700">
          DESIRABLE: Equal p.u. Impedance (kVA proportional sharing) &amp; Equal X/R Ratio
        </text>
      </g>
    </>
  );
}

/* 3-Phase Vector Group Clock Dial */
export function ThreePhaseClockAnim() {
  return (
    <>
      <ExtraBackdrop badge="3φ CONNECTIONS & CLOCK VECTOR GROUPS" subtitle="Each Clock Hour = 30° Phase Shift" />
      <g transform="translate(220, 232)">
        <circle r="138" fill="#172554" stroke="#64748b" strokeWidth="8" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(h => {
          const ang = ((h * 30 - 90) * Math.PI) / 180;
          const x = Math.cos(ang) * 112;
          const y = Math.sin(ang) * 112;
          const hi = h === 0 || h === 1 || h === 6 || h === 11;
          return (
            <text
              key={h}
              x={x}
              y={y + 5}
              textAnchor="middle"
              fill={hi ? '#fbbf24' : '#94a3b8'}
              fontSize={hi ? '15' : '12'}
              fontWeight={hi ? '900' : '600'}
            >
              {h === 0 ? '12' : h}
            </text>
          );
        })}
        {/* HV Hand fixed at 12 */}
        <line x1="0" y1="0" x2="0" y2="-86" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
        {/* LV Hand sweeping Yd11 / Yd1 */}
        <g className="anim-mna-shift">
          <line x1="0" y1="0" x2="0" y2="-70" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle r="8" fill="#e2e8f0" />
        <text y="164" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">HV Reference = 12  |  LV Hour = Phase Shift</text>
      </g>
      <g transform="translate(422, 88)">
        <rect width="338" height="298" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">Standard 3φ Connections</text>
        <text x="20" y="68" fill="#4ade80" fontSize="13" fontWeight="800">• Δ–Y (Step-Up / Generator):</text>
        <text x="34" y="88" fill="#e2e8f0" fontSize="12">Δ traps 3rd harmonics; Y gives neutral</text>
        <text x="20" y="118" fill="#38bdf8" fontSize="13" fontWeight="800">• Y–Δ (Step-Down / Substation):</text>
        <text x="34" y="138" fill="#e2e8f0" fontSize="12">Lowers HV insulation by 1/√3</text>
        <text x="20" y="170" fill="#fbbf24" fontSize="13" fontWeight="800">• Clock Shift Groups:</text>
        <text x="34" y="192" fill="#e2e8f0" fontSize="12">Yy0 / Dd0 = 0°   |   Dd6 / Yy6 = 180°</text>
        <text x="34" y="214" fill="#e2e8f0" fontSize="12">Yd1 = −30° (lag) | Yd11 = +30° (lead)</text>
        <rect x="20" y="232" width="298" height="46" rx="8" fill="rgba(251,113,133,0.14)" />
        <text x="169" y="259" textAnchor="middle" fill="#fb7185" fontSize="11.5" fontWeight="800">⚠ Yd1 CANNOT parallel with Yd11!</text>
      </g>
    </>
  );
}

/* Open-Delta (V-V) & Scott (T-T) Dedicated Visual */
export function ScottOpenDeltaAnim() {
  return (
    <>
      <ExtraBackdrop badge="OPEN-DELTA (V–V) & SCOTT (T–T)" subtitle="V–V: 57.7%  |  Scott Teaser: 86.6% Turns" />
      <g transform="translate(46, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="800">Open-Delta (V–V) Bank</text>
        <g transform="translate(170, 152)">
          <polygon points="0,-78 -86,60 86,60" fill="none" stroke="rgba(251,113,133,0.45)" strokeWidth="2.5" strokeDasharray="6 6" />
          <line x1="0" y1="-78" x2="-86" y2="60" stroke="#38bdf8" strokeWidth="6" />
          <line x1="0" y1="-78" x2="86" y2="60" stroke="#38bdf8" strokeWidth="6" />
          <text x="0" y="82" textAnchor="middle" fill="#fb7185" fontSize="11.5" fontWeight="700">Missing 3rd Unit</text>
          <text x="0" y="18" textAnchor="middle" fill="#4ade80" fontSize="22" fontWeight="900">57.7%</text>
          <text x="0" y="38" textAnchor="middle" fill="#e2e8f0" fontSize="11.5">of full Δ–Δ bank (1/√3)</text>
        </g>
        <text x="170" y="282" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="700">Each unit utilization = √3/2 = 86.6%</text>
      </g>
      <g transform="translate(414, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#fbbf24" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800">Scott (T–T): 3φ → 2φ</text>
        <g transform="translate(170, 152)">
          {/* Main horizontal winding */}
          <line x1="-100" y1="54" x2="100" y2="54" stroke="#4ade80" strokeWidth="7" strokeLinecap="round" />
          <circle cx="0" cy="54" r="6" fill="#fff" />
          <text x="0" y="82" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">Main Tx (50% Center Tap)</text>
          {/* Teaser vertical winding */}
          <line x1="0" y1="54" x2="0" y2="-74" stroke="#fbbf24" strokeWidth="7" strokeLinecap="round" />
          <text x="14" y="-12" fill="#fbbf24" fontSize="12.5" fontWeight="800">Teaser</text>
          <text x="14" y="6" fill="#fde68a" fontSize="12">0.866 · N</text>
          <text x="-102" y="42" fill="#cbd5e1" fontSize="12" fontWeight="700">R</text>
          <text x="94" y="42" fill="#cbd5e1" fontSize="12" fontWeight="700">Y</text>
          <text x="-14" y="-76" fill="#cbd5e1" fontSize="12" fontWeight="700">B</text>
        </g>
        <text x="170" y="282" textAnchor="middle" fill="#e2e8f0" fontSize="12">Used for electric arc furnaces (2φ load)</text>
      </g>
    </>
  );
}

/* IM Circle Diagram & No-Load / Blocked-Rotor Tests */
export function InductionCircleAnim() {
  return (
    <>
      <ExtraBackdrop badge="IM CIRCLE DIAGRAM & TESTS" subtitle="No-Load (≈OC)  |  Blocked-Rotor (≈SC)" />
      <g transform="translate(52, 84)">
        <rect width="388" height="318" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        {/* Semicircle */}
        <path className="anim-draw-line" d="M 86 244 A 136 136 0 0 1 358 244" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" strokeWidth="3.5" />
        {/* Horizontal axis */}
        <line x1="42" y1="244" x2="366" y2="244" stroke="#94a3b8" strokeWidth="2" />
        {/* Output line */}
        <line x1="86" y1="244" x2="318" y2="146" stroke="#4ade80" strokeWidth="3" />
        <text x="278" y="138" fill="#4ade80" fontSize="11.5" fontWeight="800">Output Line (Psc)</text>
        {/* Torque line */}
        <line x1="86" y1="244" x2="318" y2="196" stroke="#fbbf24" strokeWidth="2.6" strokeDasharray="6 4" />
        <text x="256" y="220" fill="#fbbf24" fontSize="11" fontWeight="800">Torque Line</text>
        {/* No-load point */}
        <circle cx="86" cy="244" r="5" fill="#fb7185" />
        <text x="76" y="264" textAnchor="middle" fill="#fb7185" fontSize="11" fontWeight="700">I0 (NL)</text>
        {/* Max power dot */}
        <circle className="anim-pulse-dot" cx="192" cy="112" r="6" fill="#4ade80" />
        <text x="192" y="96" textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="800">Pmax Point</text>
        <text x="200" y="294" textAnchor="middle" fill="#94a3b8" fontSize="11.5">Horizontal = In-phase I  |  Vertical = Vph</text>
      </g>
      <g transform="translate(464, 84)">
        <rect width="296" height="318" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="34" fill="#fbbf24" fontSize="14.5" fontWeight="800">2 Essential IM Tests</text>
        <rect x="18" y="54" width="260" height="106" rx="10" fill="rgba(56,189,248,0.12)" />
        <text x="30" y="79" fill="#38bdf8" fontSize="13.5" fontWeight="800">No-Load Test (s ≈ 0)</text>
        <text x="30" y="102" fill="#e2e8f0" fontSize="12">• Rated V &amp; f, shaft free</text>
        <text x="30" y="122" fill="#e2e8f0" fontSize="12">• Iron + friction/windage loss</text>
        <text x="30" y="142" fill="#7dd3fc" fontSize="12">• Gives R0, X0 &amp; I0</text>
        <rect x="18" y="176" width="260" height="114" rx="10" fill="rgba(251,191,36,0.12)" />
        <text x="30" y="201" fill="#fbbf24" fontSize="13.5" fontWeight="800">Blocked-Rotor Test (s = 1)</text>
        <text x="30" y="224" fill="#e2e8f0" fontSize="12">• Rotor locked, reduced V, rated I</text>
        <text x="30" y="244" fill="#e2e8f0" fontSize="12">• Full-load total copper loss</text>
        <text x="30" y="264" fill="#fde68a" fontSize="12">• Gives Req, Xeq &amp; Isc</text>
      </g>
    </>
  );
}

/* Induction Motor Speed Control (V/f + Kramer + Scherbius) */
export function InductionSpeedAnim() {
  return (
    <>
      <ExtraBackdrop badge="IM SPEED CONTROL: V/f · KRAMER · SCHERBIUS" subtitle="Ns = 120f/P" />
      <g transform="translate(52, 86)">
        <rect width="366" height="314" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="183" y="28" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="800">Constant V/f Inverter Drive</text>
        <line x1="48" y1="252" x2="338" y2="252" stroke="#94a3b8" strokeWidth="2" />
        <line x1="196" y1="54" x2="196" y2="252" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" />
        <text x="196" y="272" textAnchor="middle" fill="#fbbf24" fontSize="11.5" fontWeight="800">Base Freq (fb)</text>
        <path className="anim-draw-line" d="M 48 118 L 196 118 Q 256 122 332 178" fill="none" stroke="#38bdf8" strokeWidth="4" />
        <path className="anim-draw-line" d="M 48 250 L 196 138 L 332 138" fill="none" stroke="#4ade80" strokeWidth="4" />
        <text x="120" y="106" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">Const Torque</text>
        <text x="272" y="128" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="800">Const Power</text>
        <text x="183" y="296" textAnchor="middle" fill="#94a3b8" fontSize="11">V/f = constant keeps flux Φm constant!</text>
      </g>
      <g transform="translate(442, 86)">
        <rect width="314" height="314" rx="14" fill="rgba(15,23,42,0.86)" stroke="rgba(148,163,184,0.28)" />
        <text x="20" y="32" fill="#fbbf24" fontSize="14" fontWeight="800">Slip-Power Recovery Drives</text>
        <rect x="18" y="54" width="278" height="74" rx="10" fill="rgba(56,189,248,0.12)" />
        <text x="30" y="79" fill="#38bdf8" fontSize="13.5" fontWeight="800">Kramer Drive</text>
        <text x="30" y="101" fill="#e2e8f0" fontSize="12">SUB-synchronous ONLY (&lt; Ns)</text>
        <text x="30" y="118" fill="#94a3b8" fontSize="11">Slip-ring rotor only</text>
        <rect x="18" y="142" width="278" height="78" rx="10" fill="rgba(74,222,128,0.12)" />
        <text x="30" y="167" fill="#4ade80" fontSize="13.5" fontWeight="800">Scherbius Drive</text>
        <text x="30" y="189" fill="#e2e8f0" fontSize="12">BOTH SUB &amp; SUPER-sync (&lt; &amp; &gt; Ns)</text>
        <text x="30" y="207" fill="#94a3b8" fontSize="11">Bidirectional slip-power flow</text>
        <text x="20" y="252" fill="#fde68a" fontSize="12.5" fontWeight="700">• Pole Changing (Dahlander):</text>
        <text x="32" y="274" fill="#e2e8f0" fontSize="11.5">Stepped speeds on Squirrel-Cage</text>
        <text x="20" y="296" fill="#cbd5e1" fontSize="11.5">• Stator V Control: Fan/Pump loads</text>
      </g>
    </>
  );
}

/* Induction Motor Braking 3-Mode Visual */
export function InductionBrakingAnim() {
  return (
    <>
      <ExtraBackdrop badge="3φ IM BRAKING METHODS" subtitle="Regen (s < 0) · Plugging (s′ = 2−s) · DC Dynamic" />
      <g transform="translate(38, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#4ade80" strokeWidth="2.2" />
        <text x="117" y="34" textAnchor="middle" fill="#4ade80" fontSize="15" fontWeight="800">Regenerative</text>
        <text x="117" y="64" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="700">Nr &gt; Ns  ⇒  s &lt; 0</text>
        <g transform="translate(117, 152)">
          <circle r="48" fill="#1e293b" stroke="#4ade80" strokeWidth="3" />
          <text y="5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">Gen Mode</text>
        </g>
        <text x="117" y="236" textAnchor="middle" fill="#e2e8f0" fontSize="12">Feeds power back</text>
        <text x="117" y="256" textAnchor="middle" fill="#e2e8f0" fontSize="12">into the AC grid!</text>
        <text x="117" y="286" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="700">Downhill / Hoist lowering</text>
      </g>
      <g transform="translate(282, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#fb7185" strokeWidth="2.2" />
        <text x="117" y="34" textAnchor="middle" fill="#fb7185" fontSize="15" fontWeight="800">Plugging</text>
        <text x="117" y="64" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="700">Swap 2 Phases!</text>
        <g transform="translate(117, 152)">
          <circle r="48" fill="#1e293b" stroke="#fb7185" strokeWidth="3" />
          <text y="-2" textAnchor="middle" fill="#fb7185" fontSize="13" fontWeight="900">s′ = 2 − s</text>
          <text y="16" textAnchor="middle" fill="#e2e8f0" fontSize="11">≈ 2.0</text>
        </g>
        <text x="117" y="236" textAnchor="middle" fill="#e2e8f0" fontSize="12">RMF reverses instantly</text>
        <text x="117" y="256" textAnchor="middle" fill="#e2e8f0" fontSize="12">Rotor loss = 3× KE!</text>
        <text x="117" y="286" textAnchor="middle" fill="#fb7185" fontSize="11" fontWeight="700">Cut supply at N = 0</text>
      </g>
      <g transform="translate(526, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" strokeWidth="2.2" />
        <text x="117" y="34" textAnchor="middle" fill="#38bdf8" fontSize="15" fontWeight="800">DC Dynamic</text>
        <text x="117" y="64" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="700">Inject DC in Stator</text>
        <g transform="translate(117, 152)">
          <circle r="48" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
          <text y="5" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="800">Static Field</text>
        </g>
        <text x="117" y="236" textAnchor="middle" fill="#e2e8f0" fontSize="12">Zero reversal risk</text>
        <text x="117" y="256" textAnchor="middle" fill="#e2e8f0" fontSize="12">Smooth eddy braking</text>
        <text x="117" y="286" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700">AC cut off first</text>
      </g>
    </>
  );
}

/* Single-Phase Motor Types Gallery */
export function SinglePhaseTypesAnim() {
  const motors = [
    { name: 'Split-Phase', color: '#38bdf8', stat: 'Switch @ 75% Ns', use: 'Blowers, washing machines', extra: 'Low starting torque' },
    { name: 'Capacitor-Start', color: '#4ade80', stat: '300–400% TFL', use: 'Compressors, pumps, fridge', extra: 'Electrolytic cap + switch' },
    { name: 'PSC (Perm. Cap)', color: '#fbbf24', stat: 'No switch!', use: 'Ceiling fans, quiet HVAC', extra: 'Best quiet continuous run' },
    { name: 'Shaded-Pole', color: '#fb7185', stat: 'Unshaded → Shaded', use: 'Small fans, toys, timers', extra: 'Cannot reverse easily' },
    { name: 'Universal Motor', color: '#c084fc', stat: 'AC & DC both!', use: 'Mixies, drills, vacuums', extra: 'Up to 15,000 rpm' }
  ];
  return (
    <>
      <ExtraBackdrop badge="SINGLE-PHASE MOTOR TYPES COMPARISON" subtitle="Starting Torque · Switch · Typical Use" />
      {motors.map((m, i) => (
        <g key={m.name} transform={`translate(46, ${72 + i * 66})`}>
          <rect width="708" height="56" rx="11" fill="rgba(15,23,42,0.86)" stroke={m.color} strokeWidth="1.8" />
          <circle cx="28" cy="28" r="10" fill={m.color} className="anim-pulse-dot" />
          <text x="52" y="33" fill={m.color} fontSize="15" fontWeight="800">{m.name}</text>
          <rect x="230" y="14" width="166" height="28" rx="14" fill="rgba(255,255,255,0.08)" />
          <text x="313" y="33" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="700">{m.stat}</text>
          <text x="414" y="26" fill="#f1f5f9" fontSize="12.5" fontWeight="700">{m.use}</text>
          <text x="414" y="44" fill="#94a3b8" fontSize="11">{m.extra}</text>
        </g>
      ))}
    </>
  );
}

/* LIM, Hysteresis (Q147) & Reluctance Trio */
export function SpecialMotorsTrioAnim() {
  return (
    <>
      <ExtraBackdrop badge="LIM · HYSTERESIS (Q147) · RELUCTANCE" subtitle="Special Purpose Synchronous & Linear Drives" />
      {/* LIM */}
      <g transform="translate(38, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" strokeWidth="2" />
        <text x="117" y="32" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="800">Linear IM (LIM)</text>
        <rect x="22" y="114" width="190" height="28" rx="4" fill="#334155" stroke="#38bdf8" strokeWidth="2" />
        <rect className="anim-slide-x" x="48" y="84" width="84" height="18" rx="4" fill="#fbbf24" />
        <text x="117" y="176" textAnchor="middle" fill="#4ade80" fontSize="14" fontWeight="800">vs = 2 · τp · f</text>
        <text x="20" y="218" fill="#e2e8f0" fontSize="12">• Unrolled flat stator</text>
        <text x="20" y="242" fill="#fb7185" fontSize="12" fontWeight="700">• Suffers END EFFECT</text>
        <text x="20" y="266" fill="#94a3b8" fontSize="11.5">• Maglev trains &amp; conveyors</text>
      </g>
      {/* Hysteresis */}
      <g transform="translate(282, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#fbbf24" strokeWidth="2" />
        <text x="117" y="32" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800">Hysteresis (Q147)</text>
        <g transform="translate(117, 120)">
          <circle r="44" fill="#1e293b" stroke="#fbbf24" strokeWidth="4" />
          <g className="anim-spin-slow">
            <circle r="28" fill="#94a3b8" stroke="#f8fafc" strokeWidth="2" />
            <line x1="-22" y1="0" x2="22" y2="0" stroke="#0f172a" strokeWidth="2" />
          </g>
        </g>
        <text x="117" y="186" textAnchor="middle" fill="#4ade80" fontSize="12.5" fontWeight="800">Smooth Unslotted Rotor!</text>
        <text x="20" y="218" fill="#e2e8f0" fontSize="12">• High-retentivity steel</text>
        <text x="20" y="242" fill="#e2e8f0" fontSize="12">• Ultra-silent sync speed</text>
        <text x="20" y="266" fill="#94a3b8" fontSize="11.5">• Clocks, turntables, timers</text>
      </g>
      {/* Reluctance */}
      <g transform="translate(526, 86)">
        <rect width="234" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#4ade80" strokeWidth="2" />
        <text x="117" y="32" textAnchor="middle" fill="#4ade80" fontSize="14.5" fontWeight="800">Reluctance Motor</text>
        <g transform="translate(117, 120)">
          <circle r="44" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <g className="anim-spin-slow">
            <rect x="-32" y="-13" width="64" height="26" rx="6" fill="#4ade80" />
            <rect x="-13" y="-32" width="26" height="64" rx="6" fill="#4ade80" />
          </g>
        </g>
        <text x="117" y="186" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="800">T ∝ sin(2δ) · Peak 45°</text>
        <text x="20" y="218" fill="#e2e8f0" fontSize="12">• Salient slotted rotor</text>
        <text x="20" y="242" fill="#e2e8f0" fontSize="12">• NO DC field required</text>
        <text x="20" y="266" fill="#94a3b8" fontSize="11.5">• Textile &amp; metering drives</text>
      </g>
    </>
  );
}

/* Cylindrical vs Salient-Pole Synchronous Construction */
export function SyncConstructionAnim() {
  return (
    <>
      <ExtraBackdrop badge="CYLINDRICAL vs SALIENT-POLE ROTOR" subtitle="Thermal (Fast, Thin)  vs  Hydro (Slow, Wide)" />
      <g transform="translate(46, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="800">Cylindrical (Non-Salient)</text>
        <g transform="translate(170, 128)">
          <circle r="54" fill="#1e293b" stroke="#38bdf8" strokeWidth="5" />
          <g className="anim-spin-fast">
            <rect x="-44" y="-12" width="88" height="24" rx="12" fill="rgba(56,189,248,0.28)" />
            <text y="5" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">N — S</text>
          </g>
        </g>
        <text x="24" y="214" fill="#e2e8f0" fontSize="12.5">• 2–4 poles, 1500–3000 rpm</text>
        <text x="24" y="238" fill="#e2e8f0" fontSize="12.5">• Small diameter, long axial length</text>
        <text x="24" y="262" fill="#4ade80" fontSize="12.5" fontWeight="800">• Uniform air gap (Xd ≈ Xq)</text>
        <text x="24" y="286" fill="#94a3b8" fontSize="12">• Thermal / Nuclear turbo-alternators</text>
      </g>
      <g transform="translate(414, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#fbbf24" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800">Salient-Pole Rotor</text>
        <g transform="translate(170, 128)">
          <g className="anim-spin-slower">
            {[0, 60, 120, 180, 240, 300].map(deg => (
              <rect
                key={deg}
                x="-12"
                y="-58"
                width="24"
                height="26"
                rx="4"
                fill={deg % 120 === 0 ? '#dc2626' : '#2563eb'}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="34" fill="#334155" stroke="#fbbf24" strokeWidth="2" />
          </g>
        </g>
        <text x="24" y="214" fill="#e2e8f0" fontSize="12.5">• 6–60+ poles, low speed</text>
        <text x="24" y="238" fill="#e2e8f0" fontSize="12.5">• Large diameter, short axial length</text>
        <text x="24" y="262" fill="#fbbf24" fontSize="12.5" fontWeight="800">• Non-uniform gap (Xd &gt; Xq!)</text>
        <text x="24" y="286" fill="#94a3b8" fontSize="12">• Hydroelectric power stations</text>
      </g>
    </>
  );
}

/* Damper Winding & Anti-Hunting Oscillation */
export function SyncDamperHuntingAnim() {
  return (
    <>
      <ExtraBackdrop badge="DAMPER WINDING & ANTI-HUNTING (Q145)" subtitle="Dual Role: Starting (IM) + Damping Hunting" />
      <g transform="translate(46, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#fbbf24" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800">Damped Load Angle δ(t)</text>
        <line x1="40" y1="168" x2="310" y2="168" stroke="#64748b" strokeWidth="2" strokeDasharray="5 4" />
        {/* Decaying oscillation */}
        <path
          className="anim-draw-line"
          d="M 40 168 Q 62 72 86 168 T 132 168 Q 150 116 172 168 T 214 168 Q 232 150 254 168 L 310 168"
          fill="none"
          stroke="#4ade80"
          strokeWidth="4"
        />
        <text x="170" y="232" textAnchor="middle" fill="#4ade80" fontSize="12.5" fontWeight="800">Oscillations Die Out Quickly!</text>
        <text x="170" y="256" textAnchor="middle" fill="#94a3b8" fontSize="11.5">At exact sync speed: Damper current = 0</text>
        <text x="170" y="282" textAnchor="middle" fill="#fb7185" fontSize="11.5">During load swing: Induced I damps δ</text>
      </g>
      <g transform="translate(414, 86)">
        <rect width="340" height="316" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" strokeWidth="2" />
        <text x="170" y="30" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="800">Damper Bars in Pole Face</text>
        <g transform="translate(170, 142)">
          <path d="M -92 -42 Q 0 -72 92 -42 L 76 48 L -76 48 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
          {[-56, -28, 0, 28, 56].map(x => (
            <circle key={x} cx={x} cy="-30" r="8" fill="#fbbf24" className="anim-pulse-dot" />
          ))}
          <text y="14" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="800">MAIN FIELD POLE</text>
        </g>
        <text x="24" y="238" fill="#4ade80" fontSize="13" fontWeight="800">1. Self-Starting (IM action → 95% Ns)</text>
        <text x="24" y="266" fill="#fbbf24" fontSize="13" fontWeight="800">2. Suppresses Hunting Oscillations</text>
        <text x="24" y="292" fill="#94a3b8" fontSize="11.5">Short-circuited copper bars (Amortisseur)</text>
      </g>
    </>
  );
}
