// Rich Tamil + English Animated Lecture Curriculum for Code 400 Units 1, 4, and 6
export const EXTRA_UNITS_LECTURES = {
  1: {
    unitNumber: 1,
    romanNumeral: 'I',
    title: 'Electrical Circuits',
    subtitle: '25 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#0284c7',
    lessons: [
      {
        slug: 'ohms-kirchhoff-laws',
        lessonNumber: 1,
        title: "Ohm's Law & Kirchhoff's Laws (KCL / KVL)",
        durationMin: 4,
        category: 'DC Fundamentals',
        scenes: [
          {
            id: 'u1-l1-s1',
            title: 'Current Flow & KCL Node Conservation',
            animationType: 'circuit-kcl',
            durationSec: 45,
            formula: '\\sum I_{in} = \\sum I_{out}',
            englishSummary:
              "At any electrical node, charge cannot accumulate. The algebraic sum of currents entering a junction equals the sum leaving it—a direct consequence of conservation of electric charge.",
            tamilCaption:
              'வணக்கம்! எந்த ஒரு மின் இணைப்புப் புள்ளியிலும், அதாவது நோடிலும், உள்ளே வரும் மின்னோட்டங்களின் கூட்டுத்தொகை வெளியே செல்லும் மின்னோட்டங்களின் கூட்டுத்தொகைக்கு சமமாக இருக்கும். இதைத்தான் கிர்சாஃப் மின்னோட்ட விதி, அதாவது KCL என்கிறோம். இது மின்னூட்ட அழிவின்மை விதியின் நேரடி வடிவம்.',
            practicalExampleEn:
              'In a home distribution board (DB), if 18 A enters the main MCB and splits into 6 A (lighting) + 8 A (AC), the remaining socket branch MUST draw exactly 4 A.',
            practicalExampleTa:
              'உங்கள் வீட்டு டிஸ்ட்ரிபியூஷன் போர்டில் மெயின் MCB வழியாக 18 ஆம்பியர் வருகிறது. லைட்டுக்கு 6 ஆம்பியர், AC-க்கு 8 ஆம்பியர் போனால், மீதி சாக்கெட் லைனுக்கு கட்டாயம் 4 ஆம்பியர் தான் போகும்.',
            examTip: 'KCL = Conservation of Charge. KVL = Conservation of Energy. Asked almost every year in TNPSC / TNEB AE!'
          },
          {
            id: 'u1-l1-s2',
            title: 'KVL Voltage Loop & Sign Convention',
            animationType: 'circuit-kvl',
            durationSec: 45,
            formula: 'V_s - I R_1 - I R_2 = 0',
            englishSummary:
              "Around any closed loop, the sum of voltage rises equals the sum of voltage drops. Move around the loop clockwise: battery (− to +) is a rise; resistor (+ to −) is a drop.",
            tamilCaption:
              'ஒரு மூடிய மின்சுற்றில், அதாவது லூப்பில், மொத்த மின்னழுத்த உயர்வுகளும் மொத்த மின்னழுத்த இறக்கங்களும் சமமாக இருக்கும். பேட்டரியில் மைனஸிலிருந்து பிளஸுக்குப் போனால் உயர்வு, ரெசிஸ்டரில் மின்னோட்டத் திசையில் போனால் வோல்டேஜ் இறக்கம். இது ஆற்றல் அழிவின்மை விதி.',
            practicalExampleEn:
              'With a 12 V battery powering two series resistors of 2 Ω and 4 Ω, current is 2 A: voltage drops are 4 V and 8 V (4 V + 8 V = 12 V).',
            practicalExampleTa:
              '12 வோல்ட் பேட்டரியுடன் 2 ஓம் மற்றும் 4 ஓம் தொடர் இணைப்பில் இருந்தால், மின்னோட்டம் 2 ஆம்பியர். வோல்டேஜ் இறக்கங்கள் 4 வோல்ட் மற்றும் 8 வோல்ட் — இரண்டும் கூட்டினால் சரியாக 12 வோல்ட்!',
            examTip: 'In a series circuit, voltage divides directly proportional to resistance: V1 = V × R1 / (R1 + R2).'
          }
        ]
      },
      {
        slug: 'thevenin-max-power',
        lessonNumber: 2,
        title: "Thévenin's Theorem & Maximum Power Transfer",
        durationMin: 4,
        category: 'Network Theorems',
        scenes: [
          {
            id: 'u1-l2-s1',
            title: 'Thévenin Equivalent & Load Matching',
            animationType: 'circuit-thevenin',
            durationSec: 50,
            formula: 'P_{max} = \\frac{V_{th}^2}{4 R_{th}}, \\quad R_L = R_{th}',
            englishSummary:
              "Any complex linear two-terminal network shrinks to one voltage source Vth in series with one resistor Rth. Maximum power transfers to the load when RL = Rth—at exactly 50% efficiency.",
            tamilCaption:
              'எவ்வளவு பெரிய சிக்கலான நேரியல் மின்சுற்றாக இருந்தாலும், அதை ஒரே ஒரு தெவனின் வோல்டேஜ் சோர்ஸ் Vth மற்றும் தொடர் மின்தடை Rth ஆக சுருக்கிவிடலாம். லோட் ரெசிஸ்டன்ஸ் RL, Rth-க்கு சமமாக இருக்கும்போதுதான் அதிகபட்ச மின்சக்தி லோடுக்குப் போகும். அப்போது திறன் சரியாக 50 சதவீதம்!',
            practicalExampleEn:
              'Audio speakers are matched to amplifier output impedance (8 Ω to 8 Ω) so maximum sound power reaches the speaker without reflections.',
            practicalExampleTa:
              'ஆடியோ ஆம்ப்ளிஃபையரின் அவுட்புட் இம்பிடென்ஸ் 8 ஓம் என்றால், 8 ஓம் ஸ்பீக்கரை இணைக்கும்போதுதான் மிகத் தெளிவான அதிகபட்ச ஒலி சக்தி கிடைக்கும்.',
            examTip: 'Remember: At MPT in DC circuits, efficiency is ONLY 50% (not 100%). For AC circuits, ZL = Zth* (complex conjugate).'
          }
        ]
      },
      {
        slug: 'rlc-resonance-3phase',
        lessonNumber: 3,
        title: 'RLC Resonance & Three-Phase Circuits',
        durationMin: 4,
        category: 'AC & 3-Phase',
        scenes: [
          {
            id: 'u1-l3-s1',
            title: 'Series RLC Resonance (XL = XC)',
            animationType: 'circuit-rlc',
            durationSec: 50,
            formula: 'f_r = \\frac{1}{2\\pi\\sqrt{LC}}, \\quad Q = \\frac{1}{R}\\sqrt{\\frac{L}{C}}',
            englishSummary:
              "At resonance, inductive reactance XL cancels capacitive reactance XC. Impedance drops to its minimum (Z = R), power factor hits unity (1.0), and current peaks sharply.",
            tamilCaption:
              'சீரிஸ் RLC ரெசோனன்ஸ் நிலையில் XL மற்றும் XC சமமாகி ஒன்றை ஒன்று ரத்து செய்துவிடும். அதனால் மொத்த இம்பிடென்ஸ் குறைந்தபட்சமாக R ஆக மாறும். பவர் ஃபேக்டர் சரியாக 1 ஆக உயர்ந்து, மின்னோட்டம் அதிகபட்சமாகப் பாயும்!',
            practicalExampleEn:
              'FM radio tuners adjust a variable capacitor C to tune resonance frequency fr to your favorite station—say 98.3 MHz—filtering out all other frequencies.',
            practicalExampleTa:
              'FM ரேடியோவில் சேனல் மாற்றும்போது உள்ளே இருக்கும் கப்பாசிட்டர் C மாறி, நீங்கள் கேட்கும் 98.3 MHz அலைவரிசைக்கு ரெசோனன்ஸ் ஆகி அந்த ஸ்டேஷனை மட்டும் தெளிவாகப் பிடிக்கிறது.',
            examTip: 'At series resonance: voltage across L or C is Q times supply voltage (VL = VC = Q × V)!'
          },
          {
            id: 'u1-l3-s2',
            title: 'Balanced 3-Phase Star & Delta Relations',
            animationType: 'circuit-3phase',
            durationSec: 45,
            formula: 'P = \\sqrt{3}\\, V_L I_L \\cos\\phi',
            englishSummary:
              "In Star (Y): VL = √3 Vph and IL = Iph. In Delta (Δ): VL = Vph and IL = √3 Iph. Total power in both connections obeys P = √3 VL IL cosφ.",
            tamilCaption:
              'மூன்று-பேஸ் ஸ்டார் இணைப்பில் லைன் வோல்டேஜ் என்பது பேஸ் வோல்டேஜை விட ரூட் 3 மடங்கு அதிகம், கரண்ட் சமம். டெல்டா இணைப்பில் வோல்டேஜ் சமம், லைன் கரண்ட் ரூட் 3 மடங்கு அதிகம். இரண்டிலும் மொத்த பவர் ரூட் 3 VL IL cos φ!',
            practicalExampleEn:
              'TNEB distributes 415 V 3-phase lines to buildings using Star secondary—giving 415 V line-to-line for motors and 240 V (415/√3) phase-to-neutral for homes.',
            practicalExampleTa:
              'தமிழ்நாட்டில் மின் வாரியம் 415 வோல்ட் ஸ்டார் இணைப்பில் மின்சாரம் வழங்குகிறது. அதனால் மோட்டார்களுக்கு 415 வோல்ட்டும், வீட்டுக்கு 240 வோல்ட்டும் ஒரே டிரான்ஸ்பார்மரிலிருந்து கிடைக்கிறது.',
            examTip: 'Delta-connected load consumes 3 times more power than the same impedances connected in Star!'
          }
        ]
      }
    ]
  },
  4: {
    unitNumber: 4,
    romanNumeral: 'IV',
    title: 'Control Systems',
    subtitle: '15 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#7c3aed',
    lessons: [
      {
        slug: 'feedback-time-response',
        lessonNumber: 1,
        title: 'Closed-Loop Feedback & Second-Order Response',
        durationMin: 4,
        category: 'Feedback & Time Domain',
        scenes: [
          {
            id: 'u4-l1-s1',
            title: 'Negative Feedback Transfer Function',
            animationType: 'control-feedback',
            durationSec: 45,
            formula: 'T(s) = \\frac{G(s)}{1 + G(s)H(s)}',
            englishSummary:
              "Negative feedback compares output against reference, reducing sensitivity to disturbances, extending bandwidth, and improving accuracy—at the trade-off of slightly lower gain.",
            tamilCaption:
              'நெகட்டிவ் ஃபீட்பேக் சிஸ்டம் அவுட்புட்டை தொடர்ந்து இன்புட்டுடன் ஒப்பிட்டு பிழையை சரிசெய்கிறது. இதனால் வெளிப்புற இடையூறு குறையும், பேண்ட்விட்த் அதிகரிக்கும், துல்லியம் மேம்படும்!',
            practicalExampleEn:
              'Car cruise control measures actual wheel speed continuously via a sensor and adjusts throttle automatically when climbing a hill.',
            practicalExampleTa:
              'கார் குரூஸ் கண்ட்ரோலில், மேட்டில் ஏறும்போது வேகம் குறைந்தால் சென்சார் அதை உணர்ந்து ஆட்டோமேட்டிக்காக ஆக்ஸிலரேட்டரை அதிகரித்து ஒரே வேகத்தை பராமரிக்கிறது.',
            examTip: 'Open-loop has NO feedback; closed-loop sensitivity to forward gain drops by factor 1 / (1 + GH).'
          },
          {
            id: 'u4-l1-s2',
            title: 'Damping Ratio (ζ) & Step Response',
            animationType: 'control-damping',
            durationSec: 50,
            formula: '\\%M_p = e^{-\\frac{\\pi\\zeta}{\\sqrt{1-\\zeta^2}}} \\times 100',
            englishSummary:
              "Damping ratio ζ governs transient behavior: ζ = 0 oscillates forever (undamped), 0 < ζ < 1 overshoots then settles (underdamped), ζ = 1 settles fastest with zero overshoot (critically damped).",
            tamilCaption:
              'டேம்பிங் ரேஷியோ ζ தான் ஒரு சிஸ்டத்தின் அசைவுகளைத் தீர்மானிக்கிறது. ζ = 0 என்றால் நிற்காமல் ஆடும். 0-க்கும் 1-க்கும் இடையில் இருந்தால் மேலே தாண்டிச் சென்று அடங்கும். ζ = 1 என்றால் எந்த ஓவர்ஷூட்டும் இல்லாமல் வேகமாக நிலைபெறும்!',
            practicalExampleEn:
              'Elevator controllers are tuned close to critically damped (ζ ≈ 0.8–1.0) so the cabin stops smoothly right at floor level without bouncing.',
            practicalExampleTa:
              'லிஃப்ட் மோட்டார்கள் கிரிட்டிகலி டேம்ப் செய்யப்படுகின்றன. அதனால்தான் மாடி வந்ததும் மேலேயும் கீழேயும் குதிக்காமல் மென்மையாக சரியான மட்டத்தில் நிற்கிறது.',
            examTip: 'Peak time tp = π / ωd, where ωd = ωn√(1 − ζ²). Settling time (2% criterion) ≈ 4 / (ζωn).'
          }
        ]
      },
      {
        slug: 'routh-bode-stability',
        lessonNumber: 2,
        title: 'Routh-Hurwitz Stability & Bode Margins',
        durationMin: 4,
        category: 'Stability Analysis',
        scenes: [
          {
            id: 'u4-l2-s1',
            title: 's-Plane Pole Locations & Stability',
            animationType: 'control-splane',
            durationSec: 45,
            formula: 'GM = \\frac{1}{|G(j\\omega_{pc})H(j\\omega_{pc})|}, \\quad PM = 180^\\circ + \\angle G(j\\omega_{gc})H(j\\omega_{gc})',
            englishSummary:
              "A linear system is strictly stable iff ALL closed-loop poles lie in the open Left-Half s-Plane (LHP). Any pole in the RHP causes exponential blow-up. Positive Gain Margin (dB) and Phase Margin (>0°) guarantee stability.",
            tamilCaption:
              'எல்லா போல்களும் s-பிளேனின் இடது பகுதியில், அதாவது LHP-யில் இருந்தால் மட்டுமே சிஸ்டம் ஸ்டேபிளாக இருக்கும். ஒரே ஒரு போல் வலது பகுதியில் போனாலும் அவுட்புட் கட்டுக்கடங்காமல் அதிகரிக்கும். ஸ்டேபிள் சிஸ்டத்திற்கு Gain Margin மற்றும் Phase Margin இரண்டும் பாசிட்டிவாக இருக்க வேண்டும்!',
            practicalExampleEn:
              'Audio PA systems howl when microphone sits near the speaker because positive loop gain pushes poles across the jω axis—instability!',
            practicalExampleTa:
              'மைக்கை ஸ்பீக்கருக்கு அருகில் கொண்டு போனால் காதைப் பிளக்கும் விசில் சத்தம் வருகிறது அல்லவா? அதுதான் போல்கள் வலது பக்கம் சென்று அன்ஸ்டேபிள் ஆகும் நேரடி உதாரணம்.',
            examTip: 'Number of sign changes in the FIRST column of Routh array = exact number of poles in RHP!'
          }
        ]
      }
    ]
  },
  6: {
    unitNumber: 6,
    romanNumeral: 'VI',
    title: 'Power Systems',
    subtitle: '30 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#059669',
    lessons: [
      {
        slug: 'transmission-lines-abcd',
        lessonNumber: 1,
        title: 'Transmission Lines, Ferranti Effect & ABCD Parameters',
        durationMin: 4,
        category: 'Transmission',
        scenes: [
          {
            id: 'u6-l1-s1',
            title: 'Ferranti Effect on Long Unloaded Lines',
            animationType: 'power-ferranti',
            durationSec: 45,
            formula: 'V_R > V_S, \\quad \\Delta V \\propto \\omega^2 L C l^2',
            englishSummary:
              "Under no-load or very light load, shunt capacitive charging current flowing through line inductance causes receiving-end voltage VR to exceed sending-end voltage VS!",
            tamilCaption:
              'நீண்ட டிரான்ஸ்மிஷன் லைனில் லோடு இல்லாதபோது, லைன் கப்பாசிட்டன்ஸ் வழியாகப் பாயும் சார்ஜிங் கரண்ட் இண்டக்டன்ஸில் சேர்ந்து, கடைசி முனையான ரிசீவிங் எண்ட் வோல்டேஜ் VR, அனுப்பும் வோல்டேஜ் VS-ஐ விட அதிகமாக உயர்ந்துவிடும். இதைத்தான் ஃபெரான்டி எஃபெக்ட் என்கிறோம்!',
            practicalExampleEn:
              'During low-demand night hours, 400 kV TNEB grid lines switch in Shunt Reactors at substations to absorb excess VARs and keep voltage safe.',
            practicalExampleTa:
              'இரவு நேரங்களில் மின் தேவை குறையும்போது, 400 kV சப்ஸ்டேஷன்களில் ஷண்ட் ரியாக்டர்களை ஆன் செய்து அதிக வோல்டேஜை கட்டுப்படுத்துகிறார்கள்.',
            examTip: 'For any passive symmetric network: AD − BC = 1, and A = D. Shunt reactors suppress Ferranti effect!'
          }
        ]
      },
      {
        slug: 'pu-fault-analysis',
        lessonNumber: 2,
        title: 'Per-Unit System & Symmetrical Fault Analysis',
        durationMin: 4,
        category: 'Fault Analysis',
        scenes: [
          {
            id: 'u6-l2-s1',
            title: '3-Phase & Line-to-Ground Fault Currents',
            animationType: 'power-fault',
            durationSec: 50,
            formula: 'Z_{pu,new} = Z_{pu,old} \\left(\\frac{kV_{old}}{kV_{new}}\\right)^2 \\left(\\frac{MVA_{new}}{MVA_{old}}\\right)',
            englishSummary:
              "Per-unit normalization removes transformer turns-ratio headaches across voltage levels. LG (Single Line-to-Ground) faults occur most frequently (~70–85%), while balanced 3-phase faults are usually the most severe.",
            tamilCaption:
              'பெர்-யூனிட் முறையில் கணக்கிட்டால் டிரான்ஸ்பார்மரின் இரு பக்கமும் வெவ்வேறு வோல்டேஜ் இருந்தாலும் மிக எளிதாக ஃபால்ட் கரண்ட் கண்டுபிடிக்கலாம். மின்சார லைனில் 70 முதல் 85 சதவீதம் வரை சிங்கிள் லைன்-டு-கிரவுண்ட் ஃபால்ட் தான் அதிகம் நடக்கும்!',
            practicalExampleEn:
              'When a wet tree branch touches one overhead conductor during monsoon rain, a relay detects the surge in ground current and trips the breaker within 40–60 ms.',
            practicalExampleTa:
              'மழைக்காலத்தில் ஒரு மின்கம்பி மீது மரக்கிளை பட்டால், சிங்கிள் லைன்-டு-கிரவுண்ட் ஃபால்ட் ஏற்பட்டு ரிலே 40 மில்லி வினாடிகளில் சர்க்கியூட் பிரேக்கரை டிரிப் செய்து உயிரைக் காப்பாற்றுகிறது.',
            examTip: 'Most common fault: LG (~75%). Most severe fault: 3-phase symmetrical fault (highest fault MVA).'
          }
        ]
      },
      {
        slug: 'protection-relays',
        lessonNumber: 3,
        title: 'Distance, Differential & Buchholz Protection',
        durationMin: 4,
        category: 'Switchgear & Protection',
        scenes: [
          {
            id: 'u6-l3-s1',
            title: 'Differential Relay Protection Zone',
            animationType: 'power-relay',
            durationSec: 45,
            formula: 'I_{diff} = |I_1 - I_2| > I_{pickup}',
            englishSummary:
              "Differential protection compares current entering a protected asset (I1) with current leaving it (I2). Under normal operation or external fault, I1 = I2 (zero diff current). Inside an internal fault, I1 ≠ I2 and the relay trips instantly.",
            tamilCaption:
              'டிஃபரன்ஷியல் ரிலே என்பது டிரான்ஸ்பார்மருக்கு உள்ளே போகும் கரண்ட் I1 மற்றும் வெளியே வரும் கரண்ட் I2 ஆகியவற்றை ஒப்பிடுகிறது. சாதாரண நிலையில் இரண்டும் சமம். உள்ளே ஃபால்ட் வந்தால் வித்தியாசம் ஏற்பட்டு உடனே டிரிப் ஆகிவிடும்!',
            practicalExampleEn:
              'Large power transformers use BOTH electrical Differential Relay (instant short-circuit trip) and oil-gas Buchholz Relay (early warning for incipient winding faults).',
            practicalExampleTa:
              'பெரிய பவர் டிரான்ஸ்பார்மர்களில் டிஃபரன்ஷியல் ரிலே உடனடி பாதுகாப்புக்கும், புக்கால்ஸ் ரிலே உள்ளே ஏற்படும் வாயு குமிழ்களை முன்கூட்டியே கண்டறியவும் பயன்படுகின்றன.',
            examTip: 'Buchholz relay is ONLY used on oil-immersed transformers (placed between main tank & conservator). Mho relay protects LONG transmission lines.'
          }
        ]
      }
    ]
  },

  2: {
    unitNumber: 2,
    romanNumeral: 'II',
    title: 'Electric and Magnetic Fields',
    subtitle: '20 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#7c3aed',
    lessons: [
      {
        slug: 'gauss-law-capacitance',
        lessonNumber: 1,
        title: "Gauss's Law & Dielectric Capacitance",
        durationMin: 4,
        category: 'Electrostatics',
        scenes: [
          {
            id: 'u2-l1-s1',
            title: "Gauss's Law & Electric Flux Density",
            animationType: 'em-gauss',
            durationSec: 45,
            formula: '\\oint \\vec{D} \\cdot d\\vec{S} = Q_{enc} \\quad (\\nabla \\cdot \\vec{D} = \\rho_v)',
            englishSummary:
              "Total electric flux leaving any closed Gaussian surface equals the total free charge enclosed inside it. In differential form, divergence of electric flux density D equals volume charge density.",
            tamilCaption:
              'காஸ் விதியின் படி, எந்த ஒரு மூடிய பரப்பை விட்டு வெளியேறும் மொத்த மின்பாயம் (electric flux), அந்தப் பரப்பிற்குள் இருக்கும் மொத்த மின்னூட்டத்திற்கு (charge) சமமாக இருக்கும். மின்னூட்டம் அதிகமானால் பாயமும் நேர்விகிதத்தில் அதிகரிக்கும்.',
            practicalExampleEn:
              'Coaxial cables in TV/broadband use concentric cylindrical conductors—Gauss law gives the electric field E = V / (r ln(b/a)), highest right at the inner conductor surface.',
            practicalExampleTa:
              'கேபிள் டிவி மற்றும் பிராட்பேண்ட் கோஆக்சியல் கேபிளில் உள் கம்பி மேற்பரப்பில் தான் மின்புலம் அதிகம் இருக்கும்; இதை காஸ் விதி மூலம் எளிதாக கணக்கிடலாம்.',
            examTip: 'Curl of electrostatic field is ZERO (∇ × E = 0 → conservative). Divergence of magnetic flux density is ALWAYS ZERO (∇ · B = 0 → no magnetic monopoles).'
          }
        ]
      },
      {
        slug: 'faradays-law-magnetic-circuits',
        lessonNumber: 2,
        title: "Faraday's Law & Magnetic Circuits",
        durationMin: 4,
        category: 'Magnetostatics',
        scenes: [
          {
            id: 'u2-l2-s1',
            title: "Faraday's Law & Lenz's Opposition",
            animationType: 'em-faraday',
            durationSec: 45,
            formula: 'e = -N \\frac{d\\Phi}{dt} \\quad ; \\quad \\text{MMF} = N I = \\Phi \\cdot \\mathcal{R}',
            englishSummary:
              "Changing magnetic flux linking a coil induces an EMF proportional to the rate of change of flux. The negative sign (Lenz's law) guarantees the induced current opposes the change producing it.",
            tamilCaption:
              'ஃபாரடே விதியின் படி, ஒரு காயிலை சுற்றியுள்ள காந்தப் பாயம் மாறினால் அதில் மின்னியக்கு விசை (EMF) தூண்டப்படும். லென்ஸ் விதியின் படி, அந்த மைனஸ் குறி எதைச் சொல்கிறது என்றால்—தூண்டப்படும் மின்னோட்டம் தன்னை உருவாக்கிய மாற்றத்தை எதிர்க்கும்!',
            practicalExampleEn:
              'Induction cooktops rapidly reverse magnetic flux through the vessel base, inducing eddy currents that heat the steel pan directly while the glass top stays cool.',
            practicalExampleTa:
              'இண்டக்ஷன் ஸ்டவ்வில் காந்தப் பாயம் வேகமாக மாறுவதால் பாத்திரத்தில் எட்டி கரண்ட் உருவாகி வெப்பம் ஏற்படுகிறது.',
            examTip: 'Analogues: MMF ↔ EMF, Flux Φ ↔ Current I, Reluctance ℛ = l/(μA) ↔ Resistance R = ρl/A. Magnetic flux NEVER has a monopole!'
          }
        ]
      }
    ]
  },

  3: {
    unitNumber: 3,
    romanNumeral: 'III',
    title: 'Measurements and Instrumentation',
    subtitle: '20 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#0891b2',
    lessons: [
      {
        slug: 'pmmc-vs-mi-instruments',
        lessonNumber: 1,
        title: 'PMMC vs Moving Iron (MI) Instruments',
        durationMin: 4,
        category: 'Indicating Instruments',
        scenes: [
          {
            id: 'u3-l1-s1',
            title: 'Deflecting Torque & Scale Linearity',
            animationType: 'meas-pmmc',
            durationSec: 45,
            formula: 'T_{d,\\text{PMMC}} = NBIA \\propto I \\quad ; \\quad T_{d,\\text{MI}} = \\tfrac{1}{2} I^2 \\frac{dL}{d\\theta}',
            englishSummary:
              "PMMC meters measure ONLY DC average values with a uniform linear scale and eddy-current damping. Moving Iron (MI) meters measure both AC & DC RMS values with a cramped square-law scale and air-friction damping.",
            tamilCaption:
              'PMMC மீட்டர் DC அளவுகளை மட்டுமே அளவிடும்; இதன் ஸ்கேல் சமமாக (linear scale) இருக்கும். MI (Moving Iron) மீட்டர் AC மற்றும் DC இரண்டையும் RMS மதிப்பில் அளவிடும்; ஆனால் இதன் ஸ்கேல் I² விகிதத்தில் இருப்பதால் தொடக்கத்தில் நெருக்கமாக இருக்கும்.',
            practicalExampleEn:
              'Home stabilizer voltage meters use MI type so they accurately read 230 V AC RMS, whereas battery charger DC ammeters use PMMC type.',
            practicalExampleTa:
              'வீட்டு ஸ்டேபிலைசர் வோல்ட் மீட்டர் AC RMS மதிப்பை காட்ட MI வகையாகவும், பேட்டரி சார்ஜர் DC அம்மீட்டர் PMMC வகையாகவும் இருக்கும்.',
            examTip: 'PMMC: DC only, Linear scale, Eddy-current damping. MI: AC/DC RMS, Non-linear (cramped at start), Air-friction damping. Dynamometer wattmeter measures True Power!'
          }
        ]
      },
      {
        slug: 'wheatstone-ac-bridges',
        lessonNumber: 2,
        title: 'Wheatstone & AC Measurement Bridges',
        durationMin: 4,
        category: 'Bridges & Errors',
        scenes: [
          {
            id: 'u3-l2-s1',
            title: 'Null Balance Condition (Zero Detector Current)',
            animationType: 'meas-bridge',
            durationSec: 45,
            formula: 'P \\cdot S = Q \\cdot R \\implies R_x = R \\frac{Q}{P}',
            englishSummary:
              "At bridge balance, potential at nodes B and D are equal so galvanometer current Ig = 0. Opposite arm products must be equal: Z1·Z4 = Z2·Z3.",
            tamilCaption:
              'வீட்ஸ்டோன் பிரிட்ஜ் சமநிலை அடையும்போது, கால்வனோமீட்டர் வழியாக செல்லும் கரண்ட் பூஜ்ஜியமாக (0 A) இருக்கும். அப்போது எதிரெதிர் கைகளின் எதிர்ப்பு மதிப்புகளின் பெருக்கல் சமமாக இருக்கும்: P×S = Q×R.',
            practicalExampleEn:
              'Strain gauges on weighbridges and industrial load cells sit in one arm of a Wheatstone bridge so tiny resistance changes produce a crisp voltage signal.',
            practicalExampleTa:
              'லோடு செல் மற்றும் எடை அளவிடும் இயந்திரங்களில் மிகச் சிறிய ரெசிஸ்டன்ஸ் மாற்றத்தைக் கூட துல்லியமாக அளக்க வீட்ஸ்டோன் பிரிட்ஜ் பயன்படுகிறது.',
            examTip: 'Kelvin double bridge → Low resistance (<1Ω). Wheatstone → Medium. Megger → High insulation resistance. Maxwell → Medium Q coil; Hay → High Q coil; Schering → Capacitance & tan δ.'
          }
        ]
      }
    ]
  },

  7: {
    unitNumber: 7,
    romanNumeral: 'VII',
    title: 'Analog and Digital Electronics',
    subtitle: '15 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#db2777',
    lessons: [
      {
        slug: 'opamp-virtual-short',
        lessonNumber: 1,
        title: 'Op-Amp Virtual Ground & Gain',
        durationMin: 4,
        category: 'Analog Electronics',
        scenes: [
          {
            id: 'u7-l1-s1',
            title: 'Inverting Amplifier & Virtual Short',
            animationType: 'elec-opamp',
            durationSec: 45,
            formula: 'A_v = -\\frac{R_f}{R_1} \\quad ; \\quad A_{v,\\text{non-inv}} = 1 + \\frac{R_f}{R_1}',
            englishSummary:
              "With negative feedback, an ideal Op-Amp forces V+ ≈ V− (virtual short) while drawing zero input current. Inverting gain is −Rf/R1; non-inverting gain is 1 + Rf/R1.",
            tamilCaption:
              'நெகட்டிவ் ஃபீட்பேக் உள்ள ஐடியல் Op-Amp-இல், V+ மற்றும் V− டெர்மினல்களின் வோல்டேஜ் சமமாக (virtual short) இருக்கும்; உள்ளே கரண்ட் போகாது. இதனால் Inverting gain எளிதாக −Rf/R1 ஆக கிடைக்கிறது.',
            practicalExampleEn:
              'Audio mixers in recording studios sum multiple mic channels into a single inverting Op-Amp virtual-ground node without cross-talk between channels.',
            practicalExampleTa:
              'ஆடியோ மிக்ஸரில் பல மைக் சிக்னல்களை ஒன்றோடொன்று கலக்காமல் சேர்க்க virtual ground கொண்ட Inverting Op-Amp பயன்படுகிறது.',
            examTip: 'Ideal Op-Amp: Av = ∞, Zin = ∞, Zout = 0, CMRR = ∞, Slew Rate = ∞. Integrator has C in feedback; Differentiator has C in input!'
          }
        ]
      },
      {
        slug: 'digital-universal-gates',
        lessonNumber: 2,
        title: 'Universal Gates (NAND / NOR) & K-Map',
        durationMin: 4,
        category: 'Digital Electronics',
        scenes: [
          {
            id: 'u7-l2-s1',
            title: "De Morgan's Laws & NAND Universality",
            animationType: 'elec-gates',
            durationSec: 45,
            formula: '\\overline{A \\cdot B} = \\bar{A} + \\bar{B} \\quad ; \\quad \\overline{A + B} = \\bar{A} \\cdot \\bar{B}',
            englishSummary:
              "NAND and NOR are universal gates because any Boolean logic function (NOT, AND, OR, XOR) can be constructed purely from them. Break the bar and change the sign!",
            tamilCaption:
              'NAND மற்றும் NOR ஆகிய இரண்டும் யுனிவர்சல் கேட்கள். இவற்றை மட்டுமே வைத்து NOT, AND, OR, XOR என எந்த லாஜிக் சர்க்யூட்டையும் உருவாக்கலாம். டீ மார்கன் விதியின் சுருக்க வழி: கோட்டை உடை, குறியை மாற்று!',
            practicalExampleEn:
              'Flash memory SSDs store billions of bits using NAND logic arrays because they need fewer transistors per gate than AND/OR combinations.',
            practicalExampleTa:
              'பென்டிரைவ் மற்றும் SSD மெமரிகளில் டிரான்சிஸ்டர் எண்ணிக்கையை குறைக்க NAND லாஜிக் பயன்படுகிறது.',
            examTip: 'Minimum NAND gates needed: NOT=1, AND=2, OR=3, XOR=4, XNOR=5. Always asked directly in TNPSC AE!'
          }
        ]
      }
    ]
  },

  8: {
    unitNumber: 8,
    romanNumeral: 'VIII',
    title: 'Power Electronics and Drives',
    subtitle: '15 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#ea580c',
    lessons: [
      {
        slug: 'scr-thyristor-characteristics',
        lessonNumber: 1,
        title: 'SCR / Thyristor V-I Characteristics',
        durationMin: 4,
        category: 'Power Devices',
        scenes: [
          {
            id: 'u8-l1-s1',
            title: 'Latching Current vs Holding Current',
            animationType: 'pe-scr',
            durationSec: 45,
            formula: 'I_L > I_H \\quad (\\text{typically } I_L \\approx 2\\text{ to }3\\, I_H)',
            englishSummary:
              "An SCR is a 4-layer (PNPN), 3-junction device. Gate pulse turns it ON once anode current exceeds Latching Current (IL). To turn it OFF (commutation), anode current must drop below Holding Current (IH).",
            tamilCaption:
              'SCR என்பது 4-அடுக்கு, 3-ஜங்ஷன் கொண்ட பவர் ஸ்விட்ச். ஆன் ஆகும்போது கரண்ட் Latching current (IL) மதிப்பை தாண்ட வேண்டும். ஆஃப் செய்ய கரண்ட் Holding current (IH) மதிப்புக்கு கீழே குறைய வேண்டும். எப்போதும் IL > IH!',
            practicalExampleEn:
              'Ceiling fan speed regulators and industrial AC lamp dimmers use a TRIAC (two anti-parallel SCRs) to chop each AC half-cycle cleanly.',
            practicalExampleTa:
              'வீட்டு ஃபேன் ரெகுலேட்டர் மற்றும் லைட் டிம்மர்களில் AC அலையின் கோணத்தை கட்டுப்படுத்த TRIAC பயன்படுகிறது.',
            examTip: 'Latching (IL) is associated with TURN-ON. Holding (IH) is associated with TURN-OFF. SCR is current-controlled; MOSFET & IGBT are voltage-controlled!'
          }
        ]
      },
      {
        slug: 'dc-dc-choppers',
        lessonNumber: 2,
        title: 'DC-DC Buck & Boost Choppers',
        durationMin: 4,
        category: 'Converters',
        scenes: [
          {
            id: 'u8-l2-s1',
            title: 'Duty Cycle Output Voltage Control',
            animationType: 'pe-chopper',
            durationSec: 45,
            formula: 'V_{o,\\text{Buck}} = D V_s \\quad ; \\quad V_{o,\\text{Boost}} = \\frac{V_s}{1 - D}',
            englishSummary:
              "Duty cycle D = Ton / T controls average output voltage. Buck steps voltage DOWN (Vo ≤ Vs); Boost steps voltage UP (Vo ≥ Vs) using inductor energy storage.",
            tamilCaption:
              'DC-DC சாப்பரில் ட்யூட்டி சைக்கிள் D = Ton/T மூலம் அவுட்புட் வோல்டேஜ் கட்டுப்படுத்தப்படுகிறது. Buck கன்வெர்ட்டர் வோல்டேஜை குறைக்கும் (D·Vs). Boost கன்வெர்ட்டர் இன்டக்டர் ஆற்றலை பயன்படுத்தி வோல்டேஜை உயர்த்தும் (Vs/(1−D)).',
            practicalExampleEn:
              'Electric scooters & metro trains use regenerative buck-boost choppers to convert battery voltage for motors and feed braking energy back to the battery.',
            practicalExampleTa:
              'எலக்ட்ரிக் ஸ்கூட்டர் மற்றும் மெட்ரோ ரயில்களில் பிரேக் பிடிக்கும்போது வரும் ஆற்றலை மீண்டும் பேட்டரிக்கு அனுப்ப சாப்பர் சர்க்யூட்கள் பயன்படுகின்றன.',
            examTip: 'Buck-Boost output: Vo = −D·Vs / (1−D) (inverted polarity). At D = 0.5, |Vo| = Vs!'
          }
        ]
      }
    ]
  },

  9: {
    unitNumber: 9,
    romanNumeral: 'IX',
    title: 'Digital Processors and Communication',
    subtitle: '10 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#0d9488',
    lessons: [
      {
        slug: '8085-microprocessor-basics',
        lessonNumber: 1,
        title: '8085 Architecture & Interrupt Priorities',
        durationMin: 4,
        category: 'Microprocessors',
        scenes: [
          {
            id: 'u9-l1-s1',
            title: '8085 Buses, Memory & Vector Interrupts',
            animationType: 'dp-8085',
            durationSec: 45,
            formula: '\\text{Memory} = 2^{16} = 64\\text{ KB} \\quad ; \\quad \\text{Data Bus} = 8\\text{-bit}',
            englishSummary:
              "Intel 8085 is an 8-bit processor with a 16-bit address bus (64 KB addressable memory). Interrupt priority from highest to lowest: TRAP (non-maskable) > RST 7.5 > RST 6.5 > RST 5.5 > INTR.",
            tamilCaption:
              '8085 என்பது 8-பிட் மைக்ரோப்ராசஸர்; இதில் 16-பிட் அட்ரஸ் பஸ் உள்ளதால் 64 KB மெமரியை அணுக முடியும். Interrupt முன்னுரிமை வரிசை: TRAP (மிக உயர்ந்தது, தடுக்க முடியாது) > RST 7.5 > RST 6.5 > RST 5.5 > INTR.',
            practicalExampleEn:
              'Power-fail emergency shutoff lines wire to TRAP because no software instruction can mask or ignore it.',
            practicalExampleTa:
              'பவர் ஃபெய்ல் போன்ற அவசர சிக்னல்களை எப்போதும் தடுக்க முடியாத TRAP பின்னுடன் இணைப்பார்கள்.',
            examTip: 'TRAP vector = 0024H (8 × 4.5). RST 7.5 = 003CH, RST 6.5 = 0034H, RST 5.5 = 002CH. 8085 has 5 flags: S, Z, AC, P, CY.'
          }
        ]
      },
      {
        slug: 'nyquist-sampling-theorem',
        lessonNumber: 2,
        title: 'Nyquist Sampling & Aliasing',
        durationMin: 4,
        category: 'DSP & Communication',
        scenes: [
          {
            id: 'u9-l2-s1',
            title: 'Minimum Sampling Rate to Avoid Aliasing',
            animationType: 'dp-sampling',
            durationSec: 45,
            formula: 'f_s \\ge 2 f_m \\quad (\\text{Nyquist Rate} = 2 f_m)',
            englishSummary:
              "To reconstruct a band-limited signal without distortion (aliasing), sampling frequency fs must be at least twice the highest signal frequency fm.",
            tamilCaption:
              'ஒரு அனலாக் சிக்னலை எந்த இழப்பும் (aliasing) இல்லாமல் டிஜிட்டலாக மாற்றி மீண்டும் பெற, சாம்பிளிங் அதிர்வெண் (fs) அதிகபட்ச சிக்னல் அதிர்வெண்ணின் (fm) இருமடங்காவது (fs ≥ 2fm) இருக்க வேண்டும்.',
            practicalExampleEn:
              'Human voice in telephony (up to 3.4 kHz, band-limited to 4 kHz) is sampled at 8,000 Hz (8 kHz) worldwide—exact Nyquist rate for 4 kHz.',
            practicalExampleTa:
              'டெலிபோன் குரல் சிக்னல் 4 kHz வரை உள்ளதால், உலகம் முழுவதும் அதை சரியாக 8 kHz வேகத்தில் சாம்பிள் செய்கிறார்கள்.',
            examTip: 'If fs < 2fm → Aliasing (spectral overlap). CD audio (20 kHz max) uses 44.1 kHz sampling!'
          }
        ]
      }
    ]
  },

  10: {
    unitNumber: 10,
    romanNumeral: 'X',
    title: 'Renewable Energy Sources and Storage Devices',
    subtitle: '25 Questions Weightage · Clear Tamil Audio + Animated Diagrams',
    accent: '#16a34a',
    lessons: [
      {
        slug: 'solar-pv-mppt',
        lessonNumber: 1,
        title: 'Solar PV I-V Curve & MPPT',
        durationMin: 4,
        category: 'Solar Energy',
        scenes: [
          {
            id: 'u10-l1-s1',
            title: 'Maximum Power Point & Fill Factor',
            animationType: 're-solar',
            durationSec: 45,
            formula: 'FF = \\frac{V_{mp} \\cdot I_{mp}}{V_{oc} \\cdot I_{sc}} \\quad ; \\quad \\eta = \\frac{P_{max}}{G \\cdot A}',
            englishSummary:
              "A solar PV cell outputs zero power at both short-circuit (V=0) and open-circuit (I=0). Maximum power occurs at the knee point (Vmp, Imp) tracked continuously by MPPT algorithms.",
            tamilCaption:
              'சோலார் PV செல்லில் ஷார்ட் சர்க்யூட் (V=0) மற்றும் ஓபன் சர்க்யூட் (I=0) ஆகிய இரு நிலைகளிலும் பவர் பூஜ்ஜியம். வளைவின் முனைப் புள்ளியில் (knee point) தான் அதிகபட்ச பவர் கிடைக்கும்; இதை MPPT எப்போதும் தேடிப் பிடிக்கிறது.',
            practicalExampleEn:
              'As clouds pass over a rooftop solar panel in Chennai, the MPPT inverter dynamically adjusts duty cycle every second to extract maximum watts from changing irradiance.',
            practicalExampleTa:
              'மேகங்கள் கடந்து செல்லும்போது சூரிய ஒளி மாறினாலும், MPPT இன்வெர்ட்டர் நொடிக்கு நொடி அதிகபட்ச மின்சாரத்தை வெளியே எடுக்கும்.',
            examTip: 'Higher temperature DECREASES Voc and PV efficiency slightly. Higher irradiance increases Isc linearly!'
          }
        ]
      },
      {
        slug: 'wind-power-betz-limit',
        lessonNumber: 2,
        title: 'Wind Turbine Power & Betz Limit',
        durationMin: 4,
        category: 'Wind Energy',
        scenes: [
          {
            id: 'u10-l2-s1',
            title: 'Cubic Wind Speed Law & 59.3% Limit',
            animationType: 're-wind',
            durationSec: 45,
            formula: 'P = \\tfrac{1}{2} \\rho A v^3 C_p \\quad ; \\quad C_{p,\\max} = \\frac{16}{27} \\approx 59.3\\%',
            englishSummary:
              "Available wind power scales with the CUBE of wind speed (v³) and blade swept area (A = πR²). By Betz's law, no wind turbine can capture more than 16/27 (59.3%) of the wind's kinetic energy.",
            tamilCaption:
              'காற்றாலை மின்சாரம் காற்றின் வேகத்தின் கனத்திற்கு (v³) நேர்விகிதத்தில் இருக்கும்—வேகம் இருமடங்கானால் மின்சாரம் 8 மடங்கு ஆகும்! பெட்ஸ் விதியின் படி, எந்த காற்றாலையும் 59.3% (16/27) ஆற்றலுக்கு மேல் எடுக்க முடியாது.',
            practicalExampleEn:
              'In Tamil Nadu (Aralvaimozhi / Kayathar passes), doubling blade length multiplies swept area by 4×, dramatically increasing annual energy yield.',
            practicalExampleTa:
              'தமிழ்நாட்டின் ஆரல்வாய்மொழி மற்றும் கயத்தாறு காற்றாலைகளில், பிளேடு நீளத்தை இருமடங்காக மாற்றினால் பரப்பளவு 4 மடங்கு ஆகி மின்சார உற்பத்தி உயரும்.',
            examTip: 'Betz Limit = 16/27 = 59.26%. P ∝ v³ (doubling speed → 8× power). DFIG is widely used in modern variable-speed wind turbines!'
          }
        ]
      }
    ]
  }
};

export function getAllExtraVideoSearchItems() {
  const out = [];
  for (const unit of Object.values(EXTRA_UNITS_LECTURES)) {
    for (const lesson of unit.lessons) {
      out.push({
        unitNumber: unit.unitNumber,
        unitTitle: unit.title,
        slug: lesson.slug,
        title: lesson.title,
        category: lesson.category,
        url: `/unit/${unit.unitNumber}/animated-videos/${lesson.slug}`
      });
    }
  }
  return out;
}
