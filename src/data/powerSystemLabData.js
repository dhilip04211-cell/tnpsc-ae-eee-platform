export const UNIT6_YCT_FILES = [
  { slug: 'u6-power-generation-stations-economic-factors', label: 'Generation & Economics', pillar: 'generation' },
  { slug: 'u6-transmission-lines-cables-hvdc', label: 'Transmission, Cables & HVDC', pillar: 'transmission' },
  { slug: 'u6-mechanical-design-sag-insulators', label: 'Sag & Insulators', pillar: 'transmission' },
  { slug: 'u6-sld-and-per-unit-quantities', label: 'SLD & Per-Unit', pillar: 'loadflow' },
  { slug: 'u6-zbus-ybus-load-flow-compensation', label: 'Y-Bus, Z-Bus & Load Flow', pillar: 'loadflow' },
  { slug: 'u6-symmetrical-unsymmetrical-faults', label: 'Symmetrical & Unsymmetrical Faults', pillar: 'faults' },
  { slug: 'u6-power-system-stability-equal-area', label: 'Stability & Equal-Area', pillar: 'stability' },
  { slug: 'u6-voltage-frequency-control-transients', label: 'AVR, ALFC & Transients', pillar: 'stability' },
  { slug: 'u6-circuit-breakers-and-relays', label: 'Circuit Breakers & Relays', pillar: 'protection' },
  { slug: 'u6-equipment-protection', label: 'Equipment Protection', pillar: 'protection' },
  { slug: 'u6-distribution-deregulation-energy-audit', label: 'Distribution & Energy Audit', pillar: 'generation' }
];

