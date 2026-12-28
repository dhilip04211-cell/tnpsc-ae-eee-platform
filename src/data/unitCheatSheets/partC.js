export const CHEAT_SHEETS_PART_C = {
  8: {
    unitNumber: 8,
    romanNumeral: 'VIII',
    title: 'Power Electronics and Drives',
    yctPageCount: 14,
    isThinUnit: false,
    overviewEn:
      'Focus on semiconductor switch ratings, rectifier output voltage formulas, chopper duty-cycle equations, inverter THD reduction (PWM), and 4-quadrant DC/AC drives.',
    overviewTa:
      'SCR/IGBT/MOSFET திறன்கள், rectifier சூத்திரங்கள், chopper duty cycle, inverter PWM மற்றும் 4-quadrant drives முக்கியம்.',
    sections: [
      {
        id: 'u8-devices',
        title: 'Power Semiconductor Switching Devices',
        subtitle: 'Speed, voltage/current rating & gate drive comparison',
        tables: [
          {
            caption: 'Device Selection Matrix',
            headers: ['Device', 'Control Type', 'Max Speed', 'Rating', 'Key Exam Fact'],
            rows: [
              ['SCR (Thyristor)', 'Current (pulse ON only)', 'Low (~kHz)', 'Highest (kV, kA)', 'Latching device; needs commutation to turn OFF'],
              ['GTO / IGCT', 'Current (ON & OFF)', 'Low–Mod', 'Very High', 'Turn-off needs negative gate pulse'],
              ['Power MOSFET', 'Voltage (unipolar)', 'Highest (>100 kHz)', 'Low–Mod V', 'No secondary breakdown; +ve temp coeff of Rds(on)'],
              ['IGBT', 'Voltage (hybrid)', 'Medium (2–50 kHz)', 'High (up to 6.5 kV)', 'Combines MOSFET input + BJT conduction loss'],
              ['TRIAC', 'Current (bidirectional)', 'Line freq (50/60 Hz)', 'Low–Mod', 'AC phase control (fan regulators, dimmers)']
            ]
          }
        ],
        traps: [
          {
            en: 'SCR protection: Snubber circuit (series RC across SCR) protects against high dv/dt; series inductor protects against high di/dt.',
            ta: 'dv/dt பாதுகாப்பு = Snubber (RC); di/dt பாதுகாப்பு = தொடர் Inductor.'
          },
          {
            en: 'Latching current (IL) > Holding current (IH) — typically IL ≈ 2 to 3 × IH. IL relates to turn-ON; IH relates to turn-OFF.',
            ta: 'Latching current (IL) > Holding current (IH); IL = turn-ON, IH = turn-OFF.'
          }
        ]
      },
      {
        id: 'u8-converters',
        title: 'Controlled Rectifiers, Choppers & Inverters',
        subtitle: 'Every output voltage formula in one view',
        tables: [
          {
            caption: 'Phase-Controlled Rectifier Output (Continuous RL Load)',
            headers: ['Topology', 'Average Output Vdc', 'Max α (Inverter?)'],
            rows: [
              ['1φ Half-Wave (R load)', '(Vm / 2π)(1 + cos α)', '180° (No)'],
              ['1φ Semi-Converter', '(Vm / π)(1 + cos α)', '180° (No — 1-quadrant)'],
              ['1φ Full-Converter', '(2Vm / π) cos α', '180° (Yes — α > 90° gives Vdc < 0)'],
              ['3φ Half-Wave (M3)', '(3√3 Vm / 2π) cos α', '180° (Yes)'],
              ['3φ Full-Bridge (B6)', '(3√3 Vm / π) cos α = (3Vml/π)cos α', '180° (Yes — 6-pulse)']
            ]
          },
          {
            caption: 'DC–DC Choppers (Duty Cycle D = Ton / T)',
            headers: ['Chopper Type', 'Output Voltage Vo', 'Effect'],
            rows: [
              ['Buck (Step-down)', 'D · Vs', 'Vo < Vs'],
              ['Boost (Step-up)', 'Vs / (1 − D)', 'Vo > Vs'],
              ['Buck-Boost', '−D · Vs / (1 − D)', 'Inverts polarity; step up or down']
            ]
          }
        ],
        formulas: [
          {
            label: '1φ Full-Bridge Inverter Fundamental RMS',
            latex: 'V_{o1,\\text{rms}} = \\frac{2\\sqrt{2}\\,V_s}{\\pi} \\approx 0.9\\,V_s',
            unit: 'V',
            trap: 'In 180° conduction mode 3φ inverter, 3 devices conduct at a time (line wave is 6-step); in 120° mode, 2 conduct at a time.',
            shortcut: 'To eliminate the n-th harmonic in single-pulse PWM, set pulse width 2d = 2π/n (or phase shift π/n).',
            tamil: '3φ inverter 180° mode-இல் ஒரே நேரத்தில் 3 switches கடத்தும்; 120° mode-இல் 2.'
          }
        ]
      }
    ]
  },

  9: {
    unitNumber: 9,
    romanNumeral: 'IX',
    title: 'Digital Processors and Communication',
    yctPageCount: 20,
    isThinUnit: false,
    overviewEn:
      'Memorize 8085/8086 architecture, interrupt vector priorities, addressing modes, and analog/digital modulation bandwidth & SNR comparisons.',
    overviewTa:
      '8085/8086 கட்டமைப்பு, interrupt முன்னுரிமைகள், addressing modes மற்றும் modulation bandwidth/SNR ஒப்பீடுகள் மிக முக்கியம்.',
    sections: [
      {
        id: 'u9-processors',
        title: '8085 / 8086 Microprocessors & 8051',
        subtitle: 'Bus widths, interrupts & addressing modes',
        tables: [
          {
            caption: '8085 vs 8086 vs 8051 Quick Compare',
            headers: ['Feature', '8085', '8086', '8051 MCU'],
            rows: [
              ['Data Bus', '8-bit', '16-bit', '8-bit'],
              ['Address Bus / Memory', '16-bit (64 KB)', '20-bit (1 MB segmented)', '16-bit ext (128 B int RAM, 4 KB ROM)'],
              ['Pipeline / Queue', 'None', '6-byte prefetch queue (BIU)', 'Harvard architecture'],
              ['Special Pins', 'ALE, SOD/SID, TRAP', 'MN/MX, BHE, TEST', '4 I/O ports (P0–P3)']
            ]
          },
          {
            caption: '8085 Hardware Interrupt Priority (High → Low)',
            headers: ['Interrupt', 'Trigger', 'Maskable?', 'Vector Address'],
            rows: [
              ['TRAP (RST 4.5)', 'Edge & Level', 'NO (highest!)', '0024H'],
              ['RST 7.5', 'Positive edge', 'Yes', '003CH'],
              ['RST 6.5', 'Level', 'Yes', '0034H'],
              ['RST 5.5', 'Level', 'Yes', '002CH'],
              ['INTR', 'Level', 'Yes (lowest)', 'Non-vectored']
            ]
          }
        ],
        traps: [
          {
            en: 'Vector address shortcut for RST n in 8085: Multiply n × 8 and convert to hex (e.g., RST 7.5 → 7.5 × 8 = 60 = 003CH).',
            ta: 'RST முகவரி குறுக்குவழி: n × 8-ஐ hex ஆக மாற்றவும் (RST 7.5 → 60 = 003CH).'
          }
        ]
      },
      {
        id: 'u9-comm',
        title: 'Analog & Digital Communication Matrix',
        subtitle: 'Bandwidth, modulation efficiency & Nyquist sampling',
        tables: [
          {
            caption: 'Modulation Scheme Comparison',
            headers: ['Scheme', 'Bandwidth (BW)', 'Noise Immunity', 'Power / Efficiency Note'],
            rows: [
              ['AM (DSB-FC)', '2 fm', 'Low', 'Max 33.3% (μ = 1); wastes carrier power'],
              ['DSB-SC', '2 fm', 'Moderate', '100% power in sidebands'],
              ['SSB-SC', 'fm (minimum!)', 'Moderate', 'Best spectral efficiency'],
              ['FM (Wideband)', '2(Δf + fm) — Carson rule', 'Very High', 'Constant envelope; trades BW for SNR'],
              ['PCM (n-bit)', 'n · fs / 2 (min)', 'Highest (digital)', 'SNR ≈ (1.76 + 6.02n) dB']
            ]
          }
        ],
        formulas: [
          {
            label: 'Nyquist Sampling & Shannon Capacity',
            latex: 'f_s \\ge 2 f_m, \\qquad C = B\\,\\log_2\\!\\left(1 + \\frac{S}{N}\\right)',
            unit: 'Hz / bps',
            trap: 'If sampled below 2fm, ALIASING occurs (anti-aliasing LPF before sampler prevents it).',
            shortcut: 'In PCM, each extra bit adds +6 dB to SNR!',
            tamil: 'fs < 2fm ஆனால் aliasing ஏற்படும். PCM-இல் ஒவ்வொரு கூடுதல் bit-க்கும் +6 dB SNR கூடும்.'
          }
        ]
      }
    ]
  },

  10: {
    unitNumber: 10,
    romanNumeral: 'X',
    title: 'Renewable Energy Sources and Storage Devices',
    yctPageCount: 6,
    isThinUnit: true,
    overviewEn:
      'DEEP EXPANSION: YCT Notes has only 6 pages for Unit X. This cheat sheet adds Solar PV I–V / MPPT & fill factor, Wind cube law & Betz limit, full Battery chemistry comparison, Fuel Cells, and Smart Microgrids.',
    overviewTa:
      'விரிவான குறிப்புகள்: YCT Notes-இல் Unit X வெறும் 6 பக்கங்கள் மட்டுமே. Solar PV, MPPT, Wind Betz limit, Battery ஒப்பீடு, Fuel cell மற்றும் Smart Grid அனைத்தும் சேர்க்கப்பட்டுள்ளன.',
    sections: [
      {
        id: 'u10-solar',
        title: 'Solar PV Systems, Fill Factor & MPPT',
        subtitle: 'Effect of irradiance & temperature on I–V / P–V curves',
        formulas: [
          {
            label: 'Fill Factor & Cell Efficiency',
            latex: 'FF = \\frac{V_{mp}\\,I_{mp}}{V_{oc}\\,I_{sc}}, \\qquad \\eta = \\frac{V_{oc}\\,I_{sc}\\,FF}{P_{\\text{in}}}',
            unit: 'ratio / %',
            trap: 'When temperature INCREASES, Voc drops sharply while Isc rises only slightly → net output power Pmax DECREASES!',
            shortcut: 'Irradiance G controls Isc (strongly proportional); Temp T controls Voc (inversely).',
            tamil: 'வெப்பநிலை உயர்ந்தால் Voc குறைந்து மொத்த Solar திறன் Pmax குறையும்.'
          }
        ],
        tables: [
          {
            caption: 'Solar PV Technology & MPPT Cheat-Table',
            headers: ['Technology / Method', 'Efficiency / Behavior', 'Key Exam Point'],
            rows: [
              ['Monocrystalline Si', '~18–22% (highest Si)', 'Single crystal; best efficiency, higher cost'],
              ['Polycrystalline Si', '~15–17%', 'Blueish grains; lower cost'],
              ['Thin-film (CdTe, a-Si)', '~10–13%', 'Flexible, better shade/heat tolerance'],
              ['MPPT (P&O / IncCond)', 'Tracks dP/dV = 0', 'Boost/Buck DC-DC adjusts load impedance'],
              ['Bypass Diode', 'Parallel across sub-string', 'Prevents hot-spot during partial shading'],
              ['Blocking Diode', 'Series with array', 'Stops reverse battery discharge at night']
            ]
          }
        ]
      },
      {
        id: 'u10-wind-other',
        title: 'Wind Energy, Betz Limit, Fuel Cells & Biomass',
        subtitle: 'Cube law numericals + renewable source matrix',
        formulas: [
          {
            label: 'Wind Power Equation (Cube Law)',
            latex: 'P = \\frac{1}{2}\\,\\rho\\,A\\,v^3\\,C_p',
            unit: 'W',
            trap: 'If wind speed doubles (2v), available power rises 8× (2³)!',
            shortcut: 'Betz Limit: maximum theoretical Cp = 16/27 ≈ 59.3%.',
            tamil: 'காற்று வேகம் 2 மடங்கானால் திறன் 8 மடங்கு (2³) உயரும். Betz வரம்பு = 59.3%.'
          }
        ],
        tables: [
          {
            caption: 'Non-Conventional Energy Sources Overview',
            headers: ['Source', 'Key Principle / Component', 'Exam Fact'],
            rows: [
              ['Wind (DFIG / PMSG)', 'Cut-in (~3 m/s) → Rated (~12 m/s) → Cut-out (~25 m/s)', 'Pitch control limits power above rated speed'],
              ['Fuel Cell (PEMFC / SOFC)', 'Electrochemical H₂ + ½O₂ → H₂O + DC', 'Carnot-independent! Quiet, zero local CO₂'],
              ['Geothermal', 'Binary / Dry / Flash steam', 'True 24×7 renewable base load'],
              ['Tidal / Ocean (OTEC)', 'Moon gravity / ΔT ≥ 20°C (warm surface vs deep)', 'High predictability; low efficiency for OTEC']
            ]
          }
        ]
      },
      {
        id: 'u10-storage',
        title: 'Energy Storage & Battery Chemistries',
        subtitle: 'Li-ion vs Lead-Acid vs NiMH vs Flow vs Supercapacitor',
        tables: [
          {
            caption: 'Battery & Storage Comparison Matrix',
            headers: ['Storage Type', 'Nominal Cell V', 'Energy Density', 'Cycle Life / Round-Trip η', 'Key Advantage / Trap'],
            rows: [
              ['Lead-Acid', '2.0 V', 'Low (~35–40 Wh/kg)', '300–800 / ~75–80%', 'Cheap, heavy; sulfation if deeply discharged'],
              ['NiMH', '1.2 V', 'Moderate (~60–100)', '500–1000 / ~70%', 'Low memory effect vs NiCd; higher self-discharge'],
              ['Li-ion (NMC / LFP)', '3.6–3.7 V (3.2 LFP)', 'High (150–260 Wh/kg)', '1000–4000+ / ~90–95%', 'Needs BMS for thermal runaway & overcharge'],
              ['Vanadium Flow (VRFB)', '1.2–1.4 V', 'Low (stationary)', '>10,000 / ~70–80%', 'Decoupled power (stack) & energy (tank size)!'],
              ['Supercapacitor (EDLC)', '2.5–2.7 V', 'Very low Wh, VERY high W', '>500,000 / ~95%', 'Instant pulse power, regenerative braking'],
              ['Pumped Hydro (PHS)', 'Grid-scale', 'Large MWh–GWh', '50+ yrs / ~75–80%', 'Largest global grid storage share']
            ]
          }
        ],
        traps: [
          {
            en: 'A battery bank capacity is rated in Ampere-hours (Ah) at a given C-rate; discharging at higher C-rate lowers effective usable capacity (Peukert effect).',
            ta: 'அதிக C-rate இல் discharge செய்தால் கிடைக்கும் மொத்த Ah திறன் குறையும் (Peukert effect).'
          },
          {
            en: 'In a hybrid DC/AC microgrid: PV + Battery connect via DC bus (DC–DC converters) and sync to the grid using a bidirectional grid-tie inverter with anti-islanding protection.',
            ta: 'Grid-tie inverter கட்டாயம் anti-islanding பாதுகாப்பு கொண்டிருக்க வேண்டும்.'
          }
        ]
      }
    ]
  }
};
