export const STABILITY_FACTS_DRILL = [
  // --- STABILITY (12 questions — fills 8-Q YCT blind spot) ---
  {
    id: 'sf-1',
    pillar: 'stability',
    type: 'Stability · Swing Eq',
    question: 'The swing equation of a synchronous generator connected to an infinite bus is M(d²δ/dt²) = Pm − Pe. What is the unit of inertia constant H?',
    options: { A: 'MJ / MVA (seconds)', B: 'MJ·s / deg', C: 'MW / Hz', D: 'rad / s²' },
    correctKey: 'A',
    whyCorrect: 'H = Stored Kinetic Energy (MJ) / Rated Apparent Power (MVA) = seconds. Typically 2–10 s for large machines.',
    whyOthersWrong: 'MJ·s/deg is the angular momentum constant M = GH/(180f), NOT H.',
    tamil: 'H = இயக்க ஆற்றல் (MJ) / MVA = வினாடிகள் (seconds). M என்பது GH/(180f).'
  },
  {
    id: 'sf-2',
    pillar: 'stability',
    type: 'Stability · Numerical',
    question: 'A 100 MVA, 50 Hz generator has inertia constant H = 5 MJ/MVA. Calculate the angular momentum constant M in MJ·s/elec.deg.',
    options: { A: '0.0556', B: '0.111', C: '0.500', D: '1.592' },
    correctKey: 'A',
    whyCorrect: 'M = GH / (180 × f) = (100 × 5) / (180 × 50) = 500 / 9000 = 0.0556 MJ·s/elec.deg.',
    whyOthersWrong: '1.592 is GH/(πf) which is in MJ·s/elec.rad — watch the unit requested in TNPSC!',
    tamil: 'டிகிரி அலகில் M = GH/(180f) = 500/9000 = 0.0556 MJ·s/elec.deg.'
  },
  {
    id: 'sf-3',
    pillar: 'stability',
    type: 'Stability · Concept',
    question: 'According to the Equal-Area Criterion, a single-machine infinite-bus system remains transiently stable after a fault if:',
    options: {
      A: 'Accelerating area A1 > Decelerating area A2max',
      B: 'Available decelerating area A2max ≥ Accelerating area A1',
      C: 'Clearing angle δc > 180° − δ0',
      D: 'Fault duration equals one full power cycle'
    },
    correctKey: 'B',
    whyCorrect: 'All kinetic energy gained while accelerating during the fault (A1) must be absorbed by braking area (A2) before the rotor swings past δmax = 180° − δ0.',
    whyOthersWrong: 'If A1 > A2max or δc passes δcr, synchronism is lost (pole slip).',
    tamil: 'A2max ≥ A1 ஆக இருந்தால் மட்டுமே rotor synchronism-ஐ தக்கவைக்கும்.'
  },
  {
    id: 'sf-4',
    pillar: 'stability',
    type: 'Stability · Trap',
    question: 'Steady-state stability limit of a lossless transmission line connecting two constant-voltage buses is reached when load angle δ equals:',
    options: { A: '30°', B: '45°', C: '90°', D: '180°' },
    correctKey: 'C',
    whyCorrect: 'Pe = (EV/X) sin δ peaks at δ = 90°, where synchronizing power coefficient Ps = dPe/dδ = (EV/X) cos δ drops to zero.',
    whyOthersWrong: 'Normal operating angle is kept around 20°–35° for safe transient margin, though theoretical limit is 90°.',
    tamil: 'Lossless line-இல் theoretical steady-state limit δ = 90° (Ps = 0).'
  },
  {
    id: 'sf-5',
    pillar: 'stability',
    type: 'Stability · Concept',
    question: 'Synchronizing power coefficient Ps = dPe/dδ is positive for which range of power angle δ in a lossless line?',
    options: { A: '0° < δ < 90°', B: '90° < δ < 180°', C: '180° < δ < 270°', D: 'All angles' },
    correctKey: 'A',
    whyCorrect: 'Since Ps = (EV/X) cos δ, cos δ > 0 only for 0° < δ < 90° — restoring torque pulls the rotor back to equilibrium.',
    whyOthersWrong: 'Between 90° and 180°, dPe/dδ < 0 which causes monotonic loss of stability.',
    tamil: '0° < δ < 90° வரை மட்டுமே cos δ நேர்மறை (Ps > 0) — நிலைத்தன்மையான பகுதி.'
  },
  {
    id: 'sf-6',
    pillar: 'stability',
    type: 'Stability · Statement',
    question: 'Consider two synchronous machines running in parallel on a common bus. If their speeds are slightly disturbed, what keeps them locked in synchronism?',
    options: {
      A: 'Damper winding friction',
      B: 'Synchronizing power flow transferring load from lagging to leading machine',
      C: 'Zero-sequence current flow',
      D: 'Buchholz relay trip action'
    },
    correctKey: 'B',
    whyCorrect: 'The machine that speeds ahead increases its angle δ and automatically sends more electrical power out, decelerating itself back into step.',
    whyOthersWrong: 'Zero-sequence current only appears under unbalanced/ground faults.',
    tamil: 'முந்திச் செல்லும் இயந்திரம் அதிக மின் திறனை வெளியேற்றித் தானாகவே வேகத்தைக் குறைக்கும்.'
  },
  {
    id: 'sf-7',
    pillar: 'stability',
    type: 'Stability · Numerical',
    question: 'A lossless line has E = 1.0 pu, V = 1.0 pu, X = 0.5 pu, operating at δ = 60°. Find the synchronizing power coefficient Ps (pu/rad).',
    options: { A: '0.5 pu/rad', B: '1.0 pu/rad', C: '1.732 pu/rad', D: '2.0 pu/rad' },
    correctKey: 'B',
    whyCorrect: 'Pmax = EV/X = 1/0.5 = 2.0 pu. Ps = Pmax cos 60° = 2.0 × 0.5 = 1.0 pu/rad.',
    whyOthersWrong: '1.732 uses sin 60° (which gives Pe, NOT Ps = dPe/dδ).',
    tamil: 'Ps = (EV/X) cos 60° = 2.0 × 0.5 = 1.0 pu/rad.'
  },
  {
    id: 'sf-8',
    pillar: 'stability',
    type: 'Stability · Concept',
    question: 'What is the role of a Power System Stabilizer (PSS) added to a generator AVR?',
    options: {
      A: 'Raise line voltage above 1.2 pu',
      B: 'Add positive damping torque to suppress low-frequency rotor oscillations',
      C: 'Replace the circuit breaker during 3φ faults',
      D: 'Eliminate 5th and 7th harmonics in cables'
    },
    correctKey: 'B',
    whyCorrect: 'Fast high-gain AVRs improve synchronizing torque (first swing) but can reduce damping torque; PSS injects a supplementary speed-deviation signal into the AVR to damp oscillations (0.2–2.5 Hz).',
    whyOthersWrong: 'PSS does not replace protection relays or harmonic filters.',
    tamil: 'PSS குறைந்த அதிர்வெண் rotor அதிர்வுகளை damping torque மூலம் அடக்குகிறது.'
  },
  {
    id: 'sf-9',
    pillar: 'stability',
    type: 'Stability · Concept',
    question: 'For a two-area interconnected system, the steady-state frequency error after a load change is driven to ZERO by:',
    options: {
      A: 'Primary proportional governor droop alone',
      B: 'Secondary integral control (AGC / ACE loop)',
      C: 'Adding series reactors in the tie line',
      D: 'Shunt capacitor banks at substations'
    },
    correctKey: 'B',
    whyCorrect: 'Droop control alone always leaves a small steady-state frequency offset Δf. Integral action on Area Control Error (ACE = ΔP_tie + B·Δf) brings both Δf and ΔP_tie to zero.',
    whyOthersWrong: 'Shunt capacitors control voltage/Q, not system frequency.',
    tamil: 'Primary droop-இல் சிறிய frequency பிழை இருக்கும்; AGC/ACE integral loop அதை பூஜ்ஜியமாக்கும்.'
  },
  {
    id: 'sf-10',
    pillar: 'stability',
    type: 'Stability · Comparison',
    question: 'Which parameter change causes the CRITICAL CLEARING ANGLE δcr to INCREASE (more time available to clear a fault)?',
    options: {
      A: 'Increasing initial mechanical power Pm',
      B: 'Reducing pre-fault line reactance X using parallel lines / series capacitors',
      C: 'Decreasing generator inertia constant H',
      D: 'Operating closer to δ = 90°'
    },
    correctKey: 'B',
    whyCorrect: 'Lower X increases Pmax = EV/X, enlarging decelerating area A2 so the fault can persist slightly longer before instability.',
    whyOthersWrong: 'Higher Pm pushes δ0 up and shrinks A2; lower H decreases critical clearing TIME t_cr (accelerates faster!).',
    tamil: 'Series capacitor / parallel line மூலம் X குறைந்தால் Pmax உயர்ந்து δcr கூடும்.'
  },
  {
    id: 'sf-11',
    pillar: 'stability',
    type: 'Stability · Trap',
    question: 'If a sudden 3-phase fault drops electrical output Pe to ZERO at a generator bus, the rotor immediately experiences:',
    options: {
      A: 'Instantaneous deceleration to stop',
      B: 'Constant acceleration α = Pm / M',
      C: 'Zero frequency deviation',
      D: 'Infinite synchronizing torque'
    },
    correctKey: 'B',
    whyCorrect: 'With Pe = 0, M(d²δ/dt²) = Pm ⇒ α = d²δ/dt² = Pm / M (accelerating power Pa = Pm).',
    whyOthersWrong: 'Pe = 0 means no electrical braking load remains on the turbine shaft.',
    tamil: 'Pe = 0 ஆனால் rotor முடுக்கம் α = Pm / M ஆகும்.'
  },
  {
    id: 'sf-12',
    pillar: 'stability',
    type: 'Stability · Concept',
    question: 'Which device is specifically switched in at a generator terminal during severe faults to absorb excess mechanical power and improve transient stability?',
    options: { A: 'Dynamic braking resistor', B: 'Buchholz relay', C: 'Wave trap', D: 'CT shorting switch' },
    correctKey: 'A',
    whyCorrect: 'A braking resistor provides artificial electrical load Pe during fault clearing, reducing accelerating power Pa = Pm − Pe.',
    whyOthersWrong: 'Wave traps block high-frequency PLCC carrier signals from entering the substation bus.',
    tamil: 'Braking resistor அதிகப்படியான இயந்திர திறனை உறிஞ்சி transient stability-ஐ காக்கும்.'
  },

  // --- FACTS & COMPENSATION (12 questions — fills 0-Q YCT blind spot) ---
  {
    id: 'sf-13',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'What is the primary purpose of SHUNT REACTORS connected at the ends of long EHV transmission lines?',
    options: {
      A: 'Boost voltage during heavy peak load',
      B: 'Absorb excess charging reactive power to control Ferranti voltage rise at light load',
      C: 'Reduce conductor DC resistance',
      D: 'Increase corona loss intentionally'
    },
    correctKey: 'B',
    whyCorrect: 'Long EHV lines generate large capacitive VARs (ωCV²) at light load. Shunt reactors draw lagging current to absorb those VARs and keep Vr ≤ Vs.',
    whyOthersWrong: 'Shunt CAPACITORS boost voltage at heavy load — reactors do the exact opposite!',
    tamil: 'Shunt reactor குறைந்த சுமையில் excess charging VAR-களை உறிஞ்சி Ferranti effect-ஐ கட்டுப்படுத்தும்.'
  },
  {
    id: 'sf-14',
    pillar: 'transmission',
    type: 'FACTS · Comparison',
    question: 'A SERIES capacitor inserted into a long transmission line mainly serves to:',
    options: {
      A: 'Increase inductive reactance X and reduce power flow',
      B: 'Cancel part of series inductive reactance X, increasing Pmax and stability limit',
      C: 'Prevent Ferranti effect at no-load',
      D: 'Measure short-circuit current'
    },
    correctKey: 'B',
    whyCorrect: 'Net reactance becomes X_net = XL − Xc, increasing steady-state limit Pmax = EV/X_net and reducing voltage drop ΔV.',
    whyOthersWrong: 'Series capacitors can trigger Sub-Synchronous Resonance (SSR) if over-compensated (~>50–70% of XL).',
    tamil: 'Series capacitor மொத்த reactance X-ஐ குறைத்து Pmax மற்றும் stability-ஐ அதிகரிக்கும்.'
  },
  {
    id: 'sf-15',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'What is the major advantage of a STATCOM over a Static Var Compensator (SVC) during severe low-voltage sag?',
    options: {
      A: 'SVC reactive output stays constant while STATCOM drops as V²',
      B: 'STATCOM supplies reactive current independent of voltage down to ~0.2 pu, while SVC output falls proportionally to V²',
      C: 'STATCOM uses only mechanical tap changers',
      D: 'SVC requires no thyristors or reactors'
    },
    correctKey: 'B',
    whyCorrect: 'SVC behaves like a shunt capacitor (Q = V²/Xc ∝ V²). STATCOM is a VSC current source (Q = V·Imax ∝ V), delivering far better support during voltage dips!',
    whyOthersWrong: 'Also, STATCOM has a smaller footprint and faster response (~1–2 cycles).',
    tamil: 'குறைந்த மின்னழுத்தத்தில் SVC திறன் V² ஆக விழும்; STATCOM V ஆக மட்டுமே குறையும் — அதனால் சிறந்த ஆதரவு.'
  },
  {
    id: 'sf-16',
    pillar: 'transmission',
    type: 'FACTS · Match',
    question: 'Match the FACTS controller with its connection type:\n1. SVC / STATCOM — (p) Combined Series + Shunt\n2. TCSC / SSSC — (q) Shunt\n3. UPFC — (r) Series',
    options: {
      A: '1-q, 2-r, 3-p',
      B: '1-r, 2-q, 3-p',
      C: '1-q, 2-p, 3-r',
      D: '1-p, 2-r, 3-q'
    },
    correctKey: 'A',
    whyCorrect: 'SVC/STATCOM are Shunt (control V via Q); TCSC/SSSC are Series (control X/P); UPFC combines both via a common DC link (controls V, X, and δ simultaneously!).',
    whyOthersWrong: 'Only option A matches all three categories accurately.',
    tamil: 'SVC/STATCOM = Shunt; TCSC/SSSC = Series; UPFC = Series + Shunt (மிகவும் பல்துறை).'
  },
  {
    id: 'sf-17',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'Which FACTS device is known as the MOST versatile controller because it can independently control voltage magnitude, line impedance, and phase angle?',
    options: { A: 'TCR', B: 'TSC', C: 'UPFC (Unified Power Flow Controller)', D: 'Shunt Reactor' },
    correctKey: 'C',
    whyCorrect: 'UPFC pairs a STATCOM (shunt) and an SSSC (series) through a shared DC link capacitor, independently regulating real power P, reactive power Q, and bus voltage V.',
    whyOthersWrong: 'TCR and TSC only control shunt reactive power.',
    tamil: 'UPFC மின்னழுத்தம், impedance மற்றும் phase angle மூன்றையும் தனித்தனியே கட்டுப்படுத்தும்.'
  },
  {
    id: 'sf-18',
    pillar: 'transmission',
    type: 'FACTS · Trap',
    question: 'Which phenomenon is a known risk when high series-capacitor compensation is used on long lines feeding steam turbine generators?',
    options: {
      A: 'Sub-Synchronous Resonance (SSR)',
      B: 'Ferranti voltage rise at no-load',
      C: 'Creeping in energy meters',
      D: 'Current chopping in SF6 CB'
    },
    correctKey: 'A',
    whyCorrect: 'Series capacitance resonates with line inductance at a sub-synchronous frequency (<50 Hz), which can couple with turbine-generator shaft torsional modes and cause shaft damage!',
    whyOthersWrong: 'Using TCSC or keeping compensation moderate mitigates SSR.',
    tamil: 'Series capacitor அதிகம் பயன்படுத்தினால் turbine shaft-இல் Sub-Synchronous Resonance (SSR) ஆபத்து வரும்.'
  },
  {
    id: 'sf-19',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'In a Static Var Compensator (SVC), what is the key difference between TCR and TSC?',
    options: {
      A: 'TCR provides continuous lagging (inductive) VARs via firing angle α; TSC switches discrete leading (capacitive) steps',
      B: 'TCR uses only diodes; TSC uses only mechanical relays',
      C: 'TCR generates active power; TSC generates DC voltage',
      D: 'Both operate only at 500 Hz'
    },
    correctKey: 'A',
    whyCorrect: 'Thyristor-Controlled Reactor (TCR) varies inductive current continuously from α = 90° (max) to 180° (zero). Thyristor-Switched Capacitor (TSC) switches full capacitor banks ON/OFF at zero voltage without phase control.',
    whyOthersWrong: 'TCR injects odd harmonics (5th, 7th) so filters are paired alongside it.',
    tamil: 'TCR தொடர்ந்து lagging VAR கட்டுப்படுத்தும்; TSC படியளவாக (steps) leading VAR சேர்க்கும்.'
  },
  {
    id: 'sf-20',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'An over-excited synchronous condenser connected at a substation bus behaves electrically like a:',
    options: { A: 'Pure resistor', B: 'Shunt inductor absorbing VARs', C: 'Shunt capacitor supplying lagging VARs', D: 'Step-up transformer' },
    correctKey: 'C',
    whyCorrect: 'An unloaded over-excited synchronous motor draws LEADING current — equivalent to supplying reactive power (VARs) to inductive loads to boost bus voltage.',
    whyOthersWrong: 'When UNDER-excited, it draws lagging current and behaves like a shunt reactor.',
    tamil: 'Over-excited synchronous motor leading மின்னோட்டம் எடுத்து shunt capacitor போல் செயல்படும்.'
  },
  {
    id: 'sf-21',
    pillar: 'transmission',
    type: 'FACTS · Numerical',
    question: 'A 400 kV line has series reactance X = 120 Ω. Adding 50% series compensation changes its theoretical steady-state power transfer limit by:',
    options: { A: 'Drops by 50%', B: 'Remains unchanged', C: 'Doubles (2×)', D: 'Increases by 4×' },
    correctKey: 'C',
    whyCorrect: 'New net reactance X_net = 120 × (1 − 0.50) = 60 Ω. Since Pmax = EV/X, halving X doubles Pmax!',
    whyOthersWrong: 'If compensation is 75%, Pmax multiplies by 1/0.25 = 4×.',
    tamil: '50% series compensation செய்தால் X பாதியாகி Pmax இரட்டிப்பாகும்!'
  },
  {
    id: 'sf-22',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'Why are Static Var Compensators / Shunt Capacitors placed CLOSE TO THE LOAD (receiving end) rather than at the generating station?',
    options: {
      A: 'To minimize reactive current flowing through the entire upstream transmission line and cut I²R losses',
      B: 'Because capacitors cannot withstand 11 kV',
      C: 'To increase sending-end power angle above 90°',
      D: 'To double line charging current'
    },
    correctKey: 'A',
    whyCorrect: 'Supplying reactive power locally relieves the upstream line, transformer, and generator from carrying reactive current — slashing voltage drop and I²R losses.',
    whyOthersWrong: 'Placing capacitors at the generator helps only the generator, not the transmission line.',
    tamil: 'சுமை அருகே மின்தேக்கி வைத்தால் முழு line வழியே reactive current செல்லாமல் I²R இழப்பு குறையும்.'
  },
  {
    id: 'sf-23',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'A Phase-Shifting Transformer (PST) is primarily used in interconnected grids to control:',
    options: { A: 'System frequency directly', B: 'Active power flow split between parallel paths', C: 'Insulator string efficiency', D: 'Corona onset voltage' },
    correctKey: 'B',
    whyCorrect: 'By injecting a quadrature voltage to alter angle δ between two buses, a PST redirects active power P = (EV/X) sin δ across parallel lines without overloading one path.',
    whyOthersWrong: 'Tap-changing transformers (OLTC) inject in-phase voltage to control Q/voltage magnitude, whereas PST controls P/angle.',
    tamil: 'OLTC = V & Q கட்டுப்பாடு; Phase-Shifting Transformer = P & δ கட்டுப்பாடு.'
  },
  {
    id: 'sf-24',
    pillar: 'transmission',
    type: 'FACTS · Concept',
    question: 'Which power electronics building block is used inside both STATCOM and SSSC?',
    options: {
      A: 'Voltage Source Converter (VSC) using GTO/IGBT',
      B: 'Mechanical air-break switch',
      C: 'Mercury-arc rectifier',
      D: 'Electromagnetic induction disc'
    },
    correctKey: 'A',
    whyCorrect: 'Second-generation FACTS devices (STATCOM, SSSC, UPFC) are all built around PWM Voltage Source Converters (VSCs) with GTO/IGBT switches and a DC link capacitor.',
    whyOthersWrong: 'First-generation FACTS (SVC, TCSC) use conventional thyristor-controlled reactors/capacitors.',
    tamil: 'STATCOM, SSSC, UPFC ஆகிய அனைத்தும் VSC (IGBT/GTO) அடிப்படையில் இயங்குகின்றன.'
  }
];