export const TNPSC_PS_PILLARS = [
  {
    id: 'generation',
    title: '1. Generation, Economics & Energy Auditing',
    weightage: '4–5 Qs',
    tnpscPattern: 'Numerical on Load/Diversity factor + Statement on Thermal/Hydro/Nuclear + Tariff & PF correction',
    auMapping: 'ME8792 Power Plant Engg (Units 1–5) + EE3602 PSOC',
    deepNotesEn: [
      'Rankine cycle efficiency in coal plants (~35–42%) is improved by reheating, regeneration (feed-water heating), and higher boiler pressure/temperature. Economizer heats feed water using flue gas; Air preheater heats combustion air; Superheater raises steam temperature.',
      'Hydro plants have highest capital cost and lowest running cost — ideal for both base and peak loads (Pelton = high head >250 m, Francis = medium head 30–250 m, Kaplan = low head <30 m).',
      'Nuclear reactors: Moderator (heavy water D₂O, graphite, light water) slows fast neutrons to thermal neutrons; Control rods (cadmium, boron) absorb excess neutrons; Coolant transfers heat.',
      'Higher Load Factor (Avg/Max ≤ 1) and higher Diversity Factor (ΣIndiv Max / Group Max ≥ 1) ALWAYS reduce generation cost per kWh. Plant Capacity Factor = Avg Load / Installed Capacity; Plant Use Factor = Actual Energy / (Installed × Operating Hours).',
      'Tariffs: Two-part tariff (a·kW + b·kWh) encourages higher load factor; Power-factor tariff penalizes lagging PF (< 0.85–0.90). Kelvin’s law fixes the most economical conductor cross-section where Annual Interest/Depreciation = Annual Cost of Energy Loss.',
      'Energy Audit (EC Act 2001, BEE): Simple Payback = Capital Cost / Annual Savings. Shunt capacitor bank rating Qc = P(tan φ₁ − tan φ₂) reduces reactive current and I²R line losses.'
    ],
    deepNotesTa: [
      'Thermal (Rankine) செயல்திறன் ~35–42%. Economizer = feed water சூடாக்கும்; Air preheater = காற்றை சூடாக்கும்.',
      'Hydro turbines: Pelton (அதிக உயரம் >250m), Francis (நடுத்தரம் 30–250m), Kaplan (குறைந்த உயரம் <30m).',
      'Nuclear: Moderator (D₂O / graphite) வேகமான neutron-களை மெதுவாக்கும்; Control rod (Cadmium/Boron) அதிகப்படியான neutron-களை உறிஞ்சும்.',
      'Load Factor ≤ 1, Diversity Factor ≥ 1 — இரண்டும் உயர்ந்தால் ஒரு யூனிட் (kWh) மின் கட்டணம் குறையும்.'
    ],
    formulas: [
      { label: 'Load Factor & Diversity Factor', latex: 'LF = \\frac{P_{\\text{avg}}}{P_{\\max}}, \\quad DF = \\frac{\\sum P_{i,\\max}}{P_{\\text{group, max}}}', unit: 'ratio' },
      { label: 'Max Demand from Diversity', latex: 'P_{\\text{avg}} = LF \\times \\frac{\\sum P_{i,\\max}}{DF}', unit: 'MW' },
      { label: 'Shunt Capacitor Rating', latex: 'Q_c = P\\,(\\tan\\phi_1 - \\tan\\phi_2)', unit: 'kVAR' },
      { label: 'Simple Payback Period', latex: '\\text{PB} = \\frac{\\text{Investment Cost}}{\\text{Annual Energy Savings}}', unit: 'years' }
    ],
    workedPyq: {
      stem: 'A station supplies 3 consumers with individual max demands 40 MW, 30 MW, 50 MW. If Diversity Factor = 1.5 and Load Factor = 0.6, find average load.',
      steps: [
        'Sum of individual max demands = 40 + 30 + 50 = 120 MW.',
        'Station max demand = 120 / DF = 120 / 1.5 = 80 MW.',
        'Average load = LF × Station Max Demand = 0.6 × 80 = 48 MW.'
      ],
      answer: '48 MW (Trap: multiplying by DF instead of dividing gives wrong 180 MW!)'
    }
  },
  {
    id: 'transmission',
    title: '2. Transmission Lines, Cables, Sag, Insulators & HVDC',
    weightage: '5–6 Qs',
    tnpscPattern: 'ABCD matrix, Ferranti/Corona/Skin effect statements, String efficiency & Sag numericals',
    auMapping: 'EE3401 / EE8402 Transmission & Distribution (Units 1–5)',
    deepNotesEn: [
      'Inductance per phase L = 2×10⁻⁷ ln(GMD/GMR) H/m, where self-GMD (GMR) of solid conductor = 0.7788·r. Capacitance C = 2πε₀ / ln(GMD/r) F/m. Notice GMR uses 0.7788r for L, while C uses actual outer radius r!',
      'Skin effect (higher f → current crowds at outer surface, Rac > Rdc) and Proximity effect increase effective resistance. Transposition of 3φ lines equalizes inductance/capacitance per phase and eliminates communication-line interference.',
      'Ferranti Effect: On lightly loaded / no-load long lines, receiving-end voltage Vr > Vs because line charging current Ic leads V by 90° and produces a voltage rise across inductive reactance ωL. Fixed by shunt reactors.',
      'Corona loss Pc = 242.2/δ · (f + 25) · √(r/d) · (Vph − Vd)² × 10⁻⁵ kW/km/ph. Bundled conductors increase effective GMR → reduce surface gradient Emax → suppress corona AND reduce line reactance L (increasing SIL & stability!).',
      'Line ABCD models: Short (<80 km): A=D=1, B=Z, C=0. Medium π (80–250 km): A=D=1+YZ/2, B=Z, C=Y(1+YZ/4). Long (>250 km): A=D=cosh(γl), B=Zc·sinh(γl), C=(1/Zc)sinh(γl). Always reciprocal (AD−BC=1) and symmetrical (A=D).',
      'Sag S = wL²/(8T) for equal supports (with wind & ice, resultant w = √((w_c+w_i)² + w_w²)). Insulator String Efficiency η = V / (n·V_n) — disc closest to the conductor carries MAXIMUM voltage due to shunt capacitance! Improved by grading rings, longer cross-arms, or capacitance grading.',
      'Underground cables: Insulation resistance R_ins = (ρ / 2πl) ln(R/r) — INVERSELY proportional to length l! Capacitance C = 2πε₀εr l / ln(R/r) — directly proportional to l! Grading (capacitance/intersheath) equalizes electric stress. HVDC beats HVAC beyond breakeven distance (~500–800 km overhead, ~40–60 km submarine) — zero charging current, zero skin effect, asynchronous tie.'
    ],
    deepNotesTa: [
      'Inductance-இல் GMR = 0.7788r; Capacitance-இல் உண்மையான ஆரம் r பயன்படுத்த வேண்டும்!',
      'Ferranti effect: குறைந்த சுமையில் Vr > Vs. இதனைத் தடுக்க Shunt Reactor பயன்படுத்துவர்.',
      'Insulator string-இல் கடத்திக்கு மிக அருகில் உள்ள disc-இல் அதிகபட்ச மின்னழுத்தம் இருக்கும்.',
      'Cable insulation resistance நீளத்திற்கு எதிர்விகிதத்தில் (1/l) இருக்கும்.'
    ],
    formulas: [
      { label: 'Conductor L & C', latex: 'L = 2\\times 10^{-7}\\ln\\!\\left(\\frac{D_{eq}}{0.7788r}\\right), \\quad C = \\frac{2\\pi\\varepsilon_0}{\\ln(D_{eq}/r)}', unit: 'H/m, F/m' },
      { label: 'Ferranti Rise (Approx.)', latex: 'V_r - V_s \\approx \\frac{\\omega^2 L C l^2}{2}\\,V_s', unit: 'V' },
      { label: 'Sag (Level Supports)', latex: 'S = \\frac{w L^2}{8 T}, \\qquad \\eta_{\\text{str}} = \\frac{V_{\\text{line}}}{n\\,V_{\\text{bottom}}}', unit: 'm, %' },
      { label: 'Surge Impedance & SIL', latex: 'Z_c = \\sqrt{L/C}, \\qquad \\text{SIL} = \\frac{V_L^2}{Z_c}', unit: 'Ω, MW' }
    ],
    workedPyq: {
      stem: 'A 3-unit suspension insulator has V1 = 10 kV, V2 = 12 kV, V3 (near conductor) = 15 kV. Calculate string efficiency.',
      steps: [
        'Total voltage across string V = 10 + 12 + 15 = 37 kV.',
        'Number of discs n = 3; voltage across bottom unit Vn = 15 kV.',
        'η = V / (n · Vn) = 37 / (3 × 15) = 37 / 45 = 82.2%.'
      ],
      answer: '82.2% (Trap: always divide by the BOTTOM disc near the conductor, never the top disc!)'
    }
  },
  {
    id: 'loadflow',
    title: '3. Per-Unit, Y-Bus / Z-Bus & Load Flow Studies',
    weightage: '4–5 Qs',
    tnpscPattern: 'Bus classification table, G-S vs N-R vs FDLF comparison, Per-unit base change numerical',
    auMapping: 'EE3501 / EE8501 Power System Analysis (Units 1–2)',
    deepNotesEn: [
      'Per-Unit Base Change: Zpu,new = Zpu,old × (Vold/Vnew)² × (Snew/Sold). Advantages: eliminates transformer turns-ratio conversions, standard equipment impedances sit in narrow predictable ranges, 1φ and 3φ equations share the same form.',
      'Y-Bus matrix is SPARSE, symmetrical (no phase-shifting transformers), and diagonal element Yii = sum of all admittances connected to bus i; off-diagonal Yij = −yij. Z-Bus (= Y-Bus⁻¹) is FULL (dense) and directly gives Thevenin fault impedances Zii.',
      'Three Load Flow Bus Types (2 known, 2 unknown at every bus): Slack/Swing Bus (V, δ known; P, Q unknown — absorbs system losses, usually only 1), PV/Generator Bus (P, |V| known; Q, δ unknown), PQ/Load Bus (P, Q known; |V|, δ unknown — majority of buses).',
      'Gauss-Seidel (G-S): Simple, small memory, LINEAR convergence, slow for large systems, iteration count grows with N; acceleration factor α ≈ 1.6 speeds convergence. Newton-Raphson (N-R): QUADRATIC convergence, accurate, iterations (~3–5) independent of N, large Jacobian memory. Fast Decoupled (FDLF): Uses P–δ and Q–V decoupling (X >> R in HV lines), fastest per iteration.'
    ],
    deepNotesTa: [
      'Bus வகைகள்: Slack (V, δ தெரியும்), PV/Generator (P, V தெரியும்), PQ/Load (P, Q தெரியும்).',
      'Y-Bus sparse (அதிக பூஜ்ஜியங்கள்) இருக்கும்; Z-Bus full matrix ஆக இருக்கும்.',
      'Newton-Raphson quadratic convergence (~3–5 சுழற்சிகள்) கொடுக்கும்; Gauss-Seidel linear மற்றும் மெதுவானது.'
    ],
    formulas: [
      { label: 'Per-Unit Base Conversion', latex: 'Z_{pu,\\text{new}} = Z_{pu,\\text{old}}\\left(\\frac{V_{B,\\text{old}}}{V_{B,\\text{new}}}\\right)^2\\left(\\frac{S_{B,\\text{new}}}{S_{B,\\text{old}}}\\right)', unit: 'p.u.' },
      { label: 'Base Impedance', latex: 'Z_B = \\frac{kV_B^2}{MVA_B}', unit: 'Ω' },
      { label: 'NR Jacobian Size', latex: 'N_J = (2N - M - 2) \\times (2N - M - 2)', unit: 'M = #PV buses' }
    ],
    workedPyq: {
      stem: 'A 100-bus system has 1 slack bus, 19 PV buses, and 80 PQ buses. Find the dimension of the Newton-Raphson Jacobian matrix.',
      steps: [
        'Unknown angles δ = N − 1 = 99 (all except slack).',
        'Unknown voltages |V| = #PQ = 80.',
        'Total equations = 99 + 80 = 179 (check: 2×100 − 19 − 2 = 179).'
      ],
      answer: '179 × 179'
    }
  },
  {
    id: 'faults',
    title: '4. Symmetrical Components & Fault Analysis',
    weightage: '5 Qs',
    tnpscPattern: 'Sequence network connection matching, L-G vs 3φ comparison, SC MVA & reactor numericals',
    auMapping: 'EE3501 / EE8501 Power System Analysis (Units 3–4)',
    deepNotesEn: [
      'Fortescue operator a = 1∠120° = −0.5 + j0.866. Key identities: a³ = 1, 1 + a + a² = 0, a² = 1∠240°. Symmetrical components: Va = Va0 + Va1 + Va2; I0 = (Ia + Ib + Ic)/3 (zero-sequence exists ONLY when a ground return path exists!).',
      'Zero-sequence transformer paths: Y-Y (both grounded) = closed path; Yg-Δ = ground path on Yg side, delta traps circulating 3rd harmonics inside Δ; ungrounded Y = OPEN to zero-sequence!',
      'Severity order at generator terminals (solidly grounded): LG fault current CAN exceed 3φ fault current when Z0 < Z1! With neutral grounding reactance Xn added, Z0_eff = Z0 + 3Xn (factor of 3 because Ia0 flows in all 3 phases simultaneously → In = 3Ia0!).',
      'Short-circuit MVA = Base MVA / Zth(pu). Current-limiting reactors limit fault MVA during short circuits (placed in feeder, bus-bar tie, or generator leads).'
    ],
    deepNotesTa: [
      'a = 1∠120°, a³ = 1, 1 + a + a² = 0. தரைவழி (ground path) இருந்தால் மட்டுமே Zero-sequence மின்னோட்டம் பாயும்.',
      'Neutral reactance Xn சேர்க்கும்போது Zero-sequence-இல் 3Xn ஆக மாறும்!',
      'Z0 < Z1 எனில் LG பழுது மின்னோட்டம் 3φ பழுதை விட அதிகமாக இருக்க முடியும்.'
    ],
    formulas: [
      { label: 'Symmetrical Fault MVA', latex: 'MVA_{SC} = \\frac{MVA_{\\text{base}}}{Z_{th,pu}}', unit: 'MVA' },
      { label: 'LG Fault Current', latex: 'I_{f,LG} = \\frac{3 E_a}{Z_1 + Z_2 + Z_0 + 3 Z_f}', unit: 'p.u. / A' },
      { label: 'LL Fault Current', latex: 'I_{f,LL} = \\frac{-j\\sqrt{3}\\,E_a}{Z_1 + Z_2 + Z_f}', unit: 'p.u. / A' }
    ],
    workedPyq: {
      stem: 'A generator has X1 = X2 = 0.25 pu, X0 = 0.10 pu, solidly grounded (Zf = 0). Which fault gives the highest current?',
      steps: [
        '3-phase fault: |If,3φ| = 1 / X1 = 1 / 0.25 = 4.0 pu.',
        'LG fault: |If,LG| = 3 / (X1 + X2 + X0) = 3 / (0.25 + 0.25 + 0.10) = 3 / 0.60 = 5.0 pu.',
        'LL fault: |If,LL| = √3 / (0.25 + 0.25) = 3.46 pu.'
      ],
      answer: 'LG Fault (5.0 pu > 4.0 pu) because X0 (0.10) < X1 (0.25)!'
    }
  },
  {
    id: 'stability',
    title: '5. Stability, Equal-Area, AVR, ALFC & Transients',
    weightage: '4–5 Qs',
    tnpscPattern: 'Swing equation H/M units, ways to improve stability, ALFC/AVR loops, Travelling wave reflection',
    auMapping: 'EE3501 Unit 5 + EE3602 PSOC Units 2–3 + EE3701 HVE',
    deepNotesEn: [
      'Three stability types: Steady-State (small gradual load changes; limit Pmax = EV/X at δ = 90°), Transient (large sudden fault; solved by Equal-Area Criterion: Accelerating Area A1 = Decelerating Area A2), Dynamic (small disturbances with AVR/governor action).',
      'Swing equation: M(d²δ/dt²) = Pm − Pe, where M = GH / (180·f) MJ·s/elec.deg (or GH / (πf) MJ·s/elec.rad). Higher inertia constant H slows acceleration during faults!',
      'Methods to improve transient stability: High-speed CBs & auto-reclosing, series capacitors (reduce X), parallel double-circuit lines, high-speed excitation (AVR), bundled conductors, braking resistors.',
      'Control loops: AVR (fast, controls Reactive Power Q & Terminal Voltage |V|); ALFC/LFC (slower, controls Active Power P & System Frequency f via turbine governor). Droop R = Δf / ΔP (typically 4–5%).',
      'Travelling waves: Surge impedance Zc = √(L/C). Reflection coeff ρ = (Zt − Zc)/(Zt + Zc); Transmission coeff τ = 2Zt/(Zt + Zc). Open-end line (Zt = ∞): voltage DOUBLES (τ = +2), current = 0. Short-end line (Zt = 0): voltage = 0, current DOUBLES! Cable-to-OH line junction has lower voltage reflection because Zc(cable) ≈ 40 Ω < Zc(OH) ≈ 400 Ω.'
    ],
    deepNotesTa: [
      'AVR = Q மற்றும் V கட்டுப்படுத்தும் (வேகமானது); ALFC = P மற்றும் f கட்டுப்படுத்தும் (மெதுவானது).',
      'Open-ended line முடிவில் மின்னழுத்த அலை 2 மடங்கு ஆகும் (τ = +2); Short-ended-இல் மின்னோட்டம் 2 மடங்கு ஆகும்.'
    ],
    formulas: [
      { label: 'Inertia Constant M', latex: 'M = \\frac{G H}{180 f}\\;\\text{(deg)} = \\frac{G H}{\\pi f}\\;\\text{(rad)}', unit: 'MJ·s/deg' },
      { label: 'Travelling Wave Reflection', latex: '\\rho_V = \\frac{Z_t - Z_c}{Z_t + Z_c}, \\qquad \\tau_V = \\frac{2 Z_t}{Z_t + Z_c}', unit: 'ratio' },
      { label: 'ALFC Steady-State Freq Drop', latex: '\\Delta f = \\frac{-\\Delta P_D}{B + 1/R}', unit: 'Hz' }
    ],
    workedPyq: {
      stem: 'An overhead line (Zc = 400 Ω) connects to a cable (Zc = 40 Ω). A 100 kV surge enters from the OH line. Find the voltage transmitted into the cable.',
      steps: [
        'τV = 2 Z_cable / (Z_cable + Z_OH) = (2 × 40) / (40 + 400) = 80 / 440 = 0.182.',
        'Transmitted voltage Vt = 0.182 × 100 kV = 18.2 kV.'
      ],
      answer: '18.2 kV (Cable naturally drops the surge voltage!)'
    }
  },
  {
    id: 'protection',
    title: '6. Switchgear, Circuit Breakers, Relays & Equipment Protection',
    weightage: '5–6 Qs',
    tnpscPattern: 'CB arc theory/RRRV, Distance relay matching, Buchholz/Differential protection statements',
    auMapping: 'EE3601 / EE8602 Protection & Switchgear (Units 1–5)',
    deepNotesEn: [
      'Arc extinction methods: High-resistance (DC breakers — lengthening/cooling arc) and Current-zero (AC breakers — rapid de-ionization at natural zero crossing). Restriking voltage oscillation frequency fn = 1/(2π√(LC)); RRRV = dVc/dt — resistance switching (Rcrit = 0.5√(L/C)) critically damps restriking transients!',
      'CB Rating order: Breaking capacity (MVA = √3·V·Ib_sym) < Making capacity (I_making = 2.55 × I_breaking_sym, accounts for peak DC offset!). CB types: SF₆ (EHV/UHV — electronegative gas, 2–3× dielectric strength of air), Vacuum (11–33 kV, fastest recovery, maintenance-free), Air-blast (current chopping risk!).',
      'Distance relays: Impedance (medium lines, non-directional circle at origin), Reactance (short lines, unaffected by arc resistance R_arc), Mho/Admittance (long lines, inherently directional, circle passing through origin — LEAST affected by power swings!).',
      'Equipment protection: Transformer = Buchholz relay (gas-actuated, internal incipient faults in oil-immersed transformers ONLY) + Merz-Price Differential (percentage biased, note Y–Δ CT phase compensation!). Generator = Differential (stator faults), restricted earth fault, negative sequence (unbalanced load), field-failure (offset Mho). Busbar = High-impedance differential.'
    ],
    deepNotesTa: [
      'Making current = 2.55 × Symmetrical breaking current!',
      'SF₆ = EHV; Vacuum CB = 11–33 kV; Air-blast-இல் current chopping பிரச்சனை ஏற்படும்.',
      'Buchholz relay எண்ணெய் மின்மாற்றியின் உள் பழுதுகளை மட்டுமே கண்டறியும்.'
    ],
    formulas: [
      { label: 'Making vs Breaking Current', latex: 'I_{\\text{making}} = 2.55 \\times I_{\\text{breaking, sym}}', unit: 'kA' },
      { label: 'Critical Damping Resistor', latex: 'R_c = \\frac{1}{2}\\sqrt{\\frac{L}{C}}', unit: 'Ω' },
      { label: 'Peak Restriking Voltage', latex: 'V_{\\text{peak}} = 2 V_m, \\qquad f_n = \\frac{1}{2\\pi\\sqrt{LC}}', unit: 'V, Hz' }
    ],
    workedPyq: {
      stem: 'A 3φ CB is rated 1000 MVA at 33 kV. Find its symmetrical breaking current and making current.',
      steps: [
        'Ib = MVA / (√3 × kV) = 1000 / (1.732 × 33) = 17.5 kA.',
        'I_making = 2.55 × 17.5 = 44.6 kA.'
      ],
      answer: 'Ib = 17.5 kA, Im = 44.6 kA (Trap: making current is PEAK, breaking current is RMS!)'
    }
  }
];

