export const CHEAT_SHEETS_PART_A = {
  1: {
    unitNumber: 1,
    romanNumeral: 'I',
    title: 'Electrical Circuits',
    yctPageCount: 11,
    isThinUnit: true,
    overviewEn:
      'High-scoring numerical unit. Master theorem validity conditions, Laplace transient initial values, resonance selectivity, and two-port symmetry/reciprocity rules.',
    overviewTa:
      'அதிக மதிப்பெண் தரும் எண் கணக்குப் பாடம். தேற்ற நிபந்தனைகள், Laplace தொடக்க மதிப்புகள், ஒத்ததிர்வு (resonance) மற்றும் two-port சமச்சீர் விதிகளை உறுதியாகப் படிக்கவும்.',
    sections: [
      {
        id: 'u1-theorems',
        title: 'Network Theorems & Validity Matrix',
        subtitle: 'Instant check for TNPSC conceptual MCQs',
        summaryEn: 'Check linearity, bilaterality, and source dependency before applying any theorem.',
        summaryTa: 'எந்த தேற்றத்தையும் பயன்படுத்தும் முன் linear, bilateral மற்றும் dependent source நிபந்தனைகளைச் சரிபார்க்கவும்.',
        tables: [
          {
            caption: 'Theorem Applicability Cheat-Table',
            headers: ['Theorem', 'Linear?', 'Bilateral?', 'Dependent Sources?', 'Key Exam Rule'],
            rows: [
              ['Superposition', 'Yes', 'Not required', 'Keep active!', 'Cannot apply directly to Power (P ∝ I² or V²)'],
              ['Thevenin / Norton', 'Yes', 'Not required', 'Allowed (use test source)', 'Rth = Voc / Isc; independent sources zeroed'],
              ['Reciprocity', 'Yes', 'Yes', 'No (passive only)', 'Single independent source; V/I ratio unchanged on swap'],
              ['Max Power Transfer (DC)', 'Yes', 'Not required', 'Allowed', 'RL = Rth, max efficiency = 50%'],
              ['Max Power Transfer (AC)', 'Yes', 'Not required', 'Allowed', 'ZL = Zth* (conjugate match); if purely resistive RL = |Zth|'],
              ['Millman', 'Yes', 'Not required', 'Allowed', 'Combines parallel voltage branches directly']
            ]
          }
        ],
        formulas: [
          {
            label: 'Maximum Power (DC)',
            latex: 'P_{\\max} = \\frac{V_{th}^2}{4 R_{th}}',
            unit: 'W',
            trap: 'Efficiency is 50% at maximum power, NOT 100%.',
            shortcut: 'Remember: Vth² divided by 4Rth.',
            tamil: 'அதிகபட்ச திறனில் (RL = Rth) செயல்திறன் 50% மட்டுமே.'
          },
          {
            label: 'Star-to-Delta (Equal Resistors)',
            latex: 'R_{\\Delta} = 3 R_Y',
            unit: 'Ω',
            trap: 'Do not divide by 3; Delta is always 3× larger than Star.',
            shortcut: 'Mnemonic: "Delta is Big (×3), Star is Small (÷3)".',
            tamil: 'சம மின்தடைகளில் Delta = 3 × Star.'
          }
        ],
        traps: [
          {
            en: 'For a pure inductor with zero initial current, at t = 0⁺ it acts as an OPEN circuit; at t = ∞ (DC) as a SHORT circuit.',
            ta: 'தொடக்க மின்னோட்டம் பூஜ்ஜியம் எனில் Inductor: t=0⁺ இல் open, t=∞ இல் short circuit.'
          },
          {
            en: 'For a pure uncharged capacitor, at t = 0⁺ it acts as a SHORT circuit; at t = ∞ (DC) as an OPEN circuit.',
            ta: 'தொடக்க மின்னழுத்தம் பூஜ்ஜியம் எனில் Capacitor: t=0⁺ இல் short, t=∞ இல் open circuit.'
          }
        ]
      },
      {
        id: 'u1-resonance',
        title: 'RLC Resonance, Selectivity & Three-Phase',
        subtitle: 'Series vs parallel resonance + balanced 3φ conversions',
        summaryEn: 'At resonance, reactive parts cancel leaving purely resistive unity power factor.',
        summaryTa: 'ஒத்ததிர்வில் (resonance) XL = XC ஆகி சக்திக் காரணி (power factor) 1 ஆக இருக்கும்.',
        tables: [
          {
            caption: 'Series vs Parallel RLC Resonance',
            headers: ['Property', 'Series RLC', 'Parallel RLC (Ideal)'],
            rows: [
              ['Impedance at f₀', 'Minimum (Z = R)', 'Maximum (Z = L / RC)'],
              ['Current at f₀', 'Maximum (V / R)', 'Minimum'],
              ['Quality Factor Q', '(1/R)√(L/C)', 'R√(C/L)'],
              ['Bandwidth (rad/s)', 'ω₀ / Q = R / L', 'ω₀ / Q = 1 / (RC)'],
              ['Magnification', 'Voltage (Q·V)', 'Current (Q·I)']
            ]
          },
          {
            caption: 'Balanced 3-Phase Star vs Delta',
            headers: ['Quantity', 'Star (Y)', 'Delta (Δ)'],
            rows: [
              ['Line vs Phase Voltage', 'VL = √3 Vph (leads +30°)', 'VL = Vph'],
              ['Line vs Phase Current', 'IL = Iph', 'IL = √3 Iph (lags −30°)'],
              ['Total Active Power', '√3 VL IL cos φ', '√3 VL IL cos φ (same!)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Resonant Frequency',
            latex: 'f_0 = \\frac{1}{2\\pi\\sqrt{LC}}',
            unit: 'Hz',
            trap: 'Geometric mean rule: f₀ = √(f₁ · f₂), NOT (f₁ + f₂)/2!',
            shortcut: 'ω₀ = 1/√(LC) rad/s.',
            tamil: 'f₀ என்பது f₁ மற்றும் f₂ இன் பெருக்கல் சராசரி (√f₁f₂).'
          },
          {
            label: 'Two-Wattmeter Power Factor',
            latex: '\\tan\\phi = \\sqrt{3}\\,\\frac{W_1 - W_2}{W_1 + W_2}',
            unit: 'dimensionless',
            trap: 'If one wattmeter reads zero, PF = 0.5 (φ = 60°). If W1 = −W2, PF = 0.',
            shortcut: 'W1 = W2 ⇒ PF = 1.0.',
            tamil: 'ஒரு wattmeter பூஜ்ஜியம் காட்டினால் சக்திக் காரணி 0.5.'
          }
        ]
      },
      {
        id: 'u1-twoport',
        title: 'Two-Port Networks & Transients',
        subtitle: 'Z, Y, ABCD, h parameter conditions & time constants',
        summaryEn: 'Memorize reciprocity and symmetry determinant conditions — asked in almost every AE exam.',
        summaryTa: 'Two-port சமச்சீர் (symmetry) மற்றும் reciprocity நிபந்தனைகளை மனப்பாடம் செய்யவும்.',
        tables: [
          {
            caption: 'Two-Port Symmetry & Reciprocity Conditions',
            headers: ['Parameter', 'Reciprocal Condition', 'Symmetrical Condition', 'Cascade / Connection'],
            rows: [
              ['Z (Impedance)', 'Z12 = Z21', 'Z11 = Z22', 'Series connection adds Z'],
              ['Y (Admittance)', 'Y12 = Y21', 'Y11 = Y22', 'Parallel connection adds Y'],
              ['ABCD (Transmission)', 'AD − BC = 1', 'A = D', 'Cascade multiplies ABCD'],
              ['h (Hybrid)', 'h12 = −h21', 'h11h22 − h12h21 = 1', 'Series-Parallel adds h']
            ]
          }
        ],
        formulas: [
          {
            label: 'RL / RC Time Constants',
            latex: '\\tau_{RL} = \\frac{L}{R}, \\qquad \\tau_{RC} = RC',
            unit: 's',
            trap: 'After 1τ, response reaches 63.2% of final value; after 5τ, ≈99.3% (steady state).',
            shortcut: 'At t = 5τ consider transient complete.',
            tamil: '1τ-இல் 63.2% மற்றும் 5τ-இல் முழு நிலையான மதிப்பு அடையும்.'
          }
        ]
      }
    ]
  },

  2: {
    unitNumber: 2,
    romanNumeral: 'II',
    title: 'Electric and Magnetic Fields',
    yctPageCount: 8,
    isThinUnit: true,
    overviewEn:
      'Expanded capsule sheet covering the full Electrostatics–Magnetostatics duality, all 4 Maxwell equations, boundary conditions, Poynting vector, and wave skin depth.',
    overviewTa:
      'மின்புலம்–காந்தப்புலம் ஒப்பீடு, 4 Maxwell சமன்பாடுகள், boundary conditions, Poynting vector மற்றும் skin depth ஆகியவற்றை முழுமையாக இணைத்த குறிப்புகள்.',
    sections: [
      {
        id: 'u2-duality',
        title: 'Electrostatics vs Magnetostatics Duality',
        subtitle: 'Learn one side, get the other free',
        summaryEn: 'Direct analogy table speeds up formula recall under exam pressure.',
        summaryTa: 'ஒரு பகுதியைப் படித்தால் மறுபகுதியை எளிதாக நினைவு கொள்ளலாம்.',
        tables: [
          {
            caption: 'Electric vs Magnetic Quantity Duality',
            headers: ['Electrostatics', 'Magnetostatics', 'Notes / SI Unit'],
            rows: [
              ['Charge Q (C)', 'Current element I·dl (A·m)', 'No isolated magnetic monopole'],
              ['Flux density D = εE (C/m²)', 'Flux density B = μH (Wb/m² or T)', 'ε₀ = 8.854×10⁻¹² F/m, μ₀ = 4π×10⁻⁷ H/m'],
              ['Electric Field E (V/m)', 'Magnetic Field H (A/m)', 'E = −∇V; B = ∇ × A'],
              ['Gauss Law: ∮D·dS = Qenc', 'Gauss Mag: ∮B·dS = 0', 'B lines always form closed loops'],
              ['Energy density ½εE²', 'Energy density ½μH² = B²/(2μ)', 'Unit: J/m³'],
              ['Capacitance C = εA/d (F)', 'Inductance L = μN²A/l (H)', 'Electric vs Magnetic storage']
            ]
          },
          {
            caption: 'Electric Field Decay by Geometry',
            headers: ['Charge Source', 'E-Field Variation', 'V (Potential) Variation'],
            rows: [
              ['Point charge', '1 / r²', '1 / r'],
              ['Infinite line charge', '1 / r', 'ln(r)'],
              ['Infinite sheet charge', 'Constant (ρs / 2ε₀)', 'Linear with r'],
              ['Electric dipole (far field)', '1 / r³', '1 / r²']
            ]
          }
        ],
        formulas: [
          {
            label: 'Intrinsic Impedance of Free Space',
            latex: '\\eta_0 = \\sqrt{\\frac{\\mu_0}{\\varepsilon_0}} \\approx 120\\pi \\approx 377\\;\\Omega',
            unit: 'Ω',
            trap: 'Velocity in free space c = 1/√(μ₀ε₀) = 3 × 10⁸ m/s.',
            shortcut: 'Remember 120π = 377 Ω for free space.',
            tamil: 'வெற்றிடத்தின் intrinsic impedance = 120π ≈ 377 Ω.'
          },
          {
            label: 'Conductor Skin Depth',
            latex: '\\delta = \\frac{1}{\\sqrt{\\pi f \\mu \\sigma}}',
            unit: 'm',
            trap: 'If frequency increases 4×, skin depth halves (δ ∝ 1/√f).',
            shortcut: 'Higher frequency → current hugs the surface more.',
            tamil: 'அதிர்வெண் 4 மடங்கு அதிகரித்தால் skin depth பாதியாகக் குறையும்.'
          }
        ]
      },
      {
        id: 'u2-maxwell',
        title: 'Maxwell’s Four Equations & Physical Meaning',
        subtitle: 'Point (differential) & integral forms side-by-side',
        summaryEn: 'Displacement current term ∂D/∂t is Maxwell’s key addition enabling EM wave propagation.',
        summaryTa: 'மின் காந்த அலை பரவுவதற்கு முக்கியமானது Maxwell சேர்த்த displacement current (∂D/∂t).',
        tables: [
          {
            caption: 'Maxwell’s Equations (Time-Varying Form)',
            headers: ['Law', 'Differential Form', 'Integral Form', 'Physical Meaning'],
            rows: [
              ['Gauss (Electric)', '∇ · D = ρv', '∮ D·dS = Qenc', 'Charges are sources/sinks of D'],
              ['Gauss (Magnetic)', '∇ · B = 0', '∮ B·dS = 0', 'No magnetic monopoles'],
              ['Faraday', '∇ × E = −∂B/∂t', '∮ E·dl = −dΦ/dt', 'Changing B induces E'],
              ['Ampere–Maxwell', '∇ × H = J + ∂D/∂t', '∮ H·dl = Ic + Id', 'Current or changing D creates H']
            ]
          },
          {
            caption: 'EM Boundary Conditions Cheat-Sheet',
            headers: ['Field Component', 'Dielectric–Dielectric (ρs = 0, K = 0)', 'At Perfect Conductor Surface'],
            rows: [
              ['Tangential E (Et)', 'Et1 = Et2 (continuous)', 'Et = 0'],
              ['Normal D (Dn)', 'Dn1 = Dn2 (continuous)', 'Dn = ρs'],
              ['Normal B (Bn)', 'Bn1 = Bn2 (continuous)', 'Bn = 0'],
              ['Tangential H (Ht)', 'Ht1 = Ht2 (continuous)', 'Ht = K (surface current)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Poynting Vector (Power Flow Density)',
            latex: '\\mathbf{S} = \\mathbf{E} \\times \\mathbf{H}',
            unit: 'W/m²',
            trap: 'Direction of wave propagation is perpendicular to BOTH E and H (right-hand rule).',
            shortcut: 'S = E × H gives watts per square meter.',
            tamil: 'ஆற்றல் பாயும் திசை E மற்றும் H இரண்டிற்கும் செங்குத்தானது.'
          }
        ],
        traps: [
          {
            en: 'In a lossless medium (σ = 0), attenuation constant α = 0 and E lags H by 0° (in phase). In a good conductor, E leads H by 45°.',
            ta: 'Lossless ஊடகத்தில் E மற்றும் H ஒரே கட்டத்தில் (0°) இருக்கும்; good conductor-இல் E 45° முன்னோக்கி இருக்கும்.'
          },
          {
            en: 'Gauss law applies to static charges in any geometry, but is useful for finding E only when symmetry exists (sphere, cylinder, plane).',
            ta: 'சமச்சீர் வடிவங்களில் மட்டுமே Gauss விதியைக் கொண்டு E எளிதாகக் காணலாம்.'
          }
        ]
      }
    ]
  },

  3: {
    unitNumber: 3,
    romanNumeral: 'III',
    title: 'Measurements and Instrumentation',
    yctPageCount: 21,
    isThinUnit: false,
    overviewEn:
      'Focus heavily on instrument types (PMMC vs MI vs Dynamometer), all AC/DC bridge applications, error propagation formulas, CRO Lissajous patterns, and energy meter creeping.',
    overviewTa:
      'PMMC / MI / Dynamometer வேறுபாடுகள், AC/DC bridge அட்டவணை, error propagation மற்றும் CRO Lissajous வடிவங்கள் முக்கியம்.',
    sections: [
      {
        id: 'u3-instruments',
        title: 'Indicating Instruments & Torque Types',
        subtitle: 'Read type, scale shape, damping, and AC/DC usability instantly',
        tables: [
          {
            caption: 'Analog Meter Comparison Matrix',
            headers: ['Instrument', 'Supply', 'Scale', 'Damping', 'Measures Value'],
            rows: [
              ['PMMC', 'DC only', 'Uniform (linear)', 'Eddy current', 'Average value'],
              ['Moving Iron (MI)', 'AC & DC', 'Non-uniform (θ ∝ I²)', 'Air friction', 'RMS value'],
              ['Electrodynamometer', 'AC & DC', 'Non-uniform (Am/V); Uniform (Watt)', 'Air friction', 'RMS (Avg power)'],
              ['Induction Type', 'AC only', 'Uniform / non-uniform', 'Eddy current', 'Energy (kWh), power'],
              ['Electrostatic', 'AC & DC (HV)', 'Non-uniform (θ ∝ V²)', 'Fluid / air', 'High voltage (kV), zero current']
            ]
          }
        ],
        formulas: [
          {
            label: 'Ammeter Shunt / Voltmeter Multiplier',
            latex: 'R_{sh} = \\frac{R_m}{m - 1}, \\qquad R_{se} = R_m(m - 1)',
            unit: 'Ω',
            trap: 'm = I/Im for ammeter shunt; m = V/Vm for voltmeter series multiplier.',
            shortcut: 'Shunt is smaller (÷), Multiplier is larger (×).',
            tamil: 'Shunt மின்தடை சிறியது (÷); Series multiplier பெரியது (×).'
          },
          {
            label: 'Error Propagation (Product / Power)',
            latex: 'y = \\frac{A^p B^q}{C^r} \\implies \\%e_y = |p|\\%e_A + |q|\\%e_B + |r|\\%e_C',
            unit: '%',
            trap: 'Relative limiting errors ALWAYS ADD even for division (C^r).',
            shortcut: 'Never subtract worst-case percentage errors.',
            tamil: 'வகுத்தல் இருந்தாலும் அதிகபட்ச சதவீதப் பிழைகள் எப்போதும் கூட்டும்!'
          }
        ]
      },
      {
        id: 'u3-bridges',
        title: 'DC & AC Bridge Selection Matrix',
        subtitle: 'Guaranteed 2–3 direct matching questions in every exam',
        tables: [
          {
            caption: 'Master Bridge Cheat-Sheet',
            headers: ['Bridge Name', 'Measures', 'Q / Range Speciality', 'Freq Dependent?'],
            rows: [
              ['Wheatstone', 'Medium resistance', '1 Ω – 100 kΩ', 'DC'],
              ['Kelvin Double', 'Low resistance', '< 1 Ω (eliminates lead/contact error)', 'DC'],
              ['Megger / Loss of charge', 'High / Insulation R', '> 100 kΩ (MΩ–GΩ)', 'DC'],
              ['Maxwell L–C', 'Medium-Q inductance', '1 < Q < 10', 'No'],
              ['Hay’s Bridge', 'High-Q inductance', 'Q > 10', 'Yes'],
              ['Anderson Bridge', 'Low-Q inductance', 'Q < 1 (precise)', 'No'],
              ['Schering Bridge', 'Capacitance & tan δ', 'Dielectric loss, HV cables', 'No (for C)'],
              ['Wien Bridge', 'Frequency (f) / C', 'f = 1 / (2π√(R1R2C1C2))', 'Yes']
            ]
          }
        ],
        traps: [
          {
            en: 'For a Q-meter, true Q differs from measured Q due to distributed self-capacitance (Cd): Qtrue = Qmeas(1 + Cd/C).',
            ta: 'Q-meter இல் சுய-மின்தேக்கத்தால் (Cd) உண்மையான Q மதிப்பு அளவிடப்பட்டதை விட அதிகம்.'
          },
          {
            en: 'Energy meter creeping (disc rotating at no-load) is prevented by drilling two diametrically opposite holes in the aluminium disc.',
            ta: 'Energy meter creeping-ஐ தடுக்க வட்டில் எதிரெதிர் பக்கங்களில் இரு துளைகள் இடப்படும்.'
          }
        ]
      },
      {
        id: 'u3-cro',
        title: 'CRO, Lissajous Patterns & Transducers',
        subtitle: 'Fast phase-angle and frequency ratio tricks',
        formulas: [
          {
            label: 'Lissajous Phase Angle (Ellipse)',
            latex: '\\sin\\phi = \\frac{y_1}{y_2} = \\frac{x_1}{x_2}',
            unit: 'rad / °',
            trap: 'Straight line in 1st/3rd quadrant = 0°; Circle = 90° (equal amplitudes); 2nd/4th quadrant = 180°.',
            shortcut: 'f_y / f_x = (horizontal tangencies) / (vertical tangencies).',
            tamil: 'f_y / f_x = கிடைமட்டத் தொடு புள்ளிகள் / செங்குத்துத் தொடு புள்ளிகள்.'
          }
        ],
        traps: [
          {
            en: 'LVDT works on mutual induction (AC output, zero output at null); Thermistor is NTC (resistance drops with temperature); Piezoelectric transducer needs dynamic/changing force only.',
            ta: 'Thermistor NTC வகை; Piezoelectric மாறும் விசையை மட்டுமே அளவிடும் (static அல்ல).'
          }
        ]
      }
    ]
  },

  4: {
    unitNumber: 4,
    romanNumeral: 'IV',
    title: 'Control Systems',
    yctPageCount: 6,
    isThinUnit: true,
    overviewEn:
      'DEEP EXPANSION: YCT Notes has only 6 pages for Unit IV. This complete cheat sheet fills every gap: Routh-Hurwitz shortcuts, 2nd-order metrics, steady-state error table, Bode/Nyquist margins, Root Locus rules, and PID tuning.',
    overviewTa:
      'விரிவான குறிப்புகள்: YCT Notes-இல் Unit IV வெறும் 6 பக்கங்கள் மட்டுமே. Routh-Hurwitz, 2nd-order, steady-state error, Bode/Nyquist, Root Locus மற்றும் PID அனைத்தும் இதில் முழுமையாக உள்ளன.',
    sections: [
      {
        id: 'u4-timeresponse',
        title: '2nd-Order Step Response & Steady-State Errors',
        subtitle: 'Core formulas for numerical & conceptual questions',
        tables: [
          {
            caption: 'Steady-State Error Table (Unity Negative Feedback)',
            headers: ['System Type (poles at s=0)', 'Step Input (Kp)', 'Ramp Input (Kv)', 'Parabolic Input (Ka)'],
            rows: [
              ['Type 0', '1 / (1 + Kp)  [finite]', '∞', '∞'],
              ['Type 1', '0', '1 / Kv  [finite]', '∞'],
              ['Type 2', '0', '0', '1 / Ka  [finite]']
            ]
          },
          {
            caption: 'Damping Regimes & Closed-Loop Poles',
            headers: ['ζ Range', 'Pole Locations', 'Step Response'],
            rows: [
              ['ζ = 0', 'Purely imaginary (±jωn)', 'Sustained oscillations (undamped)'],
              ['0 < ζ < 1', 'Complex conjugate LHP (−ζωn ± jωd)', 'Underdamped (overshoot present)'],
              ['ζ = 1', 'Repeated real LHP (−ωn, −ωn)', 'Critically damped (fastest without overshoot)'],
              ['ζ > 1', 'Distinct real LHP', 'Overdamped (sluggish)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Maximum Percent Overshoot',
            latex: '\\%M_p = e^{-\\pi\\zeta / \\sqrt{1-\\zeta^2}} \\times 100\\%',
            unit: '%',
            trap: '%Mp depends ONLY on damping ratio ζ, NOT on ωn!',
            shortcut: 'ζ = 0.5 → 16.3%; ζ = 0.707 → 4.3%; ζ = 1 → 0%.',
            tamil: 'Overshoot %Mp என்பது ζ மதிப்பை மட்டுமே சார்ந்துள்ளது.'
          },
          {
            label: 'Settling Time & Peak Time',
            latex: 't_p = \\frac{\\pi}{\\omega_n\\sqrt{1-\\zeta^2}}, \\qquad t_s(2\\%) = \\frac{4}{\\zeta\\omega_n}, \\qquad t_s(5\\%) = \\frac{3}{\\zeta\\omega_n}',
            unit: 's',
            trap: 'Rise time tr = (π − θ) / ωd, where θ = cos⁻¹(ζ) in radians!',
            shortcut: '2% criterion = 4τ; 5% criterion = 3τ (τ = 1/ζωn).',
            tamil: '2% settling time = 4/(ζωn), 5% settling time = 3/(ζωn).'
          }
        ]
      },
      {
        id: 'u4-routh',
        title: 'Routh-Hurwitz & Root Locus Shortcuts',
        subtitle: 'Instant stability checks without factoring polynomials',
        tables: [
          {
            caption: 'Routh-Hurwitz Special Cases',
            headers: ['Observation in Routh Array', 'Meaning', 'Action / Shortcut'],
            rows: [
              ['All first-column entries > 0', 'Stable (all poles in LHP)', 'Number of sign changes = # of RHP poles'],
              ['Single zero in first column', 'Potential instability', 'Replace 0 with small ε > 0, check sign changes'],
              ['Entire row of zeros (ROZ)', 'Symmetric poles (jω axis or ±σ)', 'Form auxiliary polynomial A(s) from previous row; differentiate dA/ds'],
              ['3rd order: s³ + as² + bs + c = 0', 'Quick stability test', 'Stable iff a, b, c > 0 AND ab > c']
            ]
          },
          {
            caption: 'Root Locus Essential Rules',
            headers: ['Rule', 'Formula / Fact'],
            rows: [
              ['Number of branches', 'N = max(P, Z)  (usually P)'],
              ['Asymptote angles', '(2q + 1)·180° / (P − Z),  q = 0, 1, …, P−Z−1'],
              ['Centroid (real axis)', 'σ = (Σ Re(poles) − Σ Re(zeros)) / (P − Z)'],
              ['Real-axis segment', 'Exists to the LEFT of an ODD total count of real poles + zeros'],
              ['Breakaway points', 'Solve dK/ds = 0 (real roots lying on root locus)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Mason’s Gain Formula (SFG)',
            latex: 'T = \\frac{1}{\\Delta} \\sum_k P_k \\Delta_k',
            unit: 'ratio',
            trap: 'Δ = 1 − (ΣL1) + (ΣL2 non-touching) − (ΣL3 non-touching) + …',
            shortcut: 'Δk sets all loops touching path k to zero.',
            tamil: 'Δk கணக்கிடும்போது பாதை k-ஐ தொடும் loop-களை நீக்கவும்.'
          }
        ]
      },
      {
        id: 'u4-freq-pid',
        title: 'Bode, Nyquist, Margins & PID Tuning',
        subtitle: 'Frequency domain stability & compensator effects',
        tables: [
          {
            caption: 'PID & Compensator Effects Summary',
            headers: ['Controller / Action', 'Rise Time', 'Overshoot', 'Settling Time', 'Steady-State Error'],
            rows: [
              ['P (Proportional)', 'Decreases', 'Increases', 'Small change', 'Decreases (non-zero)'],
              ['I (Integral / Lag)', 'Decreases', 'Increases', 'Increases', 'Eliminates (adds pole at 0)'],
              ['D (Derivative / Lead)', 'Small change', 'Decreases', 'Decreases', 'No direct change (adds damping)'],
              ['PID', 'Fast', 'Controlled', 'Short', 'Zero']
            ]
          },
          {
            caption: 'Stability from Gain Margin (GM) & Phase Margin (PM)',
            headers: ['Condition', 'ωpc vs ωgc', 'System Status'],
            rows: [
              ['GM > 0 dB and PM > 0°', 'ωgc < ωpc', 'Closed-loop STABLE'],
              ['GM = 0 dB and PM = 0°', 'ωgc = ωpc', 'Marginally stable (oscillates)'],
              ['GM < 0 dB or PM < 0°', 'ωgc > ωpc', 'Closed-loop UNSTABLE']
            ]
          }
        ],
        formulas: [
          {
            label: 'Gain & Phase Margin',
            latex: 'GM = \\frac{1}{|G(j\\omega_{pc})H(j\\omega_{pc})|}, \\qquad PM = 180^\\circ + \\angle G(j\\omega_{gc})H(j\\omega_{gc})',
            unit: 'dB / °',
            trap: 'For a pure minimum-phase 1st-order system, GM = ∞ and PM is always positive.',
            shortcut: 'In Bode plot, each pole adds −20 dB/dec & −90°; each zero adds +20 dB/dec & +90°.',
            tamil: 'ஒவ்வொரு pole-க்கும் −20 dB/dec சாய்வும் −90° phase மாற்றமும் ஏற்படும்.'
          },
          {
            label: 'State-Space Transfer Function',
            latex: 'G(s) = C(sI - A)^{-1}B + D',
            unit: 'matrix',
            trap: 'Controllability matrix Qc = [B AB … A^(n−1)B]; Observability Qo = [C; CA; …; CA^(n−1)] must have full rank n.',
            shortcut: 'Eigenvalues of matrix A = poles of the system.',
            tamil: 'Matrix A-ன் eigenvalues தான் system-ன் poles ஆகும்.'
          }
        ],
        traps: [
          {
            en: 'Adding a pole shifts the root locus RIGHT (reduces stability). Adding a zero shifts it LEFT (improves stability).',
            ta: 'Pole சேர்த்தால் நிலைத்தன்மை குறையும் (வலது பக்கம்); Zero சேர்த்தால் நிலைத்தன்மை கூடும் (இடது பக்கம்).'
          },
          {
            en: 'Nyquist criterion: N = P − Z (counter-clockwise encirclements of −1 + j0 equal open-loop RHP poles minus closed-loop RHP poles).',
            ta: 'Nyquist: Z = 0 ஆனால் மட்டுமே closed-loop system நிலைத்தன்மையுடையது.'
          }
        ]
      }
    ]
  }
};