export const TN_GRID_FACTS = {
  voltages: [
    { level: '765 kV / 400 kV', role: 'Ultra/Extra-High Voltage backbone (TANTRANSCO / PGCIL)', note: 'Inter-regional bulk transfer (bundled conductors)' },
    { level: '230 kV', role: 'Primary State Transmission grid', note: 'Links major power plants to city/district substations' },
    { level: '110 kV', role: 'Sub-transmission ring', note: 'Feeds industrial zones & urban 110/33–11 kV SS' },
    { level: '33 kV / 22 kV', role: 'Primary Distribution', note: 'Feeds towns & large HT consumers' },
    { level: '11 kV / 415 V', role: 'Secondary Distribution (Dyn11)', note: '3φ 4-wire to domestic/commercial LT loads' }
  ],
  plants: [
    { name: 'Neyveli (NLC)', type: 'Thermal (Lignite)', note: 'Pit-head lignite thermal hub in Cuddalore district' },
    { name: 'Tuticorin (TTPS) & Mettur (MTPS)', type: 'Thermal (Coal)', note: 'Major TANGEDCO base-load coal generating stations' },
    { name: 'Kudankulam (KKNPP) & Kalpakkam (MAPS)', type: 'Nuclear', note: 'VVER PWR (Kudankulam) & PHWR (Kalpakkam) base load' },
    { name: 'Kadamparai', type: 'Pumped Storage Hydro', note: 'Classic TNPSC favorite: reversible pump-turbine peak support!' },
    { name: 'Kundah / Mettur / Pykara', type: 'Hydro', note: 'Nilgiris/Cauvery chain hydro stations (fast start/peak)' },
    { name: 'Muppandal & Kayathar', type: 'Wind Power Hub', note: 'One of India’s largest onshore wind corridors (Tirunelveli/Kanyakumari)' },
    { name: 'Kamuthi Solar Park', type: 'Solar PV', note: 'Large utility-scale PV park in Ramanathapuram district' }
  ],
  quickNotes: [
    'TANGEDCO handles Generation & Distribution in Tamil Nadu; TANTRANSCO handles Transmission (110 kV, 230 kV, 400 kV).',
    'Southern Regional Grid (SR) connects TN with Kerala, Karnataka, AP, Telangana & Puducherry (synchronously linked to NEWNE National Grid since Dec 2013).',
    'Standard Indian AC frequency = 50 Hz; allowed grid operating band tightened under IEGC (typically 49.90 – 50.05 Hz).',
    'Standard domestic supply: 230 V (1φ), 415 V (3φ 4-wire), neutral solidly earthed at Dyn11 distribution transformer.'
  ]
};