export const TNPSC_PS_QUIZ = [
  {
    id: 'psq-1',
    pillar: 'generation',
    type: 'Statement',
    question: 'Consider the following statements regarding power plant economics:\nI. Load factor of a generating station is always less than or equal to 1.\nII. Diversity factor is always less than 1.\nIII. Higher diversity factor reduces the cost per kWh generated.\nWhich statements are correct?',
    options: { A: 'I and II only', B: 'I and III only', C: 'II and III only', D: 'I, II and III' },
    correctKey: 'B',
    whyCorrect: 'Load factor = Avg/Max ≤ 1 (True). Diversity factor = ΣIndiv Max / Group Max ≥ 1 (False in II). Higher DF lowers installed capacity needed, reducing cost per kWh (True).',
    whyOthersWrong: 'Statement II swaps numerator and denominator — only coinciding peak demands give DF = 1; otherwise DF > 1.',
    tamil: 'LF ≤ 1, DF ≥ 1. அதிக DF மின் உற்பத்தி செலவைக் குறைக்கும்.'
  },
  {
    id: 'psq-2',
    pillar: 'generation',
    type: 'Numerical',
    question: 'A substation has individual consumer peak demands totaling 150 MW, diversity factor 1.5, and load factor 0.70. What is the average load?',
    options: { A: '70 MW', B: '100 MW', C: '105 MW', D: '157.5 MW' },
    correctKey: 'A',
    whyCorrect: 'Group max demand = 150 / 1.5 = 100 MW. Average load = 0.70 × 100 = 70 MW.',
    whyOthersWrong: '105 MW forgets to divide by diversity factor; 157.5 MW wrongly multiplies by DF.',
    tamil: '150 / 1.5 = 100 MW; சராசரி சுமை = 0.70 × 100 = 70 MW.'
  },
  {
    id: 'psq-3',
    pillar: 'generation',
    type: 'Assertion-Reason',
    question: 'Assertion (A): Pelton wheel turbine is preferred for high-head hydro power stations.\nReason (R): Pelton wheel is a reaction turbine that utilizes both pressure and kinetic energy.',
    options: {
      A: 'Both A and R are true, and R is the correct explanation of A',
      B: 'Both A and R are true, but R is NOT the correct explanation of A',
      C: 'A is true, but R is false',
      D: 'A is false, but R is true'
    },
    correctKey: 'C',
    whyCorrect: 'Pelton wheel IS used for high-head (>250 m) sites (A true), but it is an IMPULSE turbine utilizing purely kinetic energy of a high-velocity water jet (R false).',
    whyOthersWrong: 'Francis and Kaplan are reaction turbines; Pelton is impulse.',
    tamil: 'Pelton turbine உயர் உயரத்திற்கானது (உண்மை), ஆனால் அது impulse turbine (reaction அல்ல).'
  },
  {
    id: 'psq-4',
    pillar: 'transmission',
    type: 'Statement',
    question: 'Which effect is observed when a long transmission line operates at NO-LOAD or very light load?',
    options: {
      A: 'Skin effect causing Vr < Vs',
      B: 'Ferranti effect causing Vr > Vs',
      C: 'Proximity effect causing frequency drop',
      D: 'Kelvin effect reducing charging current'
    },
    correctKey: 'B',
    whyCorrect: 'Charging current leads voltage by 90° and drops across line inductance ωL, producing a voltage RISE so Vr > Vs (Ferranti effect).',
    whyOthersWrong: 'Skin and proximity effects only raise AC conductor resistance; they do not raise receiving-end voltage.',
    tamil: 'குறைந்த சுமையில் Vr > Vs ஆவது Ferranti effect எனப்படும்.'
  },
  {
    id: 'psq-5',
    pillar: 'transmission',
    type: 'Match',
    question: 'Match the line phenomenon with its primary remedy:\n1. Ferranti effect — (p) Transposition\n2. Interference with comm. lines — (q) Grading ring\n3. Unequal disc voltage in string — (r) Shunt reactor\n4. Corona loss — (s) Bundled conductors',
    options: {
      A: '1-r, 2-p, 3-q, 4-s',
      B: '1-q, 2-p, 3-r, 4-s',
      C: '1-r, 2-s, 3-q, 4-p',
      D: '1-p, 2-r, 3-s, 4-q'
    },
    correctKey: 'A',
    whyCorrect: 'Shunt reactors absorb excess reactive power (Ferranti). Transposition balances flux (comm. interference). Grading ring equalizes insulator string voltage. Bundled conductors lower electric stress (corona).',
    whyOthersWrong: 'Only option A pairs every line problem with its standard TNEB/TNPSC textbook remedy.',
    tamil: 'Ferranti=Shunt reactor; Interference=Transposition; String=Grading ring; Corona=Bundled conductors.'
  },
  {
    id: 'psq-6',
    pillar: 'transmission',
    type: 'Numerical',
    question: 'If the length of an underground cable is doubled, its insulation resistance and capacitance respectively become:',
    options: {
      A: 'Doubled and halved',
      B: 'Halved and doubled',
      C: 'Both doubled',
      D: 'Both halved'
    },
    correctKey: 'B',
    whyCorrect: 'R_ins = (ρ/2πl)ln(R/r) ∝ 1/l (halves). C = 2πεl / ln(R/r) ∝ l (doubles).',
    whyOthersWrong: 'Think physically: twice the length gives twice the leakage paths (lower R) and twice the plate area (higher C).',
    tamil: 'நீளம் இரட்டிப்பானால் Insulation R பாதியாகும்; Capacitance இரட்டிப்பாகும்.'
  },
  {
    id: 'psq-7',
    pillar: 'loadflow',
    type: 'Concept',
    question: 'Which bus type in a power flow study has P and |V| specified as known quantities, and Q and δ as unknowns?',
    options: { A: 'Slack / Swing bus', B: 'PQ (Load) bus', C: 'PV (Generator) bus', D: 'Reference bus' },
    correctKey: 'C',
    whyCorrect: 'Voltage-controlled (PV / generator) buses fix active power P and voltage magnitude |V| via the governor and AVR.',
    whyOthersWrong: 'Slack specifies (|V|, δ); PQ specifies (P, Q).',
    tamil: 'PV (Generator) bus-இல் P மற்றும் |V| தெரிந்திருக்கும்.'
  },
  {
    id: 'psq-8',
    pillar: 'loadflow',
    type: 'Numerical',
    question: 'A generator rated 50 MVA, 11 kV has X = 0.20 pu on its own base. Find its new pu reactance on a 100 MVA, 22 kV base.',
    options: { A: '0.10 pu', B: '0.20 pu', C: '0.40 pu', D: '0.80 pu' },
    correctKey: 'A',
    whyCorrect: 'Xnew = 0.20 × (11/22)² × (100/50) = 0.20 × (1/4) × 2 = 0.10 pu.',
    whyOthersWrong: '0.80 pu comes from inverting V_old/V_new; 0.40 pu forgets to square the voltage ratio.',
    tamil: '0.20 × (11/22)² × (100/50) = 0.10 pu.'
  },
  {
    id: 'psq-9',
    pillar: 'loadflow',
    type: 'Statement',
    question: 'Why is the Newton-Raphson method preferred over Gauss-Seidel for large power systems?',
    options: {
      A: 'Requires much less RAM per iteration',
      B: 'Shows quadratic convergence with iterations nearly independent of bus count',
      C: 'Avoids forming any Jacobian matrix',
      D: 'Works only for radial distribution feeders'
    },
    correctKey: 'B',
    whyCorrect: 'N-R converges quadratically in ~3–5 iterations regardless of whether the grid has 10 or 1000 buses.',
    whyOthersWrong: 'N-R actually needs MORE memory because it computes and inverts the Jacobian matrix.',
    tamil: 'N-R quadratic convergence கொண்டது; பெரிய grid-க்கும் 3–5 சுழற்சிகளில் தீர்வு தரும்.'
  },
  {
    id: 'psq-10',
    pillar: 'faults',
    type: 'Concept',
    question: 'During a Line-to-Line (LL) fault without ground, how are the sequence networks interconnected?',
    options: {
      A: '+ve, −ve, and zero in series',
      B: '+ve and −ve in parallel (zero sequence open/excluded)',
      C: '+ve, −ve, and zero in parallel',
      D: '+ve sequence only'
    },
    correctKey: 'B',
    whyCorrect: 'No ground path exists in a pure LL fault, so zero-sequence current I0 = 0; positive and negative sequence networks connect in parallel.',
    whyOthersWrong: 'Series of all 3 = LG fault; Parallel of all 3 = LLG fault; Positive only = 3φ fault.',
    tamil: 'LL பழுதில் தரைவழி இல்லை (I0 = 0); +ve மற்றும் −ve parallel-இல் இணையும்.'
  },
  {
    id: 'psq-11',
    pillar: 'faults',
    type: 'Numerical',
    question: 'A solidly grounded generator has X1 = X2 = 0.20 pu and X0 = 0.05 pu. What is the ratio of LG fault current to 3-phase fault current at its terminals?',
    options: { A: '0.75', B: '1.00', C: '1.33', D: '1.50' },
    correctKey: 'C',
    whyCorrect: 'If(3φ) = 1/0.20 = 5.0 pu. If(LG) = 3/(0.20 + 0.20 + 0.05) = 3/0.45 = 6.67 pu. Ratio = 6.67 / 5.0 = 1.33.',
    whyOthersWrong: 'Always remember LG current exceeds 3φ whenever X0 < X1 (true for solidly grounded synchronous generators!).',
    tamil: 'If(LG) = 3/0.45 = 6.67 pu; If(3φ) = 5.0 pu; விகிதம் = 1.33.'
  },
  {
    id: 'psq-12',
    pillar: 'faults',
    type: 'Trap',
    question: 'If a neutral grounding reactance Xn = 0.1 pu is added to a generator neutral, what value appears inside the zero-sequence network?',
    options: { A: '0.1 pu', B: '0.2 pu', C: '0.3 pu', D: '0.033 pu' },
    correctKey: 'C',
    whyCorrect: 'Neutral current In = 3·I0, so voltage drop In·Xn = 3·I0·Xn = I0·(3Xn). Thus 3 × 0.1 = 0.3 pu appears in the zero-sequence loop.',
    whyOthersWrong: 'Forgetting the factor of 3 is one of the top TNPSC AE Code 400 mistakes!',
    tamil: 'In = 3I0 என்பதால் zero-sequence network-இல் 3Xn = 0.3 pu சேர்க்க வேண்டும்.'
  },
  {
    id: 'psq-13',
    pillar: 'stability',
    type: 'Concept',
    question: 'In a power system, the primary responsibility of the Automatic Voltage Regulator (AVR) loop is to control:',
    options: {
      A: 'Frequency and active power P',
      B: 'Terminal voltage |V| and reactive power Q',
      C: 'Rotor speed and turbine steam valve',
      D: 'Zero-sequence fault current'
    },
    correctKey: 'B',
    whyCorrect: 'AVR adjusts generator field excitation (fast electrical loop) to hold terminal voltage |V| steady via reactive power Q.',
    whyOthersWrong: 'Active power P and frequency f belong to the ALFC / governor loop.',
    tamil: 'AVR = V & Q கட்டுப்பாடு; ALFC = f & P கட்டுப்பாடு.'
  },
  {
    id: 'psq-14',
    pillar: 'stability',
    type: 'Numerical',
    question: 'A travelling voltage surge of 200 kV hits an open-circuited end of a transmission line. What are the reflected and total voltages at the end?',
    options: {
      A: '0 kV and 200 kV',
      B: '+200 kV and 400 kV',
      C: '−200 kV and 0 kV',
      D: '+100 kV and 300 kV'
    },
    correctKey: 'B',
    whyCorrect: 'For an open end (Zt = ∞), reflection coeff ρV = +1 and transmission coeff τV = +2. Voltage doubles to 400 kV while current drops to zero.',
    whyOthersWrong: '−200 kV and 0 kV happens at a SHORT-circuited line end (Zt = 0).',
    tamil: 'Open end-இல் மின்னழுத்தம் இரட்டிப்பாகி 400 kV ஆகும்.'
  },
  {
    id: 'psq-15',
    pillar: 'stability',
    type: 'Statement',
    question: 'Which of the following does NOT improve transient stability of a power system?',
    options: {
      A: 'Faster fault clearing circuit breakers',
      B: 'Adding series capacitors to transmission lines',
      C: 'Increasing transmission line series reactance X',
      D: 'Using fast-acting excitation (AVR) systems'
    },
    correctKey: 'C',
    whyCorrect: 'Pmax = EV/X. Increasing reactance X REDUCES Pmax, shrinks decelerating area A2, and worsens stability!',
    whyOthersWrong: 'A, B, and D all widen the stability margin.',
    tamil: 'X அதிகரித்தால் Pmax = EV/X குறைந்து நிலைத்தன்மை பாதிக்கும்.'
  },
  {
    id: 'psq-16',
    pillar: 'protection',
    type: 'Concept',
    question: 'Which distance relay is LEAST affected by arc resistance and preferred for short transmission lines?',
    options: { A: 'Impedance relay', B: 'Mho relay', C: 'Reactance relay', D: 'Buchholz relay' },
    correctKey: 'C',
    whyCorrect: 'Reactance relay measures only the imaginary reactance X = Z sin θ, completely ignoring pure arc resistance R_arc.',
    whyOthersWrong: 'Mho relay is best for long lines & power swings; Impedance is best for medium lines.',
    tamil: 'Arc resistance-ஆல் பாதிக்கப்படாத relay = Reactance relay (குறுகிய line).'
  },
  {
    id: 'psq-17',
    pillar: 'protection',
    type: 'Numerical',
    question: 'A 3-phase circuit breaker has a symmetrical breaking current of 20 kA. What is its approximate making current capacity?',
    options: { A: '20 kA', B: '28.3 kA', C: '51 kA', D: '80 kA' },
    correctKey: 'C',
    whyCorrect: 'I_making = 2.55 × I_breaking,sym = 2.55 × 20 = 51 kA (includes √2 peak + 1.8 DC offset asymmetry factor).',
    whyOthersWrong: '28.3 kA only multiplies by √2 and forgets the 1.8 DC offset factor!',
    tamil: 'Making current = 2.55 × 20 = 51 kA.'
  },
  {
    id: 'psq-18',
    pillar: 'protection',
    type: 'Assertion-Reason',
    question: 'Assertion (A): Buchholz relay is used for internal fault protection of oil-immersed power transformers.\nReason (R): It operates by sensing gas generated from thermal decomposition of transformer oil.',
    options: {
      A: 'Both A and R are true, and R is the correct explanation of A',
      B: 'Both A and R are true, but R is NOT the correct explanation of A',
      C: 'A is true, but R is false',
      D: 'A is false, but R is true'
    },
    correctKey: 'A',
    whyCorrect: 'Both statements are accurate and R directly explains the gas-actuated working principle (upper float = slow gas alarm; lower flap = oil surge trip).',
    whyOthersWrong: 'Note: Buchholz CANNOT be used on dry-type transformers or external line faults.',
    tamil: 'Buchholz relay எண்ணெய் சிதைவால் உருவாகும் வாயுவைக் கொண்டு இயங்குகிறது.'
  }
];

