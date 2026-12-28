export const CHEAT_SHEETS_PART_B = {
  5: {
    unitNumber: 5,
    romanNumeral: 'V',
    title: 'Electrical Machines',
    yctPageCount: 20,
    isThinUnit: false,
    overviewEn:
      'Highest mechanical/visual intuition unit. Master transformer OC/SC tests, DC motor back-EMF & speed control, induction motor slip relations, and synchronous machine V-curves.',
    overviewTa:
      'மின்மாற்றி OC/SC சோதனைகள், DC motor வேகக் கட்டுப்பாடு, Induction motor slip மற்றும் Synchronous V-curves மிக முக்கியம்.',
    sections: [
      {
        id: 'u5-transformers',
        title: 'Transformers: Tests, Losses & Connections',
        subtitle: 'OC vs SC test + max efficiency condition',
        tables: [
          {
            caption: 'Open-Circuit (OC) vs Short-Circuit (SC) Test',
            headers: ['Test', 'Side Energized', 'Other Side', 'Voltage / Current', 'Measures'],
            rows: [
              ['Open-Circuit (OC)', 'LV side', 'HV open', 'Rated V, rated f', 'Core (iron) loss Pi, R0, X0'],
              ['Short-Circuit (SC)', 'HV side', 'LV shorted', 'Reduced V (~5–10%), rated I', 'Full-load copper loss Pcu, R0eq, X0eq']
            ]
          },
          {
            caption: '3-Phase Transformer Connections (Most Asked)',
            headers: ['Connection', 'Phase Shift', 'Primary Use'],
            rows: [
              ['Dyn11 (Δ–Y)', 'LV leads HV by +30°', 'Distribution substations (neutral for 1φ loads)'],
              ['Yd1 (Y–Δ)', 'LV lags HV by −30°', 'Generating station step-up'],
              ['Yy0', '0°', 'Rare (3rd harmonic issues without tertiary)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Transformer EMF Equation',
            latex: 'E = 4.44\\,f\\,N\\,\\Phi_m',
            unit: 'V',
            trap: 'If f drops while V is constant, Φm = V/(4.44fN) rises and core saturates!',
            shortcut: '4.44 = √2 × π (RMS of sine wave).',
            tamil: 'V மாறாமல் f குறைந்தால் காந்தப் பாயம் Φm அதிகரித்து core saturate ஆகும்.'
          },
          {
            label: 'Load for Maximum Efficiency',
            latex: 'x = \\sqrt{\\frac{P_i}{P_{cu,fl}}}',
            unit: 'fraction of FL',
            trap: 'Maximum efficiency occurs when Variable Copper Loss = Constant Iron Loss.',
            shortcut: 'Zero voltage regulation happens only at leading PF.',
            tamil: 'Copper loss = Iron loss ஆகும்போது அதிகபட்ச செயல்திறன் கிடைக்கும்.'
          }
        ]
      },
      {
        id: 'u5-dc-machines',
        title: 'DC Machines & Starting Methods',
        subtitle: 'Lap vs Wave winding + speed-torque behavior',
        tables: [
          {
            caption: 'Lap vs Wave Winding & DC Motors',
            headers: ['Type / Winding', 'Key Property', 'Typical Application'],
            rows: [
              ['Lap winding (A = P)', 'High current, low voltage', 'Low-V, high-I machines (welding)'],
              ['Wave winding (A = 2)', 'High voltage, low current', 'High-V, low-I machines'],
              ['DC Shunt Motor', 'Nearly constant speed (N drops slightly)', 'Lathes, centrifugal pumps, fans'],
              ['DC Series Motor', 'T ∝ I² (huge starting torque); runaway at no-load!', 'Traction, cranes, hoists'],
              ['DC Cumulatively Compound', 'High starting torque + safe no-load speed', 'Elevators, rolling mills, punches']
            ]
          }
        ],
        formulas: [
          {
            label: 'DC Speed & Back EMF',
            latex: 'E_b = \\frac{\\Phi Z N P}{60 A}, \\qquad N \\propto \\frac{V - I_a R_a}{\\Phi}',
            unit: 'V / rpm',
            trap: 'Never start or run a DC Series motor at no load — Φ → 0 causes dangerously infinite speed.',
            shortcut: 'Field weakening → above rated speed; Armature control → below rated speed.',
            tamil: 'DC Series motor-ஐ சுமையின்றி (no-load) ஒருபோதும் இயக்கக் கூடாது.'
          }
        ]
      },
      {
        id: 'u5-ac-motors',
        title: 'Induction & Synchronous Machines',
        subtitle: 'Slip-power ratio, V-curves & hunting',
        tables: [
          {
            caption: 'Induction Motor Starting Methods',
            headers: ['Starter', 'Starting Current / Voltage', 'Starting Torque', 'Best For'],
            rows: [
              ['DOL', '100% V (5–8× Ifl)', '100% Tst', 'Small motors (< 5 HP)'],
              ['Star-Delta (Y–Δ)', 'V/√3 (I reduced to 1/3)', 'Reduced to 1/3 (33%)', 'Medium motors (normal Δ run)'],
              ['Auto-transformer (tap x)', 'I reduced to x²', 'T reduced to x²', 'Large squirrel-cage motors'],
              ['Rotor resistance', 'Low current', 'Very high (up to Tmax!)', 'Slip-ring (wound rotor) only']
            ]
          }
        ],
        formulas: [
          {
            label: 'Induction Motor Rotor Power Split',
            latex: 'P_g : P_{cu,r} : P_m = 1 : s : (1 - s)',
            unit: 'ratio',
            trap: 'Rotor frequency fr = s·f. At blocked rotor (s = 1), fr = f.',
            shortcut: 'Air-gap power Pg = 1, rotor copper loss = s, mechanical power = 1−s.',
            tamil: 'Pg : Pcu : Pm = 1 : s : (1−s). Rotor அதிர்வெண் fr = s·f.'
          },
          {
            label: 'Synchronous Speed',
            latex: 'N_s = \\frac{120 f}{P}',
            unit: 'rpm',
            trap: 'For 50 Hz: 2-pole = 3000, 4-pole = 1500, 6-pole = 1000, 8-pole = 750 rpm.',
            shortcut: 'Over-excited sync motor acts like a capacitor (leading PF — sync condenser).',
            tamil: 'Over-excited Synchronous motor leading PF-இல் மின்தேக்கியாக செயல்படும்.'
          }
        ]
      }
    ]
  },

  6: {
    unitNumber: 6,
    romanNumeral: 'VI',
    title: 'Power Systems',
    yctPageCount: 41,
    isThinUnit: false,
    overviewEn:
      'LONGEST UNIT (41 YCT pages!) split into 6 bite-size jumpable sub-sections: Generation, Transmission & ABCD, Per-Unit & Faults, Protection & Relays, Stability & Economic Dispatch, and Energy Auditing.',
    overviewTa:
      'மிகப்பெரிய பாடம் (41 YCT பக்கங்கள்) — எளிதாகப் படிக்க 6 சிறு பிரிவுகளாகப் பிரிக்கப்பட்டுள்ளது.',
    sections: [
      {
        id: 'u6-generation',
        title: '1. Generation & Load Factors',
        subtitle: 'Plant efficiency order, load factor, diversity factor',
        tables: [
          {
            caption: 'Power Plant Quick Comparison',
            headers: ['Plant Type', 'Capital Cost', 'Running Cost', 'Best Role'],
            rows: [
              ['Thermal (Coal)', 'Moderate', 'High (Rankine ~35–42%)', 'Base load'],
              ['Hydro', 'Very High', 'Lowest', 'Base or Peak load'],
              ['Nuclear', 'Highest', 'Low fuel cost', 'Base load (continuous)'],
              ['Gas Turbine / Diesel', 'Low', 'Very high', 'Peak load / fast startup']
            ]
          }
        ],
        formulas: [
          {
            label: 'Load & Diversity Factor',
            latex: 'LF = \\frac{\\text{Avg Load}}{\\text{Max Demand}} < 1, \\qquad DF = \\frac{\\sum \\text{Indiv. Max}}{\\text{Group Max}} > 1',
            unit: 'ratio',
            trap: 'Higher Load Factor & Diversity Factor = LOWER cost per unit (kWh).',
            shortcut: 'Load Factor ≤ 1 always; Diversity Factor ≥ 1 always!',
            tamil: 'Load Factor ≤ 1; Diversity Factor ≥ 1. இரண்டும் அதிகமானால் மின் கட்டணம் குறையும்.'
          }
        ]
      },
      {
        id: 'u6-transmission',
        title: '2. Transmission Lines, ABCD & Corona',
        subtitle: 'Short / Medium / Long lines, SIL & Ferranti effect',
        tables: [
          {
            caption: 'Line Classification & ABCD Parameters',
            headers: ['Line Type', 'Length (50 Hz)', 'Model', 'ABCD Note'],
            rows: [
              ['Short', '< 80 km', 'Series Z only (shunt neglected)', 'A = D = 1, B = Z, C = 0'],
              ['Medium', '80 – 250 km', 'Nominal π or T', 'A = D = 1 + YZ/2, AD − BC = 1'],
              ['Long', '> 250 km', 'Distributed parameters', 'A = D = cosh(γl), B = Zc·sinh(γl)']
            ]
          }
        ],
        formulas: [
          {
            label: 'Surge Impedance Loading (SIL)',
            latex: 'Z_c = \\sqrt{\\frac{L}{C}}, \\qquad \\text{SIL} = \\frac{V_L^2}{Z_c}',
            unit: 'Ω / MW',
            trap: 'At light load (< SIL), receiving voltage exceeds sending voltage (Ferranti effect — shunt reactor fixes it).',
            shortcut: 'Overhead Zc ≈ 400 Ω; Underground cable Zc ≈ 40 Ω.',
            tamil: 'குறைந்த சுமையில் Ferranti effect ஏற்படும்; Shunt reactor மூலம் கட்டுப்படுத்தலாம்.'
          }
        ],
        traps: [
          {
            en: 'Corona loss is proportional to (f + 25)·(Vph − Vd)²; bundled conductors reduce surface electric stress & corona.',
            ta: 'Bundled conductors பயன்படுத்துவதால் Corona இழப்பு மற்றும் line reactance குறையும்.'
          }
        ]
      },
      {
        id: 'u6-faults',
        title: '3. Per-Unit System & Fault Analysis',
        subtitle: 'Base conversion + LG, LL, LLG, 3φ sequence networks',
        tables: [
          {
            caption: 'Symmetrical & Unsymmetrical Fault Sequence Connections',
            headers: ['Fault Type', 'Sequence Network Connection', 'Fault Current / Key Fact'],
            rows: [
              ['3-Phase (LLL)', 'Positive (+ve) ONLY', 'If = Ea / Z1 (balanced)'],
              ['Single Line-to-Ground (LG)', '+ve, −ve, 0 in SERIES', 'If = 3Ea / (Z1 + Z2 + Z0 + 3Zf)'],
              ['Line-to-Line (LL)', '+ve & −ve in PARALLEL (no Z0!)', 'If = −j√3·Ea / (Z1 + Z2)'],
              ['Double Line-to-Ground (LLG)', '+ve, −ve, 0 in PARALLEL', 'Highest when solidly grounded']
            ]
          }
        ],
        formulas: [
          {
            label: 'Per-Unit Base Change Formula',
            latex: 'Z_{pu,\\text{new}} = Z_{pu,\\text{old}} \\left(\\frac{V_{B,\\text{old}}}{V_{B,\\text{new}}}\\right)^2 \\left(\\frac{S_{B,\\text{new}}}{S_{B,\\text{old}}}\\right)',
            unit: 'p.u.',
            trap: 'Most common exam error: inverting Vold/Vnew or Snew/Sold!',
            shortcut: 'Z ∝ S / V² (new S on top, old V on top).',
            tamil: 'புதிய S மேலே, பழைய V மேலே — இதை மாற்ற வேண்டாம்!'
          }
        ]
      },
      {
        id: 'u6-protection',
        title: '4. Switchgear, Circuit Breakers & Relays',
        subtitle: 'Distance relay zones, CB mediums & differential protection',
        tables: [
          {
            caption: 'Distance Relays & Protection Zones',
            headers: ['Relay Type', 'R–X Diagram Shape', 'Best Used For'],
            rows: [
              ['Impedance', 'Circle centered at origin', 'Medium transmission lines'],
              ['Reactance', 'Horizontal line (X = const)', 'Short lines (unaffected by arc R)'],
              ['Mho (Admittance)', 'Circle passing through origin', 'Long lines (inherently directional!)'],
              ['Differential (Merz-Price)', 'Compares I_in vs I_out', 'Generators, transformers, busbars']
            ]
          }
        ],
        traps: [
          {
            en: 'SF₆ has ~2–3× dielectric strength of air and is used for EHV/UHV breakers; Vacuum CB dominates medium voltage (11–33 kV).',
            ta: 'SF₆ EHV-க்கும், Vacuum CB 11–33 kV நடுத்தர மின்னழுத்தத்திற்கும் சிறந்தது.'
          },
          {
            en: 'Buchholz relay is gas-actuated and protects ONLY oil-immersed transformers against internal incipient faults.',
            ta: 'Buchholz relay எண்ணெய் உள்ள மின்மாற்றிகளின் உள் பழுதுகளை மட்டுமே பாதுகாக்கும்.'
          }
        ]
      },
      {
        id: 'u6-stability',
        title: '5. Stability & Economic Dispatch',
        subtitle: 'Equal-area criterion + incremental fuel cost λ',
        formulas: [
          {
            label: 'Equal-Area Criterion & Swing Eq.',
            latex: 'M\\,\\frac{d^2\\delta}{dt^2} = P_m - P_e, \\qquad P_e = \\frac{EV}{X}\\sin\\delta',
            unit: 'p.u.',
            trap: 'Transient stability improves with faster fault clearing, series capacitors, and higher system voltage.',
            shortcut: 'Synchronizing power coefficient Ps = dP/dδ = (EV/X)cos δ.',
            tamil: 'வேகமான fault clearing மற்றும் தொடர் மின்தேக்கிகள் நிலைத்தன்மையை மேம்படுத்தும்.'
          },
          {
            label: 'Economic Dispatch (No Losses)',
            latex: '\\frac{dC_1}{dP_1} = \\frac{dC_2}{dP_2} = \\dots = \\lambda',
            unit: '₹/MWh',
            trap: 'With transmission losses, multiply by penalty factor Lᵢ = 1 / (1 − ∂PL/∂Pi).',
            shortcut: 'Equal incremental cost across all active generators.',
            tamil: 'அனைத்து மின் உற்பத்தி அலகுகளின் incremental cost (dC/dP) சமமாக இருக்க வேண்டும்.'
          }
        ]
      },
      {
        id: 'u6-audit',
        title: '6. Energy Conservation & Auditing',
        subtitle: 'Power factor correction, BEE star & cable economics',
        formulas: [
          {
            label: 'Capacitor Bank Rating (kVAR)',
            latex: 'Q_c = P\\,(\\tan\\phi_1 - \\tan\\phi_2)',
            unit: 'kVAR',
            trap: 'Kelvin’s law for most economical cable size: Annual Interest/Depreciation = Annual Cost of I²R Energy Loss.',
            shortcut: 'Shunt capacitors cut reactive current, reducing I²R losses & voltage drop.',
            tamil: 'Kelvin விதி: மூலதன வட்டிச் செலவு = மின் இழப்புச் செலவு.'
          }
        ]
      }
    ]
  },

  7: {
    unitNumber: 7,
    romanNumeral: 'VII',
    title: 'Analog and Digital Electronics',
    yctPageCount: 27,
    isThinUnit: false,
    overviewEn:
      'Combine analog precision (op-amp gain, BJT biasing, oscillators) with quick digital scoring (K-maps, flip-flop excitation, counters, ADC/DAC resolution).',
    overviewTa:
      'Op-amp, BJT/MOSFET biasing மற்றும் Digital K-map, flip-flop, ADC/DAC ஆகியவற்றில் உறுதியான மதிப்பெண் எடுக்கலாம்.',
    sections: [
      {
        id: 'u7-analog',
        title: 'Op-Amps, BJT & Oscillators',
        subtitle: 'Virtual ground rules + Barkhausen criterion',
        tables: [
          {
            caption: 'Op-Amp Core Configurations',
            headers: ['Circuit', 'Closed-Loop Gain (Av)', 'Input Impedance', 'Key Trait'],
            rows: [
              ['Inverting', '−Rf / R1', 'R1', '180° phase inversion'],
              ['Non-Inverting', '1 + Rf / R1', 'Very High (→ ∞)', 'In-phase; buffer when Rf = 0'],
              ['Differentiator', '−Rf C (dVin/dt)', 'Low at high f', 'High-pass behavior'],
              ['Integrator', '−(1/RC)∫Vin dt', 'R', 'Low-pass behavior']
            ]
          }
        ],
        formulas: [
          {
            label: 'CMRR & Slew Rate',
            latex: '\\text{CMRR}_{dB} = 20\\log_{10}\\left|\\frac{A_d}{A_{cm}}\\right|, \\qquad SR = 2\\pi f_{\\max} V_p',
            unit: 'dB / V·μs⁻¹',
            trap: 'BJT CE has highest power gain; CC (emitter follower) has unity voltage gain & high Zi / low Zo; CB has high bandwidth.',
            shortcut: 'Barkhausen criterion: |Aβ| ≥ 1 and total phase shift = 0° or 360°.',
            tamil: 'Barkhausen நிபந்தனை: |Aβ| ≥ 1 மற்றும் மொத்த கட்ட மாற்றம் 0° அல்லது 360°.'
          }
        ]
      },
      {
        id: 'u7-digital',
        title: 'Flip-Flops, Counters & Logic Families',
        subtitle: 'Excitation table + ECL/TTL/CMOS comparison',
        tables: [
          {
            caption: 'Flip-Flop Characteristic Equations',
            headers: ['Flip-Flop', 'Q(next)', 'Toggle / Hold Trap'],
            rows: [
              ['SR', 'S + R′Q (SR = 0 forbidden)', 'S=R=1 is invalid!'],
              ['D', 'D', 'Transparent latch / 1-bit delay'],
              ['JK', 'JQ′ + K′Q', 'J=K=1 toggles (watch race-around!)'],
              ['T', 'T ⊕ Q', 'T=1 divides clock frequency by 2']
            ]
          },
          {
            caption: 'Logic Family Quick Ranking',
            headers: ['Family', 'Fastest?', 'Lowest Power?', 'Key Exam Fact'],
            rows: [
              ['ECL', 'YES (non-saturated)', 'No (highest power)', 'Fastest propagation delay'],
              ['TTL', 'Moderate', 'Moderate', 'Standard fan-out ≈ 10; totem-pole output'],
              ['CMOS', 'Slower at low V', 'YES (almost 0 static)', 'Highest noise margin & fan-out']
            ]
          }
        ],
        formulas: [
          {
            label: 'n-Bit ADC Resolution & Conversion Time',
            latex: '\\text{Step Size} = \\frac{V_{FS}}{2^n - 1}',
            unit: 'V',
            trap: 'Flash ADC = fastest (2ⁿ − 1 comparators); Dual-Slope ADC = most accurate / best noise rejection (slowest); SAR = n clock cycles.',
            shortcut: 'Mod-N counter needs ⌈log₂ N⌉ flip-flops.',
            tamil: 'Flash ADC மிக வேகமானது; Dual-Slope ADC மிகத் துல்லியமானது.'
          }
        ]
      }
    ]
  }
};