export const ANNA_UNIVERSITY_POWER_LINKS = [
  {
    id: 'au-ee3501',
    subjectCode: 'EE3501',
    regulation: 'Reg 2021',
    semester: 'Sem 5',
    title: 'Power System Analysis (Lecture Notes & Important Qs)',
    provider: 'BrainKart',
    priority: 'Must Read (10+ Qs)',
    tnpscUnits: 'Per-Unit, Y-Bus/Z-Bus, Load Flow, Faults, Stability',
    url: 'https://www.brainkart.com/subject/Power-System-Analysis---EE3501_3867/',
    notes: 'Full unit-wise notes, worked numericals, and Anna University previous semester question papers.'
  },
  {
    id: 'au-ee8501',
    subjectCode: 'EE8501',
    regulation: 'Reg 2017',
    semester: 'Sem 5',
    title: 'Power System Analysis (Classic Reg 2017 Notes)',
    provider: 'BrainKart',
    priority: 'High Yield',
    tnpscUnits: 'Fault Analysis, Equal-Area Criterion, Z-Bus',
    url: 'https://www.brainkart.com/subject/Power-System-Analysis---EE8501_196/',
    notes: 'Detailed textbook-style derivations for symmetrical components and NR load flow.'
  },
  {
    id: 'au-ee3501-poriyaan',
    subjectCode: 'EE3501',
    regulation: 'Reg 2021',
    semester: 'Sem 5',
    title: 'Power System Analysis Study Material Portal',
    provider: 'Poriyaan',
    priority: 'High Yield',
    tnpscUnits: 'Unit-wise PDFs, 2-mark & 16-mark Question Banks',
    url: 'https://www.poriyaan.in',
    notes: 'Popular Tamil Nadu engineering portal for downloadable unit-wise PDFs and exam Q&As.'
  },
  {
    id: 'au-ee3501-enggtree',
    subjectCode: 'EE3501',
    regulation: 'Reg 2021',
    semester: 'Sem 5',
    title: 'EE3501 Handwritten & Lecture Notes Archive',
    provider: 'EnggTree',
    priority: 'Good Reference',
    tnpscUnits: 'Worked handwritten derivations & short notes',
    url: 'https://enggtree.com',
    notes: 'Student-shared handwritten PDFs structured cleanly for Anna University exams.'
  },
  {
    id: 'au-ee3401',
    subjectCode: 'EE3401',
    regulation: 'Reg 2021',
    semester: 'Sem 4',
    title: 'Transmission and Distribution Notes PDF',
    provider: 'BrainKart',
    priority: 'Must Read (6+ Qs)',
    tnpscUnits: 'L/C Parameters, ABCD, Corona, Sag, Insulators, Cables',
    url: 'https://www.brainkart.com/subject/Transmission-And-Distribution---EE3401_401/',
    notes: 'Covers Ferranti effect, string efficiency, cable grading, and AC/DC distributors.'
  },
  {
    id: 'au-ee8402',
    subjectCode: 'EE8402',
    regulation: 'Reg 2017',
    semester: 'Sem 4',
    title: 'Transmission and Distribution (EE8402 / EE6402)',
    provider: 'BrainKart',
    priority: 'High Yield',
    tnpscUnits: 'Line Modelling, Kelvin’s Law, Mechanical Design',
    url: 'https://www.brainkart.com/subject/Transmission-and-Distribution---EE8402_195/',
    notes: 'Classic worked problem sets that match TNPSC AE numerical patterns closely.'
  },
  {
    id: 'au-ee3601',
    subjectCode: 'EE3601',
    regulation: 'Reg 2021',
    semester: 'Sem 6',
    title: 'Protection and Switchgear Notes PDF',
    provider: 'BrainKart',
    priority: 'Must Read (6+ Qs)',
    tnpscUnits: 'Circuit Breakers, Relays, Buchholz, Merz-Price',
    url: 'https://www.brainkart.com/subject/Protection-and-Switchgear---EE3601_438/',
    notes: 'Complete protection schemes, arc interruption, SF₆/Vacuum CB, and distance relays.'
  },
  {
    id: 'au-ee8602',
    subjectCode: 'EE8602',
    regulation: 'Reg 2017',
    semester: 'Sem 6',
    title: 'Protection and Switchgear (Reg 2017 Archive)',
    provider: 'BrainKart',
    priority: 'High Yield',
    tnpscUnits: 'Electromagnetic/Static Relays, Apparatus Protection',
    url: 'https://www.brainkart.com/subject/Protection-and-Switchgear---EE8602_201/',
    notes: 'Strong diagrams for differential, carrier, and busbar protection zones.'
  },
  {
    id: 'au-ee3602',
    subjectCode: 'EE3602',
    regulation: 'Reg 2021',
    semester: 'Sem 6',
    title: 'Power System Operation and Control (Notes)',
    provider: 'BrainKart',
    priority: 'High Yield (4+ Qs)',
    tnpscUnits: 'Load Curve, Economic Dispatch, ALFC, AVR, Unit Commitment',
    url: 'https://www.brainkart.com/subject/Power-System-Operation-And-Control---EE3602_412/',
    notes: 'Covers droop control, load-frequency transfer functions, and penalty factors.'
  },
  {
    id: 'au-ee3602-imp',
    subjectCode: 'EE3602',
    regulation: 'Reg 2021',
    semester: 'Sem 6',
    title: 'EE3602 Important Questions & Question Bank',
    provider: 'BrainKart',
    priority: 'Exam Practice',
    tnpscUnits: 'Quick 2-mark & problem revision bank',
    url: 'https://www.brainkart.com/appview.php?v=11487&subject=Power-System-Operation-And-Control---EE3602',
    notes: 'Direct link to curated important questions for PSOC revision.'
  },
  {
    id: 'au-ee8702',
    subjectCode: 'EE8702',
    regulation: 'Reg 2017',
    semester: 'Sem 7',
    title: 'Power System Operation and Control (Reg 2017)',
    provider: 'BrainKart',
    priority: 'High Yield',
    tnpscUnits: 'State Estimation, Deregulation, Security Control',
    url: 'https://www.brainkart.com/subject/Power-System-Operation-And-Control---EE8702_197/',
    notes: 'Detailed block diagrams for AGC, two-area LFC, and economic load dispatch.'
  },
  {
    id: 'au-ee3701',
    subjectCode: 'EE3701',
    regulation: 'Reg 2021',
    semester: 'Sem 7',
    title: 'High Voltage Engineering Notes PDF',
    provider: 'BrainKart',
    priority: 'Good Reference',
    tnpscUnits: 'Travelling Waves, Lightning, Surge Arresters, Breakdown',
    url: 'https://www.brainkart.com/subject/High-Voltage-Engineering---EE3701_4262/',
    notes: 'Helpful for surge protection, Marx impulse generator, and insulation coordination Qs.'
  },
  {
    id: 'au-ee8701',
    subjectCode: 'EE8701',
    regulation: 'Reg 2017',
    semester: 'Sem 7',
    title: 'High Voltage Engineering (EE8701 / EE6701)',
    provider: 'BrainKart',
    priority: 'Good Reference',
    tnpscUnits: 'Overvoltages, Gas/Liquid/Solid Dielectric Breakdown',
    url: 'https://www.brainkart.com/subject/High-Voltage-Engineering---EE8701,-EE6701_209/',
    notes: 'Covers Paschen’s law, Townsend criterion, and HV testing standards.'
  },
  {
    id: 'au-me8792',
    subjectCode: 'ME8792',
    regulation: 'Reg 2017',
    semester: 'Sem 7',
    title: 'Power Plant Engineering (Thermal, Hydro, Nuclear)',
    provider: 'BrainKart',
    priority: 'Must Read (4+ Qs)',
    tnpscUnits: 'Rankine Cycle, Nuclear Reactors, Economics & Tariffs',
    url: 'https://www.brainkart.com/',
    notes: 'Search "ME8792 Power Plant Engineering" on BrainKart for Units 1–5 (Coal, Gas, Nuclear, Hydro & Economics).'
  },
  {
    id: 'nptel-portal',
    subjectCode: 'NPTEL',
    regulation: 'NPTEL',
    semester: 'IIT Video',
    title: 'NPTEL / SWAYAM Power Systems Courses (IIT Faculty)',
    provider: 'NPTEL',
    priority: 'Deep Concept',
    tnpscUnits: 'Power System Analysis, Digital Protection & Dynamics',
    url: 'https://onlinecourses.nptel.ac.in/',
    notes: 'Free IIT video lectures by Prof. Debapriya Das (Analysis) and Prof. A.K. Pradhan (Protection).'
  }
];
