// Unit V — Electrical Machines: Animated Video Lessons (Part 1: DC Machines & Transformers, Lessons 1–6)
// Every concept, formula, test, characteristic, solved example & PYQ trap explained in Thanglish + Tamil + English.

export const UNIT5_VIDEOS_PART1 = [
  {
    slug: 'u5-dc-machines-construction-excitation-emf',
    lessonNumber: 1,
    title: 'DC Machines: Construction, Windings, EMF, Armature Reaction & Commutation',
    tamilTitle: 'DC இயந்திரங்கள்: கட்டமைப்பு, வைண்டிங், EMF, ஆர்மேச்சர் எதிர்வினை & கம்யூட்டேஷன்',
    category: 'DC Machines',
    durationMin: 8,
    pyqRefs: ['AE 2024–2026 Core'],
    keyFormula: 'E = \\frac{\\Phi Z N P}{60 A}, \\quad T_a = \\frac{\\Phi Z I_a P}{2\\pi A}',
    scenes: [
      {
        id: 'u5-l1-s1',
        title: 'DC Machine Construction & Core Parts',
        animationType: 'dc_construction',
        animationProps: { mode: 'overview', winding: 'lap' },
        formulaLatex: 'f_{\\text{armature}} = \\frac{P N}{120} \\text{ Hz}',
        keyPoints: [
          'Stator (Field System): Cast iron/steel Yoke provides magnetic return path + mechanical protection; laminated pole shoes spread flux uniformly.',
          'Rotor (Armature): Thin silicon-steel laminations (0.35–0.5 mm) minimize eddy current & hysteresis losses.',
          'Commutator (hard-drawn copper segments separated by mica): mechanical rectifier — converts internal AC in armature into external DC (generator) and vice versa (motor).',
          'Carbon Brushes: stationary contacts on commutator surface; smooth collection with low contact wear.'
        ],
        thanglishAudio:
          'Vanakkam! Indha Unit 5 Electric Machines first video la DC Machine construction full-ah pakkalam. Outer frame adhu dhaan Yoke — idhu magnetic flux return path kudukkum, mechanical support-um kudukkum. Ulle N and S poles irukkum, adhu main magnetic field produce pannum. Rotating part dhaan Armature. Silicon steel laminations use panradhu Eddy Current and Hysteresis losses ah kuraikkardhukku! Mukkiyamaana point: DC machine armature-kulla eppovum AC dhaan induce aagum! Adha external circuit ku DC-ah maathuradhu copper Commutator and Carbon Brushes dhaan. Commutator oru mechanical rectifier maari work aagum.',
        tamilCaption:
          'வெளிப்புற Yoke காந்தப் பாதையையும் இயந்திரப் பாதுகாப்பையும் தருகிறது. சுழலும் Armature சிலிக்கான் ஸ்டீல் லேமினேஷனால் ஆனது (eddy current இழப்பை குறைக்க). ஆர்மேச்சருக்குள் எப்போதும் AC தான் உருவாகும்; Commutator அதை வெளிப்புறத்திற்கு DC ஆக மாற்றும் இயந்திர ரெக்டிஃபையர் ஆகும்.',
        englishCaption:
          'The yoke provides mechanical support and the magnetic return path. The laminated silicon-steel armature minimizes eddy-current loss. Internal armature current is always alternating (AC); the copper commutator acts as a mechanical rectifier to yield external DC.',
        examTip: 'Remember: Armature current inside any DC machine is ALWAYS alternating (f = PN/120 Hz). Only the commutator converts it to DC externally.',
        durationSec: 28
      },
      {
        id: 'u5-l1-s2',
        title: 'Lap Winding vs Wave Winding',
        animationType: 'dc_construction',
        animationProps: { mode: 'winding', winding: 'lap' },
        formulaLatex: '\\text{Lap: } A = P \\quad | \\quad \\text{Wave: } A = 2',
        keyPoints: [
          'Lap Winding (Parallel winding): Number of parallel paths A = P. Used for LOW voltage, HIGH current machines (e.g., welding generators, electroplating).',
          'Wave Winding (Series winding): Always A = 2 regardless of poles. Used for HIGH voltage, LOW current machines (e.g., traction, small motors).',
          'Equalizer Rings: Used ONLY in Lap winding to balance uneven circulating currents caused by slight air-gap asymmetry.',
          'Dummy Coils: Used ONLY in Wave winding for mechanical rotor balance — electrically isolated, not connected to commutator!'
        ],
        thanglishAudio:
          'Next Romba important exam comparison: Lap Winding vs Wave Winding! Lap winding la parallel paths A equal to number of poles P. Parallel paths adhigam, so current capacity adhigam, voltage kammi. Adhanala Lap winding low voltage, high current machines ku use panrom, like welding generators. Wave winding la eththana poles irundhaalum A equal to 2 mattum dhaan! Series connection maari voltage adhigam, current kammi — high voltage, low current applications ku best. Two super-common TNPSC traps: Equalizer Rings eppovum Lap winding la mattum dhaan use pannuvom, circulating current balance panna. Dummy Coils eppovum Wave winding la mattum dhaan use pannuvom, mechanical balance ku mattum — electrical-ah connect aagathu!',
        tamilCaption:
          'Lap winding (A = P): குறைந்த வோல்டேஜ், அதிக கரண்ட். Equalizer rings இங்கு மட்டுமே பயன்படும். Wave winding (A = 2): அதிக வோல்டேஜ், குறைந்த கரண்ட். Dummy coils (இயந்திர சமநிலைக்கு மட்டும்) இங்கு மட்டுமே பயன்படும்.',
        englishCaption:
          'Lap winding has A = P parallel paths for low-voltage, high-current machines and uses equalizer rings to stop circulating currents. Wave winding always has A = 2 for high-voltage, low-current duty and uses dummy coils purely for mechanical balance.',
        examTip: 'Memory trick: L-L = Lap needs equaLizer; W-D = Wave uses Dummy coils (no electrical connection).',
        durationSec: 28
      },
      {
        id: 'u5-l1-s3',
        title: 'EMF Equation & Torque Equation',
        animationType: 'dc_construction',
        animationProps: { mode: 'emf', winding: 'wave' },
        formulaLatex: 'E = \\frac{\\Phi Z N P}{60 A}, \\quad T_a = \\frac{\\Phi Z I_a P}{2\\pi A} = 0.159\\,\\frac{\\Phi Z I_a P}{A}',
        keyPoints: [
          'Φ = flux per pole (Wb), Z = total conductors, N = speed (rpm), P = poles, A = parallel paths.',
          'Gross mechanical power developed: Pm = Ea × Ia = ω × Ta = (2πN/60) × Ta.',
          'Note: 1/(2π) = 0.159. Torque is directly proportional to Φ × Ia.',
          'Watch denominator: EMF divides by 60A; Torque divides by 2πA.'
        ],
        thanglishAudio:
          'Ippo core equations paapom. Generated EMF equation: E equal to Phi Z N P divided by 60 A. Inga Phi flux per pole in Weber, Z total armature conductors, N speed in RPM, P poles, A parallel paths. Armature Torque equation: T a equal to Phi Z I a P divided by 2 pi A — adha 0.159 Phi Z I a P by A nu eludhaalam. One golden relation: Mechanical Power P m equal to E b into I a equal to omega into T a!',
        tamilCaption:
          'EMF சமன்பாடு: E = ΦZNP / 60A. டார்க் சமன்பாடு: Ta = ΦZIaP / 2πA = 0.159 ΦZIaP / A. இங்கு Φ என்பது ஒரு துருவத்தின் காந்தப் பாயம் (Weber), Z என்பது மொத்த கடத்திகள், N என்பது வேகம் (rpm). இயந்திரத் திறன் Pm = Eb·Ia = ω·Ta.',
        englishCaption:
          'Generated EMF is E = ΦZNP/60A volts and electromagnetic torque is Ta = ΦZIaP/(2πA) N-m. Mechanical power links them via Pm = EbIa = ωTa.',
        examTip: 'Watch the denominator! EMF divides by 60A; Torque divides by 2πA (≈ 0.159 factor). Never swap N and Ia.',
        durationSec: 25
      },
      {
        id: 'u5-l1-s3b',
        title: 'DC Excitation Methods: Separate, Shunt, Series & Compound',
        animationType: 'dc_excitation',
        animationProps: {},
        formulaLatex: '\\text{Short-Shunt: } I_{sh}=\\frac{V+I_L R_{se}}{R_{sh}} \\quad | \\quad \\text{Long-Shunt: } I_{sh}=\\frac{V}{R_{sh}}',
        keyPoints: [
          'Separately Excited: Field energized by an independent DC source → wide voltage/speed control.',
          'Shunt Excited: Field connected in PARALLEL with armature (many turns, thin wire, high resistance).',
          'Series Excited: Field connected in SERIES with armature (few turns, thick wire, low resistance, carries full Ia).',
          'Compound: Combines Shunt + Series fields in Short-Shunt (across armature only) or Long-Shunt (across armature + series field).'
        ],
        thanglishAudio:
          'Official syllabus la thani subtopic: DC Excitation Methods! Rendu main vagai: Separately excited na field winding ku thani DC supply kuduppom — smooth control. Self excited na moonu types: Shunt field armature ku parallel la irukkum — neraya turns, mellisaana kambi, high resistance. Series field armature kooda series la irukkum — kammi turns, thadiyaana kambi, full load current pogum. Compound na Shunt and Series rendum serndhirukkum: Short-shunt la shunt field armature ku mattum across; Long-shunt la armature plus series field rendukkum across!',
        tamilCaption:
          'DC தூண்டுதல் முறைகள் (Excitation Methods): தனித் தூண்டுதலில் (Separately excited) புலத்திற்கு தனி DC வழங்கப்படும். சுய தூண்டுதலில் மூன்று வகைகள்: Shunt (இணையாக, அதிக சுற்றுகள், மெல்லிய கம்பி), Series (தொடராக, குறைந்த சுற்றுகள், தடித்த கம்பி), மற்றும் Compound (Short-shunt, Long-shunt).',
        englishCaption:
          'Separately excited machines use an independent DC field source. Self-excited machines wire the field in parallel (shunt: many thin turns), series (few thick turns carrying Ia), or compound (short-shunt or long-shunt).',
        examTip: 'Remember: Shunt field = Many turns, thin wire (high R). Series field = Few turns, thick wire (low R).',
        durationSec: 26
      },
      {
        id: 'u5-l1-s4',
        title: 'Armature Reaction: Cross & Demagnetizing Effects',
        animationType: 'dc_armature_reaction',
        animationProps: { mode: 'reaction', machine: 'generator' },
        formulaLatex: 'AT_d = \\frac{Z I_a}{2 A} \\cdot \\frac{\\theta_m}{180^\\circ}, \\quad AT_c = \\frac{Z I_a}{2 A} \\left(1 - \\frac{2\\theta_m}{180^\\circ}\\right)',
        keyPoints: [
          'Two effects: (1) Cross-magnetizing (distorts main flux, shifts MNA), (2) Demagnetizing (reduces total main flux per pole).',
          'MNA (Magnetic Neutral Axis) shifts FORWARD in rotation direction for a GENERATOR; BACKWARD against rotation for a MOTOR!',
          'Compensating Windings: Placed in pole-face slots, connected in SERIES with armature — cancels cross-magnetizing flux under pole faces.',
          'Remember: AT_d uses θm (electrical/mechanical shift); total pole ampere-turns = AT_d + AT_c.'
        ],
        thanglishAudio:
          'Idhu romba favorite TNPSC topic: Armature Reaction! Armature current flow aagum bodhu adhu oru own flux create pannum. Adhu main field flux ah disturb pannum. Indha effect rendu vagai: Cross-magnetizing flux ah bend pannum, MNA ah shift pannum. Demagnetizing main flux ah kuraikkum. Super important rule: MNA shift direction! Generator la rotation direction la FORWARD ah shift aagum. Motor la rotation direction ku opposite-ah BACKWARD shift aagum! Idha correct panna pole face slots la Compensating Windings vaippom — idhu eppovum armature kooda SERIES la connect pannuvom.',
        tamilCaption:
          'ஆர்மேச்சர் எதிர்வினை இரண்டு விளைவுகளைத் தரும்: Cross-magnetizing (காந்தப் பாய்வை வளைக்கும்) மற்றும் Demagnetizing (மொத்த பாய்வை குறைக்கும்). MNA விலகல்: ஜெனரேட்டரில் சுழற்சித் திசையில் முன்னோக்கி (Forward); மோட்டாரில் பின்னோக்கி (Backward).',
        englishCaption:
          'Armature MMF causes cross-magnetization (flux distortion and MNA shift) and demagnetization (weakening net flux). The MNA shifts forward (with rotation) in a generator and backward in a motor. Series compensating windings neutralize pole-face distortion.',
        examTip: 'PYQ Alert: MNA shifts FORWARD in generator, BACKWARD in motor. Compensating winding is ALWAYS in series with armature.',
        durationSec: 27
      },
      {
        id: 'u5-l1-s5',
        title: 'Commutation, Interpoles & Reactance Voltage',
        animationType: 'dc_armature_reaction',
        animationProps: { mode: 'interpoles', machine: 'generator' },
        formulaLatex: 'e_r = L \\frac{2 I_c}{T_c}',
        keyPoints: [
          'Commutation = reversal of current (+Ic to −Ic) in a coil as it passes under a brush during commutation time Tc.',
          'Self-inductance opposes reversal → produces Reactance Voltage → sparking at brushes (delayed commutation).',
          'Interpoles (Commutating Poles): Narrow poles placed midway between main poles, connected in SERIES with armature.',
          'Interpole polarity: Same as the NEXT main pole ahead in a GENERATOR; same as the PREVIOUS main pole behind in a MOTOR.'
        ],
        thanglishAudio:
          'Commutation na oru brush keezha coil pogum bodhu current +Ic la irundhu -Ic ku reverse aagura process. Coil inductance indha sudden change ah oppose panni Reactance Voltage create pannum — adhaan brush sparking! Idha fix panna Interpoles use pannuvom. Interpoles eppovum armature kooda SERIES la irukkum, adhanala load maari change aanaalum automatic-ah correct flux kudukkum! Polarity rule nyabagam vachukonga: Generator la rotation direction la NEXT main pole polarity! Motor la PREVIOUS main pole polarity! Resistance commutation la high-resistance carbon brushes use pannuvom.',
        tamilCaption:
          'காயில் கரண்ட் (+Ic இலிருந்து −Ic) திசைமாறும் செயல்முறை Commutation. Inductance காரணமாக Reactance Voltage உருவாகி sparking ஏற்படுகிறது. Interpoles ஆர்மேச்சருடன் தொடரில் இணைக்கப்படும். ஜெனரேட்டரில் அடுத்த (Next) மெயின் போல் polarity; மோட்டாரில் முந்தைய (Previous) மெயின் போல் polarity.',
        englishCaption:
          'Coil current reversal during brush passage creates inductive reactance voltage and sparking. Narrow interpoles connected in series with the armature inject canceling flux: same polarity as the next main pole in a generator, or the previous main pole in a motor.',
        examTip: 'Because interpoles are in series with armature, their neutralizing action remains automatic at ALL loads.',
        durationSec: 26
      },
      {
        id: 'u5-l1-s6',
        title: 'Solved Problem: 4-Pole Lap-Wound DC Generator EMF',
        animationType: 'worked_example',
        animationProps: {
          title: '4-Pole DC Generator EMF (Lap vs Wave)',
          given: ['Poles P = 4', 'Conductors Z = 600', 'Flux Φ = 20 mWb = 0.02 Wb', 'Speed N = 1000 rpm'],
          steps: [
            'Formula: E = (Φ · Z · N · P) / (60 · A)',
            'Lap (A = P = 4): E = (0.02×600×1000×4) / (60×4) = 200 V',
            'Wave (A = 2): E = (0.02×600×1000×4) / (60×2) = 400 V',
            'Wave EMF = 2 × Lap EMF (for 4-pole machine)'
          ],
          answer: 'Lap = 200 V  |  Wave = 400 V',
          note: 'Always convert mWb → Wb (×10⁻³)'
        },
        formulaLatex: 'E = \\frac{0.02 \\times 600 \\times 1000 \\times 4}{60 \\times 4} = 200\\text{ V} \\quad (\\text{if Wave: } A=2 \\Rightarrow 400\\text{ V})',
        keyPoints: [
          'Given: P = 4, Z = 600 conductors, Φ = 20 mWb = 0.02 Wb, N = 1000 rpm.',
          'Case 1 (Lap wound): A = P = 4 → E = (0.02 × 600 × 1000 × 4) / (60 × 4) = 200 V.',
          'Case 2 (Wave wound): A = 2 → E = (0.02 × 600 × 1000 × 4) / (60 × 2) = 400 V.',
          'Shortcut: Changing Lap to Wave doubles EMF (for 4-pole machine: P/2 = 2×) and halves current capacity!'
        ],
        thanglishAudio:
          'Oru quick solved problem paapom! Question: 4-pole DC generator, 600 conductors, flux per pole 20 milli-Weber, speed 1000 RPM. Lap wound na EMF enna, Wave wound na enna? First convert 20 mWb to 0.02 Wb! Lap na A equal to P equal to 4. Formula la substitute panna P and A cancel aayidum: 0.02 into 600 into 1000 divided by 60 = 200 Volts! Adhe machine ah Wave wound ah maathina A equal to 2. So denominator half aagum, EMF DOUBLE aagi 400 Volts kidaikkum! Indha maari unit conversion mWb to Wb eppovum check pannunga.',
        tamilCaption:
          'கணக்கு: P=4, Z=600, Φ=0.02 Wb, N=1000 rpm. Lap (A=4): E = (0.02×600×1000×4)/(60×4) = 200 V. Wave (A=2): A பாதியாகக் குறைவதால் EMF இரட்டிப்பாகி 400 V கிடைக்கும்.',
        englishCaption:
          'For P = 4, Z = 600, Φ = 0.02 Wb, and N = 1000 rpm: Lap winding (A = 4) gives E = 200 V. Reconnecting as Wave winding (A = 2) halves parallel paths and doubles generated EMF to 400 V.',
        examTip: 'Always check whether Φ is given in mWb (×10⁻³)! A Wave winding in a 4-pole machine gives exactly 2× the Lap EMF.',
        durationSec: 25
      }
    ],
    quiz: [
      {
        question: 'In a DC generator, the Magnetic Neutral Axis (MNA) shifts due to armature reaction:',
        options: [
          'In the direction of rotation (forward)',
          'Opposite to the direction of rotation (backward)',
          'Does not shift at all',
          'Perpendicular to the yoke'
        ],
        correctIndex: 0,
        explanation: 'Forward in rotation direction for a DC generator; backward (against rotation) for a DC motor. (Thanglish: Gen-na Forward, Motor-na Backward!)'
      },
      {
        question: 'Dummy coils are used in DC machines exclusively with:',
        options: ['Lap winding for reducing sparking', 'Wave winding for mechanical balance', 'Lap winding for equalizing current', 'Compensating windings'],
        correctIndex: 1,
        explanation: 'Dummy coils are mechanically balanced but electrically unconnected coils used in wave winding. Equalizer rings are used in lap winding.'
      }
    ]
  },

  {
    slug: 'u5-dc-generators-motors-characteristics',
    lessonNumber: 2,
    title: 'DC Generators & Motors: Characteristics, Parallel Operation & Max Power',
    tamilTitle: 'DC ஜெனரேட்டர் & மோட்டார்: பண்புகள், இணை இயக்கம் & அதிகபட்ச திறன்',
    category: 'DC Machines',
    durationMin: 7,
    pyqRefs: ['AE 2026 Q194'],
    keyFormula: 'V = E_b + I_a R_a, \\quad P_{m,\\max} = \\frac{V^2}{4 R_a} \\text{ at } E_b = \\frac{V}{2}',
    scenes: [
      {
        id: 'u5-l2-s1',
        title: 'DC Generator OCC, Internal/External Curves & Build-Up',
        animationType: 'dc_gen_curves',
        animationProps: {},
        formulaLatex: 'R_f < R_c, \\quad N > N_c, \\quad V = E_g - I_a R_a',
        keyPoints: [
          '4 Essential conditions for self-excited DC shunt generator build-up:',
          '1. Sufficient residual magnetism must exist in the poles.',
          '2. Field winding must be connected in correct polarity so new flux reinforces residual flux.',
          '3. Field circuit resistance Rf must be LESS than Critical Resistance Rc (tangent to OCC).',
          '4. Speed N must be GREATER than Critical Speed Nc (for a given field resistance).'
        ],
        thanglishAudio:
          'Self-excited DC Shunt Generator voltage build-up aaga naalu mandatory conditions irukku! One: poles la residual magnetism irukkanum. Two: field winding correct polarity la irukkanum, illa na residual flux ah wipe out pannidum. Three: field resistance R f eppovum Critical Resistance R c vida kammiya irukkanum — R f less than R c. Four: machine speed N eppovum Critical Speed N c vida adhigama irukkanum — N greater than N c. Idhula edhavadhu onnu fail aanaalum generator voltage build-up aagadhu! Compound generator la Level (Flat) Compound terminal voltage zero drop la constant-ah vechirukkum.',
        tamilCaption:
          'சுய தூண்டுதல் DC ஜெனரேட்டரில் வோல்டேஜ் உருவாக 4 நிபந்தனைகள்: 1. Residual magnetism, 2. சரியான field polarity, 3. Rf < Rc (Critical resistance), 4. N > Nc (Critical speed).',
        englishCaption:
          'A self-excited shunt generator builds up only with residual flux, reinforcing field polarity, field resistance below critical resistance (Rf < Rc), and speed above critical speed (N > Nc).',
        examTip: 'Classic exam question: "If a shunt generator fails to build up even with residual flux and correct polarity, check whether Rf > Rc or N < Nc."',
        durationSec: 26
      },
      {
        id: 'u5-l2-s2',
        title: 'Generator Types & Parallel Operation (Equalizer Bar)',
        animationType: 'dc_characteristics',
        animationProps: { mode: 'gen_parallel' },
        formulaLatex: 'E_{\\text{level}} \\approx V_{\\text{no-load}} = V_{\\text{full-load}}',
        keyPoints: [
          'Shunt generator: slight drooping V–I curve; best for battery charging & constant-voltage lighting.',
          'Series generator: rising curve up to saturation; used as feeder booster.',
          'Compound: Over-compounded (long feeders), Level/Flat (constant voltage), Under-compounded (parallel stable).',
          'Parallel Operation of Series/Over-Compound generators REQUIRES an Equalizer Bar connecting the series fields in parallel for stable load sharing.'
        ],
        thanglishAudio:
          'Shunt generator voltage slightly droop aagum — battery charging ku super. Series generator rising curve — feeder booster ku use pannuvom. Over-compound generator long transmission line voltage drop ah compensate pannum. Parallel operation pakkalaam: rendu shunt generators parallel ah easy-ah run pannalaam because drooping characteristic inherently stable. Aana Series illa Over-Compound generators rising curve vechirukkuradhala parallel la unstable aagum — one generator moththa load ah edukkum, innondhu reverse motoring aagum! Adha stop panna rendu series fields ah Equalizer Bar moolama connect pannuvom.',
        tamilCaption:
          'Shunt ஜெனரேட்டர் சிறிது சரியும் (drooping) பண்பு கொண்டதால் இணை இயக்கத்தில் நிலையானது. Series மற்றும் Over-Compound ஜெனரேட்டர்களை இணை இயக்க Equalizer Bar கட்டாயம் தேவை.',
        englishCaption:
          'Shunt generators share load stably due to drooping curves. Rising-curve series or over-compound generators require an equalizer bar to parallel their series fields and prevent runaway load hogging.',
        examTip: 'Equalizer bar connects the junction of armature & series field of all parallel compound/series generators.',
        durationSec: 25
      },
      {
        id: 'u5-l2-s3',
        title: 'DC Motor Back EMF, Speed & Torque Equations',
        animationType: 'dc_characteristics',
        animationProps: { mode: 'motor_curves' },
        formulaLatex: 'V = E_b + I_a R_a, \\quad N \\propto \\frac{E_b}{\\Phi}, \\quad T_a \\propto \\Phi I_a',
        keyPoints: [
          'Back EMF Eb opposes supply voltage V and acts as a built-in speed governor (self-regulating armature current).',
          'DC Shunt Motor: Φ nearly constant → T ∝ Ia (straight line), nearly constant speed (slightly drooping). Used in lathes, blowers, fans, machine tools.',
          'DC Series Motor: Φ ∝ Ia (unsaturated) → T ∝ Ia² (parabolic high starting torque!), N ∝ 1/Ia (hyperbolic).',
          'DANGER: NEVER start a DC Series motor at NO-LOAD (Ia → 0 ⇒ Φ → 0 ⇒ N → ∞ runaway!). Also if a shunt motor field opens while running, it speeds up dangerously!'
        ],
        thanglishAudio:
          'Ippo DC Motor golden equations! Supply voltage V equal to Back EMF E b plus I a R a. Back EMF dhaan motor-oda natural speed governor! Speed N proportional to E b divided by Phi, and Torque T proportional to Phi into I a. Shunt motor la flux constant, so Torque straight line proportional to I a, speed almost constant — lathes, pumps, machine tools ku use pannuvom. Series motor la flux proportional to I a, so Torque proportional to I a SQUARE — massive starting torque! Electric traction, cranes, hoists ku king. DANGER ALERT: Series motor ah eppovum no-load la start panna koodaadhu! Flux zero aana speed infinity ku pooi rotor vedichidum! Adhe maari shunt motor running la field open aanaalum dangerous-ah accelerate aagum.',
        tamilCaption:
          'DC மோட்டார்: V = Eb + IaRa, N ∝ Eb/Φ, T ∝ ΦIa. Shunt மோட்டாரில் T ∝ Ia (சீரான வேகம்). Series மோட்டாரில் T ∝ Ia² (அதிக ஆரம்ப டார்க்). சுமையில்லாமல் (no-load) Series மோட்டாரை ஒருபோதும் இயக்கக்கூடாது!',
        englishCaption:
          'For DC motors, V = Eb + IaRa, N ∝ Eb/Φ, and T ∝ ΦIa. Shunt motors give nearly constant speed and linear torque (T ∝ Ia). Series motors yield parabolic starting torque (T ∝ Ia²) but suffer dangerous runaway if unloaded.',
        examTip: 'Remember: Series motor → Never no-load (belt drive forbidden, use direct gear!). Shunt motor → Never open field circuit while running.',
        durationSec: 30
      },
      {
        id: 'u5-l2-s4',
        title: 'Cumulative vs Differential Compound & Maximum Power (2026 Q194)',
        animationType: 'dc_characteristics',
        animationProps: { mode: 'max_power' },
        formulaLatex: 'E_b = \\frac{V}{2} \\implies P_{m,\\max} = \\frac{V^2}{4 R_a}, \\quad \\eta_{\\text{max power}} < 50\\%',
        keyPoints: [
          'Cumulative Compound: Series flux ADDS to shunt flux (Φ = Φsh + Φse). High starting torque + safe no-load speed (elevators, punches, shears).',
          'Differential Compound: Series flux OPPOSES shunt flux (Φ = Φsh − Φse). Poor starting torque, unstable at heavy load — rarely used.',
          'Condition for MAXIMUM Mechanical Power (2026 Q194): Differentiate Pm = VIa − Ia²Ra → set dPm/dIa = 0 ⇒ Eb = V/2!',
          'At max power, Ia = V/(2Ra) (huge current!), and electrical efficiency is at most 50% (actually slightly less due to field/iron losses).'
        ],
        thanglishAudio:
          'Compound motors rendu vagai: Cumulative la series flux shunt flux oda ADD aagum — so high starting torque-um kidaikkum, no-load runaway bayamum illa! Punching machines, elevators, rolling mills ku idhu perfect. Differential la series flux shunt flux ah oppose pannum — heavy load la unstable, adhanala rare-ah dhaan use pannuvom. Next TNPSC 2026 question Q194! DC Motor MAXIMUM mechanical power epponu keppaanga: P m equal to V I a minus I a square R a differentiate panni zero ku equal panna Back EMF E b equal to V divided by 2! Maximum power value V square divided by 4 R a. Inga mukkiyamaana note: max power condition la efficiency 50% vida kammiya dhaan irukkum, 50% ku mela eppovum pogaadhu!',
        tamilCaption:
          'Cumulative compound: Φ = Φsh + Φse (அதிக டார்க் + பாதுகாப்பான no-load வேகம்). Differential compound: Φ = Φsh − Φse (நிலையற்றது). அதிகபட்ச இயந்திரத் திறன் (AE 2026 Q194): Eb = V/2, Pm,max = V²/4Ra, செயல்திறன் < 50%.',
        englishCaption:
          'Cumulative compound motors combine high starting torque with safe no-load speed; differential compound motors lose torque and destabilize under load. Maximum mechanical power occurs at Eb = V/2 (AE 2026 Q194), yielding Pm,max = V²/4Ra at under 50% efficiency.',
        examTip: 'AE 2026 Q194 Trap: Max power condition (Eb = V/2) is NOT max efficiency condition! At max power, half the input is wasted as armature I²R heat.',
        durationSec: 28
      },
      {
        id: 'u5-l2-s5',
        title: 'Solved Problem: Max Power & Current at Eb = V/2',
        animationType: 'worked_example',
        animationProps: {
          title: 'DC Motor Max Mechanical Power (AE 2026 Q194)',
          given: ['Supply V = 220 V', 'Armature Ra = 0.5 Ω', 'Condition: Eb = V / 2'],
          steps: [
            'Back EMF at max power: Eb = 220 / 2 = 110 V',
            'Armature current: Ia = (V − Eb) / Ra = 110 / 0.5 = 220 A',
            'Pm,max = Eb × Ia = 110 × 220 = 24,200 W',
            'Check: V² / (4Ra) = 48,400 / 2 = 24.2 kW'
          ],
          answer: 'Ia = 220 A  |  Pm,max = 24.2 kW',
          note: 'Efficiency < 50% at max power'
        },
        formulaLatex: 'I_a = \\frac{220}{2 \\times 0.5} = 220\\text{ A}, \\quad P_{m,\\max} = \\frac{220^2}{4 \\times 0.5} = 24.2\\text{ kW}',
        keyPoints: [
          'Given: 220 V DC shunt motor, Ra = 0.5 Ω.',
          'At maximum mechanical power: Eb = V/2 = 220/2 = 110 V.',
          'Armature current: Ia = (V − Eb) / Ra = (220 − 110) / 0.5 = 220 A.',
          'Maximum mechanical power: Pm,max = Eb × Ia = 110 × 220 = 24,200 W = 24.2 kW (same as V²/4Ra).'
        ],
        thanglishAudio:
          'Oru quick numerical solved example: 220 Volt DC motor, armature resistance R a equal to 0.5 Ohm. Maximum mechanical power and corresponding current enna? Step 1: Max power na E b equal to V by 2 equal to 110 Volts. Step 2: Armature current I a equal to (220 minus 110) divided by 0.5 = 220 Amps! Step 3: Max power P m max equal to E b into I a = 110 into 220 = 24,200 Watts, adhaavadhu 24.2 kilowatt! Formula V square by 4 R a pottaalum adhe 24.2 kW dhaan varum.',
        tamilCaption:
          'கணக்கு: V = 220 V, Ra = 0.5 Ω. Eb = V/2 = 110 V. Ia = (220−110)/0.5 = 220 A. அதிகபட்ச திறன் Pm,max = 110 × 220 = 24.2 kW.',
        englishCaption:
          'For a 220 V DC motor with Ra = 0.5 Ω: max power occurs at Eb = 110 V, giving Ia = 220 A and Pm,max = 110 × 220 = 24.2 kW.',
        examTip: 'Verify by both formulas: Eb·Ia and V²/(4Ra) must match identically.',
        durationSec: 22
      }
    ],
    quiz: [
      {
        question: 'A DC motor develops maximum mechanical power when its back EMF Eb equals (AE 2026 Q194):',
        options: ['V', 'V / 2', 'V / √2', '2V'],
        correctIndex: 1,
        explanation: 'At Eb = V/2, dPm/dIa = 0 giving Pm,max = V²/4Ra with efficiency < 50%.'
      },
      {
        question: 'Which DC motor must NEVER be started or run without a mechanical load?',
        options: ['Shunt motor', 'Cumulative compound motor', 'Series motor', 'Separately excited motor'],
        correctIndex: 2,
        explanation: 'In a series motor, Φ ∝ Ia. At no-load, Ia → 0 so Φ → 0 and speed N ∝ Eb/Φ rises dangerously toward infinity.'
      }
    ]
  },

  {
    slug: 'u5-dc-motors-starting-speed-braking-testing',
    lessonNumber: 3,
    title: 'DC Motors: Starters, Speed Control, Electric Braking & Testing',
    tamilTitle: 'DC மோட்டார்கள்: ஸ்டார்ட்டர்கள், வேகக் கட்டுப்பாடு, பிரேக்கிங் & சோதனைகள்',
    category: 'DC Machines',
    durationMin: 8,
    pyqRefs: ['Core AE Concept'],
    keyFormula: 'I_{a,\\text{st}} = \\frac{V}{R_a + R_{\\text{ext}}}, \\quad I_a^2 R_a = W_{\\text{const}} \\text{ (Max } \\eta\\text{)}',
    scenes: [
      {
        id: 'u5-l3-s1',
        title: 'Why Starters? 3-Point vs 4-Point Starter',
        animationType: 'dc_starter_speed',
        animationProps: { mode: 'starter' },
        formulaLatex: 'I_{a,\\text{no starter}} = \\frac{V}{R_a} \\quad (E_b = 0 \\text{ at } N = 0)',
        keyPoints: [
          'At standstill (N = 0), Back EMF Eb = 0! Since Ra is very small (0.2–1 Ω), direct-on-line starting draws 10×–20× rated current.',
          'Starter adds series resistance during acceleration, then cuts it out step-by-step as Eb builds up.',
          '3-Point Starter: NVC (No-Volt Coil) is in SERIES with the shunt field → if field opens, NVC releases arm safely. DRAWBACK: Cannot be used for wide field-weakening speed control (low If trips NVC!).',
          '4-Point Starter: NVC is in a SEPARATE parallel circuit across supply (with current-limiting resistor) → ideal for wide field-weakening speed control!'
        ],
        thanglishAudio:
          'Motor start aagum bodhu speed zero, so Back EMF E b zero! Armature resistance Ra romba kammi, so starter illa na 10 to 20 times rated current poi winding erinjidum! Adhaan starter series resistance add panni step-by-step cut pannum. 3-Point vs 4-Point starter difference romba important: 3-point starter la No-Volt Coil (NVC) shunt field kooda SERIES la irukkum. Field open aana automatic-ah trip aagum — super safe! Aana field weakening speed control panradhukku If kuraichaalum NVC release aayidum! 4-point starter la NVC ah field la irundhu pirichu supply ku across-ah thani parallel circuit la vachiruppaanga — adhanala wide speed control range ku 4-point starter dhaan best!',
        tamilCaption:
          'தொடக்கத்தில் N=0 என்பதால் Eb=0; மிக அதிக ஸ்டார்டிங் கரண்டைக் குறைக்க ஸ்டார்ட்டர் தேவை. 3-point: NVC shunt field உடன் தொடரில் உள்ளது (அதிக வேகக் கட்டுப்பாட்டில் trip ஆகும்). 4-point: NVC தனி parallel பாதையில் உள்ளதால் wide speed control-க்கு சிறந்தது.',
        englishCaption:
          'Because Eb = 0 at standstill, external starting resistance limits starting current. In a 3-point starter, the NVC sits in series with the shunt field and may trip during field weakening. A 4-point starter places the NVC in an independent parallel branch for wide speed control.',
        examTip: 'Overload Coil (OLC) protects against over-current in both starters; NVC protects against power failure (and open field in 3-point only).',
        durationSec: 29
      },
      {
        id: 'u5-l3-s2',
        title: 'DC Motor Speed Control: Constant Torque vs Constant Power',
        animationType: 'dc_starter_speed',
        animationProps: { mode: 'speed_control' },
        formulaLatex: 'N \\propto \\frac{V - I_a R_a}{\\Phi}',
        keyPoints: [
          '1. Armature Voltage Control (incl. Ward-Leonard): Speed BELOW base speed. Flux Φ fixed → Torque = constant (CONSTANT TORQUE drive). High efficiency in Ward-Leonard.',
          '2. Field Flux Control: Speed ABOVE base speed (field weakening). Voltage V fixed → Power = constant, Torque drops as speed rises (CONSTANT POWER drive).',
          '3. Armature Resistance Control: Speed BELOW base speed, poor efficiency (heavy I²R loss in external resistor), speed varies with load.',
          'Series motor speed control: Diverter (parallel with field), Tapped field, Series-Parallel traction grouping.'
        ],
        thanglishAudio:
          'Speed control formula N proportional to (V minus I a R a) divided by Phi! Rendu golden drive regions nyabagam vachukonga — TNPSC la repeated-ah varum! Below base speed na Armature Voltage Control (like Ward-Leonard system): inga flux constant-ah irukkum, so idhu CONSTANT TORQUE drive! Above base speed na Field Flux Control (field weakening): inga voltage constant-ah irukkum, torque kuraiyum, speed adhigamaagum — idhu CONSTANT POWER drive! Armature Resistance control below base speed dhaan, aana resistor la heat loss romba adhigam, efficiency kammi.',
        tamilCaption:
          'அடிப்படை வேகத்திற்கு கீழ் (Below base speed): Armature Voltage Control (Ward-Leonard) — Constant Torque drive. அடிப்படை வேகத்திற்கு மேல் (Above base speed): Field Flux Control — Constant Power drive.',
        englishCaption:
          'Armature voltage control (Ward-Leonard) varies speed below base speed as a constant-torque drive. Field flux weakening raises speed above base speed as a constant-power drive. Armature resistance control also operates below base speed but wastes heavy resistor heat.',
        examTip: 'Repeat PYQ: Below base speed = Armature control = Constant Torque. Above base speed = Field control = Constant Power.',
        durationSec: 26
      },
      {
        id: 'u5-l3-s3',
        title: 'Electric Braking: Regenerative, Dynamic & Plugging',
        animationType: 'dc_braking_modes',
        animationProps: {},
        formulaLatex: '\\text{Regen: } E_b > V \\quad | \\quad \\text{Plugging: } V_{\\text{eff}} = V + E_b \\approx 2V',
        keyPoints: [
          '1. Regenerative Braking: Motor acts as generator when Eb > V (e.g., downhill train). Feeds kinetic energy BACK to supply! Most efficient — cannot stop motor completely.',
          '2. Dynamic (Rheostatic) Braking: Armature disconnected from supply and connected across a braking resistor. Energy dissipated as heat inside resistor.',
          '3. Plugging (Reverse Current Braking): Armature terminals reversed while running! Supply V and Back EMF Eb ADD together (V + Eb ≈ 2V) → FASTEST stopping, highest heat loss & mechanical shock; needs extra current-limiting resistor.'
        ],
        thanglishAudio:
          'Electric braking moonu vagai: First, Regenerative Braking — downhill electric train maari motor speed adhigamaagi E b greater than V aagum! Power waste aagaama supply line ku thirumbi pogum! Best efficiency, aana zero speed ku complete-ah stop panna mudiyadhu. Second, Dynamic or Rheostatic Braking — supply ah cut panni armature ah oru resistor la connect pannuvom; energy heat ah dissolve aagum. Third, Plugging — running motor oda armature terminals ah reverse panradhu! Supply V-um Back EMF E b-um ADD aagi approximately 2 V aagidum! Romba fast braking, aana heavy I square R heat loss and shock irukkum — extra series resistor compulsory.',
        tamilCaption:
          'Regenerative braking: Eb > V, ஆற்றல் மீண்டும் சப்ளைக்கு செல்லும். Dynamic braking: ஆற்றல் ரெசிஸ்டரில் வெப்பமாக வெளியேறும். Plugging: முனைகளை மாற்றுவதால் V + Eb ≈ 2V ஆகி மிக வேகமாக நிற்கும் (அதிக இழப்பு).',
        englishCaption:
          'Regenerative braking (Eb > V) returns kinetic energy to the supply. Dynamic braking disconnects the supply and burns energy in a resistor. Plugging reverses armature polarity so V + Eb ≈ 2V, giving the fastest stop with the highest losses.',
        examTip: 'Fastest braking = Plugging (needs extra resistor because voltage across armature doubles to ≈2V).',
        durationSec: 27
      },
      {
        id: 'u5-l3-s4',
        title: 'DC Machine Testing: Swinburne, Hopkinson, Brake & Losses',
        animationType: 'dc_testing_modes',
        animationProps: {},
        formulaLatex: 'W_{\\text{const}} = V I_0 - I_{a0}^2 R_a, \\quad \\eta_{\\max} \\text{ when } I_a^2 R_a = W_{\\text{const}}',
        keyPoints: [
          'Swinburne’s Test (No-Load): Very economical (tiny power). Finds constant losses W_const to predict efficiency at any load. LIMITATIONS: Cannot measure temperature rise; CANNOT be performed on a DC SERIES motor!',
          'Hopkinson’s Test (Back-to-Back): Uses TWO identical coupled machines (1 motor + 1 generator). Full-load test + accurate temperature rise + very low net power draw (only losses from supply!).',
          'Brake Test (small motors): Direct pulley/spring-balance loading; Retardation test (large machines): stray/constant losses from dN/dt.',
          'Maximum Efficiency Condition: Variable copper loss = Constant loss ⇒ Ia²Ra = W_const!'
        ],
        thanglishAudio:
          'Testing methods romba mukkiyam! First: Swinburne Test — idhu No-Load test. Constant loss kandupidichu endha load efficiency yum predict pannalaam. Romba cheap! Aana rendu limitations: temperature rise theriyaadhu, and DC SERIES MOTOR ku Swinburne test panna mudiyaadhu (no-load la runaway aagidum!). Second: Hopkinson Test — Back-to-Back test! Rendu identical machines couple pannuvom, onnu motor, onnu generator. Full-load heat run kidaikkum, supply la irundhu losses mattum dhaan edukkum! Third: Small motors ku Brake Test (pulley + spring balance), large machines ku Retardation test! Maximum efficiency: I a square R a equal to W const!',
        tamilCaption:
          'Swinburne (No-load): சிக்கனமானது, ஆனால் DC Series மோட்டாரில் செய்ய முடியாது! Hopkinson (Back-to-Back): இரு சம இயந்திரங்கள், full-load வெப்பச் சோதனை. சிறிய மோட்டாருக்கு Brake test. அதிகபட்ச செயல்திறன்: Ia²Ra = W_const.',
        englishCaption:
          'Swinburne’s no-load test calculates constant losses cheaply but cannot run on series motors or test temperature rise. Hopkinson’s back-to-back test loads two identical machines with minimal net power to capture full-load temperature rise. Peak efficiency occurs when Ia²Ra = W_const.',
        examTip: 'AE Favorite: "Which test CANNOT be performed on a DC series motor?" → Swinburne’s Test (No-Load).',
        durationSec: 28
      },
      {
        id: 'u5-l3-s5',
        title: 'Solved Problem: Swinburne Constant Loss & Max Efficiency Current',
        animationType: 'worked_example',
        animationProps: {
          title: 'Swinburne Loss & Peak Efficiency Current',
          given: ['V = 250 V, I0 = 5 A', 'Ish = 1 A (⇒ Ia0 = 4 A)', 'Ra = 0.5 Ω', 'W_const (Part B) = 1250 W'],
          steps: [
            'No-load input Pin0 = 250 × 5 = 1250 W',
            'No-load Cu loss = Ia0²Ra = 4² × 0.5 = 8 W',
            'Constant loss W_const = 1250 − 8 = 1242 W',
            'At max η: Ia = √(1250 / 0.5) = √2500 = 50 A'
          ],
          answer: 'W_const = 1242 W  |  Ia(max η) = 50 A',
          note: 'Always use Ia0 = I0 − Ish!'
        },
        formulaLatex: 'W_{\\text{const}} = 250\\times 5 - 4^2(0.5) = 1242\\text{ W}, \\quad I_a = \\sqrt{\\frac{1250}{0.5}} = 50\\text{ A}',
        keyPoints: [
          'Example A (Max Efficiency): W_const = 1250 W, Ra = 0.5 Ω → Ia²Ra = 1250 ⇒ Ia = √(1250 / 0.5) = √2500 = 50 A!',
          'Example B (Swinburne no-load input): V = 250 V, I0 = 5 A, Ish = 1 A (so Ia0 = 4 A), Ra = 0.5 Ω.',
          'No-load input = 250 × 5 = 1250 W. Subtract no-load armature copper loss Ia0²Ra = 16 × 0.5 = 8 W.',
          'Therefore W_const = 1250 − 8 = 1242 W!'
        ],
        thanglishAudio:
          'Quick solved example: Constant loss 1250 Watts, armature resistance 0.5 Ohm. Maximum efficiency varra armature current enna? Formula: I a square R a equal to W const. So I a equal to square root of (1250 divided by 0.5) = square root of 2500 = 50 Amps! Super simple! Inga Swinburne test la W const eppadi edukkanum na: V into I 0 la irundhu no-load armature copper loss I a 0 square R a ah subtract pannanum. Example: 250 into 5 minus 4 square into 0.5 = 1250 minus 8 = 1242 Watts!',
        tamilCaption:
          'கணக்கு: W_const = 1250 W, Ra = 0.5 Ω எனில் அதிகபட்ச செயல்திறனுக்கு Ia = √(1250/0.5) = 50 A. Swinburne சோதனையில்: W_const = VI0 − Ia0²Ra = 1242 W.',
        englishCaption:
          'For W_const = 1250 W and Ra = 0.5 Ω, peak efficiency occurs at Ia = √(1250/0.5) = 50 A. In Swinburne’s test, subtract no-load copper loss (Ia0²Ra = 8 W) from no-load input (VI0 = 1250 W) to obtain W_const = 1242 W.',
        examTip: 'Don’t forget: In a shunt motor, Ia0 = I0 − Ish before squaring for Ia0²Ra!',
        durationSec: 23
      }
    ],
    quiz: [
      {
        question: 'Which starter is preferred when wide field-weakening speed control is used on a DC shunt motor?',
        options: ['2-point starter', '3-point starter', '4-point starter', 'Direct-On-Line starter'],
        correctIndex: 2,
        explanation: 'A 4-point starter puts the NVC in a separate parallel branch across supply, so weakening shunt field current will NOT accidentally trip the handle.'
      },
      {
        question: 'Swinburne’s test cannot be performed on a:',
        options: ['DC shunt motor', 'DC series motor', 'DC shunt generator', 'Separately excited motor'],
        correctIndex: 1,
        explanation: 'Swinburne’s test is a no-load test; a DC series motor will run away dangerously at no-load.'
      }
    ]
  },

  {
    slug: 'u5-transformers-construction-testing-equivalent',
    lessonNumber: 4,
    title: 'Transformers: EMF Equation, Construction, OC/SC & Sumpner’s Tests',
    tamilTitle: 'மின்மாற்றிகள் (Transformers): EMF, கட்டமைப்பு, OC/SC & Sumpner சோதனைகள்',
    category: 'Transformers',
    durationMin: 8,
    pyqRefs: ['AE 2026 Q195', 'AE 2026 Q198'],
    keyFormula: 'E = 4.44\\,f\\,N\\,\\Phi_m = 4.44\\,f\\,N\\,B_m\\,A_i',
    scenes: [
      {
        id: 'u5-l4-s1',
        title: 'Transformer Principle, EMF Equation & DC Ban',
        animationType: 'transformer_core',
        animationProps: { mode: 'flux' },
        formulaLatex: 'E_1 = 4.44\\,f\\,N_1\\,\\Phi_m, \\quad \\frac{V_1}{V_2} = \\frac{E_1}{E_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1} = a',
        keyPoints: [
          'Static electromagnetic device transferring AC power via mutual induction at CONSTANT FREQUENCY (no moving parts → 95–99% efficiency!).',
          'Why NEVER on DC? On DC, f = 0 → induced back-EMF E1 = 0 (dΦ/dt = 0) → huge DC current V/R1 burns out the primary winding!',
          'If V/f ratio is held constant, flux Φm stays constant! If frequency drops at rated V, Φm rises → core saturates → magnetizing current & iron loss spike.',
          'Impedance referral to primary: Z2′ = (N1/N2)² × Z2 = a² Z2.'
        ],
        thanglishAudio:
          'Welcome to Transformers! Transformer oru static AC device — rotating parts edhuvum illa, frequency constant-ah irukkum, adhanala efficiency 95 to 99%! Golden EMF equation: E equal to 4.44 f N Phi m equal to 4.44 f N B m A i. Romba famous interview and AE question: Transformer ah DC supply la connect panna enna aagum? DC la dPhi by d t equal to zero, so counter EMF E 1 zero! Primary winding resistance romba kammi, huge DC current V by R 1 poi primary winding erinjidum! Adhe maari V by f constant-ah irundha dhaan flux constant-ah irukkum. Impedance referral formula: secondary Z 2 ah primary ku maatha (N 1 by N 2) WHOLE SQUARE into Z 2 pannanum.',
        tamilCaption:
          'மின்மாற்றி நிலையான AC சாதனம்; அதிர்வெண் மாறாது. EMF: E = 4.44 f N Φm. DC சப்ளை கொடுத்தால் dΦ/dt = 0 என்பதால் எதிர்ப்பு EMF இல்லாமல் primary காயில் எரிந்துவிடும்!',
        englishCaption:
          'A transformer transfers AC power at constant frequency via mutual induction (E = 4.44 f N Φm). Connected to DC, dΦ/dt = 0 collapses back-EMF and burns out the primary winding. Reflected impedance scales with the turns ratio squared: Z2′ = (N1/N2)² Z2.',
        examTip: 'Never forget the square! Turns ratio a = N1/N2 scales voltage by a, current by 1/a, and impedance by a².',
        durationSec: 28
      },
      {
        id: 'u5-l4-s2',
        title: 'Core vs Shell Type, CRGO Steel & Protection Accessories',
        animationType: 'transformer_core',
        animationProps: { mode: 'construction' },
        formulaLatex: 'P_h \\propto B_m^{1.6} f, \\quad P_e \\propto B_m^2 f^2 t^2',
        keyPoints: [
          'Core Type: Windings surround core (cylindrical coils, 2 limbs, LV next to core to save insulation). Best for High-Voltage power transformers.',
          'Shell Type: Core surrounds windings (sandwich coils, 3 limbs, central limb carries full Φ, outer limbs Φ/2). Best for Low-Voltage, high-current transformers.',
          'CRGO Silicon Steel laminations (0.35 mm): reduces hysteresis & eddy-current losses.',
          'Conservator (oil expansion tank), Breather (Silica Gel: Blue when dry → Pink when moist!), Buchholz Relay (gas-actuated protection placed between main tank and conservator).'
        ],
        thanglishAudio:
          'Core vs Shell type difference clear-ah vachukonga: Core type la winding core ah suththi irukkum — high voltage ku easy insulation, LV winding core pakkathula irukkum. Shell type la core winding ah suththi irukkum — sandwich coils, central limb la full flux, outer limbs la half flux! CRGO silicon steel laminations eddy current and hysteresis loss ah kuraikkum. Three classic protection questions: Conservator oil expand aaga place kudukkum. Breather la irukkura Silica Gel dry-ah irukkum bodhu BLUE color, moisture absorb panna PINK color aagum! Buchholz Relay oil-immersed transformer internal faults ku gas-actuated relay — main tank kum conservator kum naduvula connect pannuvom.',
        tamilCaption:
          'Core type: உயர் வோல்டேஜ் (winding core-ஐ சுற்றியுள்ளது). Shell type: குறைந்த வோல்டேஜ் (core winding-ஐ சுற்றியுள்ளது). Silica gel: உலர்ந்தால் நீலம் (Blue), ஈரப்பதம் பட்டால் இளஞ்சிவப்பு (Pink). Buchholz relay: Main tank-க்கும் conservator-க்கும் இடையில்.',
        englishCaption:
          'Core-type transformers place HV/LV windings around two limbs (ideal for HV), while shell-type units sandwich windings inside three limbs. Silica gel turns from blue (dry) to pink (wet); the gas-actuated Buchholz relay protects oil transformers between tank and conservator.',
        examTip: 'Buchholz relay works ONLY on oil-immersed transformers with conservator — detects incipient faults (alarm) and severe faults (trip).',
        durationSec: 27
      },
      {
        id: 'u5-l4-s3',
        title: 'OC Test vs SC Test (Parameters & Side Selection)',
        animationType: 'transformer_core',
        animationProps: { mode: 'oc_sc' },
        formulaLatex: 'P_{\\text{OC}} \\approx P_i \\text{ (LV, rated } V\\text{)} \\quad | \\quad P_{\\text{SC}} \\approx P_{cu,FL} \\text{ (HV, rated } I\\text{)}',
        keyPoints: [
          'Open-Circuit (OC) Test: Conducted on LV side at RATED Voltage & frequency (HV open). Measures Iron/Core Loss (Pi) and shunt magnetizing branch (R0, X0). Uses Low-Power-Factor (LPF) wattmeter!',
          'Short-Circuit (SC) Test: Conducted on HV side at RATED Current (only 5–10% rated V, LV shorted). Measures Full-Load Copper Loss (Pcu,FL) and series impedance (Req, Xeq).',
          'Why OC on LV? Low voltage is safer and easier to source. Why SC on HV? Lower rated current is safer and easier to measure!',
          'Both tests measure losses without loading the transformer — but CANNOT directly measure temperature rise.'
        ],
        thanglishAudio:
          'OC Test vs SC Test — 100% exam surety topic! OC (Open Circuit) Test eppovum LV side la, RATED VOLTAGE apply panni pannuvom (HV open). Idhu Iron Loss / Core Loss (P i) and shunt parameters R 0, X 0 find pannum. No-load power factor romba kammi, so Low-Power-Factor wattmeter use pannuvom! SC (Short Circuit) Test eppovum HV side la, RATED CURRENT pass aagura alavu just 5 to 10% voltage apply panni pannuvom (LV shorted). Idhu Full-Load Copper Loss (P cu FL) and series parameters R eq, X eq find pannum! Shortcut: OC = LV, Rated V, Core Loss. SC = HV, Rated I, Copper Loss!',
        tamilCaption:
          'OC சோதனை: LV பக்கம், Rated V → Iron Loss (Pi), R0, X0 (LPF wattmeter). SC சோதனை: HV பக்கம், Rated I (5–10% V) → Full-load Copper Loss (Pcu,FL), Req, Xeq.',
        englishCaption:
          'The OC test runs on the LV side at rated voltage (HV open) with an LPF wattmeter to capture core loss (Pi) and R0, X0. The SC test runs on the HV side at rated current (LV shorted) to capture full-load copper loss (Pcu,FL) and Req, Xeq.',
        examTip: 'Memory hook: O-L-V-C (OC, LV, Voltage, Core loss) vs S-H-I-Cu (SC, HV, Current, Copper loss).',
        durationSec: 27
      },
      {
        id: 'u5-l4-s4',
        title: 'Sumpner’s (Back-to-Back) Test (AE 2026 Q195)',
        animationType: 'transformer_core',
        animationProps: { mode: 'sumpner' },
        formulaLatex: 'W_1 = 2 P_i \\text{ (primary parallel)}, \\quad W_2 = 2 P_{cu,FL} \\text{ (secondary series-opp)}',
        keyPoints: [
          'Requires TWO IDENTICAL transformers connected back-to-back!',
          'Primaries in parallel across rated V → Wattmeter W1 reads TOTAL Iron Loss (2 Pi).',
          'Secondaries in series-opposition (zero net circulating V until small regulating transformer injects 2I·Zeq) → Wattmeter W2 reads TOTAL Full-Load Copper Loss (2 Pcu,FL).',
          'BIG ADVANTAGE (AE 2026 Q195): Measures full-load EFFICIENCY, VOLTAGE REGULATION, AND full-load TEMPERATURE RISE using only tiny power (losses only)!'
        ],
        thanglishAudio:
          'Next AE 2026 Q195 question: Sumpner’s Test, also called Back-to-Back Test! OC/SC test la full-load temperature rise check panna mudiyadhu. Adhanala rendu IDENTICAL transformers eduthu Sumpner’s test pannuvom! Primaries ah parallel la rated voltage ku connect panna W 1 wattmeter rendu transformers oda total IRON LOSS (2 P i) read pannum. Secondaries ah series opposition la connect panni oru chinna regulating voltage inject panna rated current circulate aagum — W 2 wattmeter total COPPER LOSS (2 P cu FL) read pannum! Main benefit: Full-load efficiency, regulation, and TEMPERATURE RISE moonum supply la losses mattum edukka koodiya small power la check pannalaam!',
        tamilCaption:
          'Sumpner’s (Back-to-Back) சோதனை (AE 2026 Q195): இரு சம மின்மாற்றிகளைப் பயன்படுத்தி, குறைந்த மின் ஆற்றலிலேயே full-load இழப்புகள், செயல்திறன் மற்றும் வெப்ப உயர்வு (Temperature rise) ஆகியவற்றைக் கணக்கிடலாம்.',
        englishCaption:
          'Sumpner’s back-to-back test connects two identical transformers with primaries in parallel (W1 = 2Pi) and secondaries in series-opposition (W2 = 2Pcu,FL), measuring full-load efficiency, regulation, and temperature rise while drawing only losses.',
        examTip: 'Sumpner’s test = Transformers’ equivalent of DC machines’ Hopkinson’s test!',
        durationSec: 27
      },
      {
        id: 'u5-l4-s2b',
        title: 'Equivalent Circuit & Phasor Diagram (No-Load & Load)',
        animationType: 'transformer_equiv_phasor',
        animationProps: {},
        formulaLatex: 'I_0 = \\sqrt{I_w^2 + I_m^2}, \\quad R_{eq} = R_1 + a^2 R_2, \\quad X_{eq} = X_1 + a^2 X_2',
        keyPoints: [
          'Shunt branch (R0 || X0) models core loss current Iw (in phase with V1) and magnetizing current Im (lags V1 by 90°).',
          'At no-load, I0 lags V1 by 75°–85° (very low power factor → requires LPF wattmeter in OC test!).',
          'Series branch (Req + jXeq) combines primary and referred secondary resistance/leakage reactance (a = N1/N2).',
          'Approximate equivalent circuit moves shunt branch to input terminals — negligible error & super fast calculations!'
        ],
        thanglishAudio:
          'Syllabus la romba important subtopic: Equivalent Circuit and Phasor Diagram! Shunt branch R 0 parallel X 0 core loss current I w (in-phase with V 1) and magnetizing current I m (90 degree lag) ah kaattum. No-load current I 0 supply voltage ah 75 to 85 degree lag pannum — power factor romba kammi! Series branch R eq plus j X eq primary and referred secondary resistance/reactance. Impedance refer pannum bodhu turns ratio SQUARE a square aala multiply panna marakkaadheenga!',
        tamilCaption:
          'மின்மாற்றி Equivalent Circuit: Shunt branch (R0 || X0) இரும்பு இழப்பு (Iw) மற்றும் காந்தமாக்கும் (Im) மின்னோட்டங்களைக் குறிக்கும். No-load-ல் I0 வோல்டேஜை விட 75°–85° பின்தங்கி இருக்கும் (குறைந்த PF). Series branch: Req = R1 + a²R2, Xeq = X1 + a²X2.',
        englishCaption:
          'The shunt branch (R0 || X0) captures core-loss current Iw and magnetizing current Im (I0 lags V1 by 75°–85°). The series branch combines primary and referred secondary impedances: Req = R1 + a²R2 and Xeq = X1 + a²X2.',
        examTip: 'Remember: OC test gives shunt branch (R0, X0); SC test gives series branch (Req, Xeq).',
        durationSec: 25
      },
      {
        id: 'u5-l4-s5',
        title: 'Solved Problem: Turns Ratio & Referred Voltage (AE 2026 Q198)',
        animationType: 'worked_example',
        animationProps: {
          title: 'Transformer Turns, Flux & Z2′ (AE 2026 Q198)',
          given: ['2300 / 230 V, 50 Hz', 'Primary turns N1 = 1000', 'Secondary load Z2 = 2 Ω'],
          steps: [
            'Turns ratio a = V1 / V2 = 2300 / 230 = 10',
            'Secondary turns N2 = N1 / a = 1000 / 10 = 100',
            'Referred Z2′ = a² × Z2 = 10² × 2 = 200 Ω',
            'Peak flux Φm = 2300 / (4.44×50×1000) = 10.36 mWb'
          ],
          answer: 'N2 = 100  |  Z2′ = 200 Ω  |  Φm = 10.36 mWb',
          note: 'LV → HV impedance multiplies by a²'
        },
        formulaLatex: 'N_2 = 1000 \\times \\frac{230}{2300} = 100, \\quad Z_2\' = (10)^2 \\times 2\\,\\Omega = 200\\,\\Omega',
        keyPoints: [
          'Given: 2300/230 V, 50 Hz single-phase transformer with N1 = 1000 turns and secondary load Z2 = 2 Ω.',
          'Turns ratio a = V1/V2 = 2300/230 = 10.',
          'Secondary turns N2 = N1/a = 1000/10 = 100 turns.',
          'Load impedance referred to primary: Z2′ = a² × Z2 = 10² × 2 = 200 Ω! (For core flux: Φm = E1/(4.44 f N1) = 2300/(4.44×50×1000) ≈ 10.36 mWb).'
        ],
        thanglishAudio:
          'Solved numerical example based on AE 2026 Q198: Oru 2300 by 230 Volt, 50 Hertz transformer la N 1 equal to 1000 turns, secondary load impedance 2 Ohm. Turns ratio a = 2300 divided by 230 = 10. So N 2 = 1000 by 10 = 100 turns. Impedance primary ku refer panna square panna marakkaadheenga: Z 2 dash = 10 square into 2 = 200 Ohms! Core peak flux Phi m venum na E 1 divided by (4.44 into 50 into 1000) = 10.36 milli-Weber!',
        tamilCaption:
          'கணக்கு: 2300/230 V, 50 Hz, N1 = 1000. Turns ratio a = 10 ⇒ N2 = 100. Primary-க்கு மாற்றப்பட்ட impedance Z2′ = 10² × 2 = 200 Ω. Φm = 2300/(4.44×50×1000) ≈ 10.36 mWb.',
        englishCaption:
          'For a 2300/230 V, 50 Hz unit with N1 = 1000: a = 10, N2 = 100 turns, primary-referred impedance Z2′ = 10² × 2 = 200 Ω, and core peak flux Φm ≈ 10.36 mWb.',
        examTip: 'Always transfer LV impedance UP to HV side by multiplying by a² (>1), and HV down to LV by dividing by a².',
        durationSec: 23
      }
    ],
    quiz: [
      {
        question: 'Sumpner’s (back-to-back) test on two identical transformers is uniquely useful to determine (AE 2026 Q195):',
        options: ['Turns ratio only', 'Full-load temperature rise with small power draw', 'Polarity only', 'Silica gel moisture'],
        correctIndex: 1,
        explanation: 'Sumpner’s test loads both transformers to rated V and I simultaneously while drawing only total iron + copper losses from supply.'
      },
      {
        question: 'Open-Circuit (OC) test on a transformer is normally conducted on the:',
        options: ['HV side at rated current', 'LV side at rated voltage', 'HV side at 5% voltage', 'LV side at rated current'],
        correctIndex: 1,
        explanation: 'OC test → LV side, rated V & f (HV open), gives iron loss Pi and R0, X0.'
      }
    ]
  },

  {
    slug: 'u5-transformers-losses-efficiency-regulation-parallel',
    lessonNumber: 5,
    title: 'Transformers: Efficiency, All-Day Efficiency, Voltage Regulation & Parallel Operation',
    tamilTitle: 'மின்மாற்றிகள்: செயல்திறன், நாள் முழு செயல்திறன், வோல்டேஜ் ஒழுங்குமுறை & இணை இயக்கம்',
    category: 'Transformers',
    durationMin: 8,
    pyqRefs: ['AE 2026 Q196', 'AE 2024 Q152'],
    keyFormula: 'x = \\sqrt{\\frac{P_i}{P_{cu,FL}}}, \\quad \\%\\text{VR} = \\%R\\cos\\phi \\pm \\%X\\sin\\phi',
    scenes: [
      {
        id: 'u5-l5-s1',
        title: 'Commercial Efficiency & Maximum Efficiency Load Fraction',
        animationType: 'transformer_efficiency_vr',
        animationProps: { mode: 'efficiency' },
        formulaLatex: '\\eta = \\frac{x S \\cos\\phi}{x S \\cos\\phi + P_i + x^2 P_{cu,FL}}, \\quad S_{\\max\\eta} = S_{FL}\\sqrt{\\frac{P_i}{P_{cu,FL}}}',
        keyPoints: [
          'Two loss families: Iron/Core loss Pi (constant at rated V, f) vs Copper loss x²·Pcu,FL (varies as load squared!).',
          'Maximum efficiency occurs when Variable Loss = Constant Loss ⇒ x² Pcu,FL = Pi ⇒ x = √(Pi / Pcu,FL).',
          'Max efficiency at a given load happens at UNITY Power Factor (cosφ = 1)!',
          'Power transformers (near full load all day) are designed with Pi ≈ Pcu,FL so peak η occurs near 90–100% load.'
        ],
        thanglishAudio:
          'Transformer efficiency topic la irundhu kandippa 1 to 2 numerical questions varum! Commercial efficiency formula: Output divided by Output plus Iron loss P i plus x square P cu FL. Inga x na load fraction. Maximum efficiency condition eppovum onnu dhaan: Variable copper loss equal to Constant iron loss! So x equal to square root of (P i divided by P cu FL). kVA at max efficiency S max eta = S FL into square root of (P i by P cu FL). Power factor pathi ketta: maximum efficiency eppovum UNITY power factor (cos phi = 1) la dhaan kidaikkum!',
        tamilCaption:
          'அதிகபட்ச செயல்திறன் நிபந்தனை: மாறும் செப்பு இழப்பு = நிலையான இரும்பு இழப்பு (x²Pcu,FL = Pi). Load fraction x = √(Pi/Pcu,FL), மேலும் Unity Power Factor (cosφ = 1)-ல் அதிகபட்ச செயல்திறன் கிடைக்கும்.',
        englishCaption:
          'Peak efficiency occurs when copper loss equals core loss: x = √(Pi/Pcu,FL), giving Smaxη = SFL√(Pi/Pcu,FL). For any fixed load kVA, efficiency peaks at unity power factor.',
        examTip: 'Trap alert: At half-load (x = 0.5), copper loss becomes (0.5)² = 1/4 of full-load copper loss, while iron loss stays unchanged!',
        durationSec: 26
      },
      {
        id: 'u5-l5-s2',
        title: 'All-Day (Energy) Efficiency (AE 2026 Q196)',
        animationType: 'transformer_allday',
        animationProps: {},
        formulaLatex: '\\eta_{\\text{all-day}} = \\frac{\\text{kWh Output in 24 hrs}}{\\text{kWh Output in 24 hrs} + 24 P_i + \\sum (t_k x_k^2 P_{cu,FL})}',
        keyPoints: [
          'Defined on 24-HOUR ENERGY basis (kWh), NOT instantaneous power (kW)!',
          'Distribution transformers stay energized 24 hours/day (core loss 24×Pi ALWAYS burns!) even when lightly loaded.',
          'Therefore distribution transformers are designed with LOW iron loss Pi so peak η occurs at 50–60% load!',
          'AE 2026 Q196: All-day efficiency depends on BOTH the AMOUNT of load AND the DURATION of each load over 24 hours.'
        ],
        thanglishAudio:
          'AE 2026 Q196 romba direct question: All-Day Efficiency! Distribution transformers 24 hours ON la irukkum — load irundhaalum illa naalum core loss P i 24 mani neramum nadakkum! Adhanala distribution transformer ah LOW iron loss design panni 50 to 60% load la max efficiency vara maari seivom. Formula: 24-hour kWh output divided by 24-hour kWh output + total 24-hour kWh losses! Crucial exam point (Q196): All-day efficiency rendu vishayathai poruthu maarum — AMOUNT of load and DURATION of load!',
        tamilCaption:
          'நாள் முழு செயல்திறன் (AE 2026 Q196): 24 மணி நேர ஆற்றல் (kWh) அடிப்படையில் கணக்கிடப்படுகிறது. Distribution மின்மாற்றிகளில் Pi குறைவாக வடிவமைக்கப்படும். இது சுமையின் அளவு (amount) மற்றும் நேரம் (duration) ஆகிய இரண்டையும் சார்ந்தது.',
        englishCaption:
          'All-day efficiency evaluates 24-hour energy ratio (kWh out / kWh in). Because distribution transformers burn core loss continuously for 24 h, they are built with low Pi for peak efficiency at 50–60% load. It depends on both the amount and duration of load (AE 2026 Q196).',
        examTip: 'Remember: Power tx → commercial η (peak ~90–100% load). Distribution tx → all-day η (low Pi, peak ~50–60% load).',
        durationSec: 26
      },
      {
        id: 'u5-l5-s3',
        title: 'Voltage Regulation: Zero VR & Maximum VR (Lag vs Lead)',
        animationType: 'transformer_efficiency_vr',
        animationProps: { mode: 'vr' },
        formulaLatex: '\\%\\text{VR} = \\%R\\cos\\phi + \\%X\\sin\\phi \\;(\\text{Lag}) \\quad | \\quad \\%R\\cos\\phi - \\%X\\sin\\phi \\;(\\text{Lead})',
        keyPoints: [
          'Lagging PF: (+) sign → VR is always positive (secondary voltage drops under load).',
          'Leading PF: (−) sign → VR can become ZERO or NEGATIVE (Ferranti-like terminal voltage rise!).',
          'Condition for MAXIMUM VR: occurs at LAGGING PF when tanφ = X/R (cosφ = R/Z). Value = √(%R² + %X²) = %Z!',
          'Condition for ZERO VR: occurs ONLY at LEADING PF when tanφ = R/X (cosφ = X/Z)!'
        ],
        thanglishAudio:
          'Voltage Regulation formula Super important: %VR equal to %R cos phi PLUS or MINUS %X sin phi! Lagging power factor na PLUS — voltage drop aagum, VR positive. Leading power factor na MINUS — voltage rise kooda aagalaam, VR zero or negative aagum! Renda super repeated shortcuts: Maximum VR eppona? LAGGING power factor la tan phi equal to X divided by R (cos phi = R/Z) — appo max VR value equal to %Z! Zero VR eppona? LEADING power factor la mattum dhaan possible — tan phi equal to R divided by X (cos phi = X/Z)!',
        tamilCaption:
          '%VR = %R cosφ ± %X sinφ (+ Lagging, − Leading). அதிகபட்ச VR: Lagging PF-ல் tanφ = X/R (cosφ = R/Z). பூஜ்ஜிய VR: Leading PF-ல் மட்டுமே, tanφ = R/X (cosφ = X/Z).',
        englishCaption:
          'Percentage voltage regulation is %R cosφ + %X sinφ for lagging PF and %R cosφ − %X sinφ for leading PF. Maximum VR hits %Z at lagging tanφ = X/R; zero VR happens only at leading tanφ = R/X.',
        examTip: 'Swap trick: Max VR (Lag) → cosφ = R/Z. Zero VR (Lead) → cosφ = X/Z. Easy to confuse — double check before bubbling!',
        durationSec: 27
      },
      {
        id: 'u5-l5-s4',
        title: 'Parallel Operation Conditions & Load Sharing',
        animationType: 'transformer_parallel',
        animationProps: {},
        formulaLatex: 'S_A = S \\cdot \\frac{Z_B}{Z_A + Z_B}, \\quad S_B = S \\cdot \\frac{Z_A}{Z_A + Z_B}',
        keyPoints: [
          'MUST-HAVE (Mandatory) conditions for 3φ parallel operation:',
          '1. Same polarity (wrong polarity → dead short circuit!).',
          '2. Same phase sequence (R-Y-B) and SAME vector group (0° phase displacement — e.g. Yd1 cannot parallel with Yd11!).',
          '3. Same voltage ratio (avoids circulating currents at no-load).',
          'DESIRABLE conditions: Equal p.u. impedance (proportional kVA load sharing) and equal X/R ratio (both operate at same PF).'
        ],
        thanglishAudio:
          'Rendu transformers parallel ah connect panna enna conditions venum? Three MUST conditions: One, SAME polarity — wrong polarity na direct dead short circuit! Two, SAME phase sequence and SAME vector group (zero phase displacement — Y d 1 um Y d 11 um parallel panna mudiyaadhu!). Three, SAME voltage ratio — illa na no-load la circulating current oodum. Desirable conditions: Equal per-unit impedance (appo dhaan kVA rating ku proportional-ah load share aagum!) and equal X by R ratio. Load sharing inversely proportional to impedance: S A = S into Z B by (Z A + Z B)!',
        tamilCaption:
          'இணை இயக்கத்திற்கு கட்டாயம் தேவை: 1. ஒரே polarity, 2. ஒரே phase sequence & vector group (0° வேறுபாடு), 3. ஒரே voltage ratio. சம p.u. impedance இருந்தால் kVA அளவிற்கு ஏற்ப சுமை பகிரப்படும்.',
        englishCaption:
          'Mandatory parallel conditions: identical polarity, identical phase sequence and vector group (zero phase shift), and equal voltage ratio. Equal per-unit impedance ensures load divides proportionally to kVA rating.',
        examTip: 'AE Trick: Equal %Z (per-unit) shares load proportionally to kVA; unequal %Z overloads the lower-impedance transformer first!',
        durationSec: 27
      },
      {
        id: 'u5-l5-s5',
        title: 'Solved Problem: kVA Load at Max Efficiency (AE 2024 Q152)',
        animationType: 'worked_example',
        animationProps: {
          title: 'kVA Load at Max Efficiency (AE 2024 Q152)',
          given: ['Rating SFL = 100 kVA', 'Iron Loss Pi = 900 W', 'Full-Load Cu Loss = 1600 W'],
          steps: [
            'Condition: x² · Pcu,FL = Pi',
            'x = √(900 / 1600) = √(9 / 16) = 3 / 4 = 0.75',
            'Smaxη = 0.75 × 100 kVA = 75 kVA',
            'Verify: (0.75)² × 1600 = 900 W = Pi ✓'
          ],
          answer: '75 kVA (at 75% Load)',
          note: 'Spot perfect squares for 5s solve!'
        },
        formulaLatex: 'S_{\\max\\eta} = 100 \\sqrt{\\frac{900}{1600}} = 100 \\times \\frac{3}{4} = 75\\text{ kVA}',
        keyPoints: [
          'Given: 100 kVA transformer with iron loss Pi = 900 W and full-load copper loss Pcu,FL = 1600 W.',
          'Load fraction at max efficiency: x = √(Pi / Pcu,FL) = √(900 / 1600) = √(9/16) = 3/4 = 0.75 (75% load).',
          'kVA at max efficiency: Smaxη = 0.75 × 100 = 75 kVA!',
          'Bonus: At 75 kVA, copper loss = (0.75)² × 1600 = 900 W = Pi (verified!).'
        ],
        thanglishAudio:
          'Solved problem (AE 2024 Q152 pattern): Oru 100 kVA transformer la iron loss 900 Watts, full-load copper loss 1600 Watts. Maximum efficiency endha kVA load la varum? Formula: S max eta = 100 into square root of (900 by 1600)! Root of 9 is 3, root of 16 is 4 — so x = 3/4 = 0.75! 100 into 0.75 = 75 kVA! Double check: 75% load la copper loss = 0.75 square into 1600 = 900 Watts = Iron loss. Answer locked!',
        tamilCaption:
          'கணக்கு (AE 2024 Q152): 100 kVA, Pi = 900 W, Pcu,FL = 1600 W. x = √(900/1600) = 3/4 = 0.75. அதிகபட்ச செயல்திறன் சுமை = 100 × 0.75 = 75 kVA.',
        englishCaption:
          'For a 100 kVA transformer with Pi = 900 W and Pcu,FL = 1600 W: x = √(900/1600) = 0.75, so maximum efficiency occurs at 0.75 × 100 = 75 kVA (where copper loss also equals 900 W).',
        examTip: 'Recognize Pythagorean/perfect-square ratios (900/1600 = 3/4, 400/1600 = 1/2) to solve in 5 seconds!',
        durationSec: 22
      }
    ],
    quiz: [
      {
        question: 'All-day efficiency of a distribution transformer depends primarily on (AE 2026 Q196):',
        options: ['Only iron loss', 'Both the amount and duration of load over 24 h', 'Only rated voltage', 'Only turns ratio'],
        correctIndex: 1,
        explanation: 'All-day efficiency integrates 24-hour energy output and losses, so both load magnitude and duration matter.'
      },
      {
        question: 'Zero voltage regulation in a transformer occurs only at:',
        options: ['Unity PF', 'Lagging PF where tanφ = X/R', 'Leading PF where tanφ = R/X', 'Zero PF lagging'],
        correctIndex: 2,
        explanation: '%VR = %R cosφ − %X sinφ = 0 ⇒ tanφ = R/X (cosφ = X/Z) at a LEADING power factor.'
      }
    ]
  },

  {
    slug: 'u5-three-phase-and-auto-transformers',
    lessonNumber: 6,
    title: '3-Phase Transformers, Vector Groups, Open-Delta, Scott & Autotransformer',
    tamilTitle: '3-Phase மின்மாற்றிகள், Vector Group, Open-Delta, Scott & ஆட்டோ டிரான்ஸ்ஃபார்மர்',
    category: 'Transformers',
    durationMin: 7,
    pyqRefs: ['AE 2026 Q199'],
    keyFormula: 'S_{V-V} = \\frac{S_{\\Delta-\\Delta}}{\\sqrt{3}} = 57.7\\%, \\quad S_{\\text{auto}} = \\frac{S_{2w}}{1 - K}',
    scenes: [
      {
        id: 'u5-l6-s1',
        title: '3-Phase Connections (Y-Y, Δ-Δ, Y-Δ, Δ-Y) & Vector Groups',
        animationType: 'three_phase_connections',
        animationProps: {},
        formulaLatex: '30^\\circ \\text{ Shift: } \\text{Yd1 } (-30^\\circ), \\; \\text{Yd11 } (+30^\\circ)',
        keyPoints: [
          'Δ–Y (Delta-Star): Standard GENERATOR STEP-UP transformer! Delta traps 3rd harmonic currents; Star gives neutral point for 3φ-4w & reduces HV insulation (Vph = VL/√3).',
          'Y–Δ (Star-Delta): Standard substation STEP-DOWN transformer.',
          'Vector Groups clock notation (each hour = 30°): Yy0, Dd0 (0°), Dd6, Yy6 (180°), Yd1 (−30° lag), Yd11 (+30° lead).',
          'Parallel groups: Units inside the same group (e.g., Yd1 with Dy1) CAN be paralleled; 0° with 30° CANNOT!'
        ],
        thanglishAudio:
          '3-phase transformer connections romba easy-ah nyabagam vachukkalaam: Power station STEP-UP ku Delta-Star (Delta-Y) use pannuvom — Delta 3rd harmonics ah trap pannum, Star neutral kudukkum, HV insulation save aagum! Substation STEP-DOWN ku Star-Delta (Y-Delta)! Clock notation la ovvoru hour-um 30 degrees: Y y 0 na zero degree shift, D d 6 na 180 degree, Y d 1 na minus 30 degree lag, Y d 11 na plus 30 degree lead! Mukkiyamaana rule: same vector group transformers mattum dhaan parallel panna mudiyum!',
        tamilCaption:
          'Step-up (ஜெனரேட்டர்): Δ-Y (Δ 3rd harmonics-ஐ தடுக்கும்; Y neutral தரும்). Step-down: Y-Δ. Clock notation: 1 மணி = 30° (Yd1 = −30°, Yd11 = +30°, Dd6 = 180°).',
        englishCaption:
          'Use Δ–Y for step-up transmission (delta circulates 3rd harmonics, star supplies neutral and lowers HV insulation) and Y–Δ for step-down. Vector-group numbers follow clock hours (30°/hour): Yd1 = −30°, Yd11 = +30°.',
        examTip: 'Remember Y–Y without tertiary delta suffers oscillating neutral & 3rd-harmonic voltage distortion!',
        durationSec: 25
      },
      {
        id: 'u5-l6-s2',
        title: 'Open-Delta (V–V) & Scott (T–T) Connections',
        animationType: 'scott_open_delta',
        animationProps: {},
        formulaLatex: '\\frac{S_{V-V}}{S_{\\Delta-\\Delta}} = \\frac{1}{\\sqrt{3}} = 57.7\\%, \\quad \\text{Utilization} = \\frac{\\sqrt{3}}{2} = 86.6\\%',
        keyPoints: [
          'Open-Delta (V–V): Uses only 2 single-phase transformers instead of 3 (emergency when 1 unit fails in Δ–Δ bank).',
          'V–V capacity = 1/√3 = 57.7% of full Δ–Δ bank capacity! (Even though 2/3 = 66.7% of iron/copper is left.)',
          'Each remaining transformer operates at 86.6% (√3/2) of its own rated capacity (power factor shifts by ±30°).',
          'Scott (T–T) Connection: Converts 3-phase to 2-phase (electric arc furnaces). Main transformer has 50% center tap; Teaser transformer has 86.6% (√3/2) turns!'
        ],
        thanglishAudio:
          'Super-repeated TNPSC numbers inga! Open-Delta (V-V) connection: 3 transformers irukkura Delta-Delta bank la oru unit fault aagi eduthutta meedhi rendu units ah V-V ah run pannalaam. Aana capacity 66.7% illa — 1 by root 3 = 57.7% mattum dhaan! And ovvoru unit-um 86.6% (root 3 by 2) utilization la dhaan work pannum! Next Scott (T-T) connection: 3-phase ah 2-phase ah maathum — electric furnaces ku use pannuvom. Main transformer la 50% center tap, Teaser transformer la 0.866 (86.6%) turns irukkum!',
        tamilCaption:
          'Open-Delta (V-V): Δ-Δ திறனில் 57.7% (1/√3) மட்டுமே கிடைக்கும்; ஒவ்வொரு யூனிட்டும் 86.6% திறனில் இயங்கும். Scott (T-T): 3φ → 2φ மாற்றம் (Main 50% tap, Teaser 86.6% turns).',
        englishCaption:
          'An open-delta (V–V) bank delivers 1/√3 = 57.7% of a full Δ–Δ bank’s kVA, utilizing each remaining unit at 86.6%. A Scott (T–T) connection converts 3φ to 2φ using a 50% tapped main unit and an 86.6%-turn teaser unit.',
        examTip: 'Two classic numbers to lock in memory: Open-Delta = 57.7% bank capacity (86.6% per unit). Scott Teaser = 86.6% turns.',
        durationSec: 26
      },
      {
        id: 'u5-l6-s3',
        title: 'Autotransformer: Conductive + Inductive Power & Cu Saving (AE 2026 Q199)',
        animationType: 'three_phase_auto_tx',
        animationProps: { mode: 'autotransformer' },
        formulaLatex: 'K = \\frac{V_L}{V_H} < 1, \\quad P_{\\text{cond}} = K P, \\quad P_{\\text{ind}} = (1-K)P, \\quad \\text{Cu saved} = K',
        keyPoints: [
          'Single continuous winding with a common tapped portion — transfers power BOTH CONDUCTIVELY (directly) and INDUCTIVELY (magnetically)!',
          'Voltage transformation ratio K = VL/VH < 1.',
          'Power transferred: Conductive = K × P; Inductive (transformed) = (1 − K) × P.',
          'kVA Rating gain: kVA_auto = kVA_2w / (1 − K). Copper saving = K (fraction) = K × 100%.',
          'Advantages (AE 2026 Q199): Higher kVA rating, higher efficiency, lower losses, smaller size, lower VR. DISADVANTAGE: NO electrical isolation (LV sees HV on open common winding!) + higher short-circuit current.'
        ],
        thanglishAudio:
          'AE 2026 Q199 hero topic: Autotransformer! Indha transformer la ore oru winding dhaan — primary and secondary electrically connected! Power transfer rendu vazhila nadakkum: Conductive power = K into P, Inductive power = (1 minus K) into P, inga K = V L by V H eppovum less than 1. Copper saving fraction = K! So K close to 1 irundha massive copper saving! kVA rating = kVA 2-winding divided by (1 minus K). Advantages: Higher kVA, higher efficiency, kammi size, kammi leakage reactance & VR! Ore oru periya disadvantage: NO ELECTRICAL ISOLATION between HV and LV, and high short-circuit current!',
        tamilCaption:
          'ஆட்டோ டிரான்ஸ்ஃபார்மர் (AE 2026 Q199): K = VL/VH < 1. நேரடி (Conductive) திறன் = KP; காந்த (Inductive) திறன் = (1−K)P. செம்பு சேமிப்பு = K. அதிக kVA & செயல்திறன்; ஆனால் மின் தனிமைப்படுத்தல் (Isolation) இல்லை!',
        englishCaption:
          'An autotransformer shares one winding (K = VL/VH < 1), transferring KP conductively and (1−K)P inductively. Copper savings equal K and rating increases by 1/(1−K), giving higher efficiency and lower VR—at the cost of losing electrical isolation.',
        examTip: 'Closer K is to 1 (e.g., 220/200 V), the BIGGER the kVA gain and copper savings! Never confuse K = VL/VH (<1) with 1/K.',
        durationSec: 28
      },
      {
        id: 'u5-l6-s4',
        title: 'Solved Problem: 2-Winding to Autotransformer Conversion',
        animationType: 'worked_example',
        animationProps: {
          title: '2-Winding → Autotransformer kVA Gain',
          given: ['20 kVA, 200 V / 20 V (2-winding)', 'Reconnected: 220 V / 200 V Auto'],
          steps: [
            'K = VL / VH = 200 / 220 = 10 / 11 ≈ 0.909',
            '1 − K = 1 − 10/11 = 1 / 11',
            'S_auto = S_2w / (1 − K) = 20 / (1/11) = 220 kVA',
            'Split: 200 kVA Conductive + 20 kVA Inductive'
          ],
          answer: 'S_auto = 220 kVA  |  Cu Saved = 90.9%',
          note: 'Inductive power never exceeds 20 kVA!'
        },
        formulaLatex: 'K = \\frac{200}{220} = 0.909, \\quad S_{\\text{auto}} = \\frac{20}{1 - 0.909} = 220\\text{ kVA}',
        keyPoints: [
          'Given: 20 kVA, 200 V / 20 V two-winding transformer reconnected as a 220 V / 200 V step-down autotransformer.',
          'Ratio K = VL / VH = 200 / 220 = 10/11 ≈ 0.9091.',
          '1 − K = 1/11 ≈ 0.0909.',
          'New kVA rating = S_2w / (1 − K) = 20 / (1/11) = 220 kVA! (Copper saved = 90.9%; Inductive power = 20 kVA, Conductive = 200 kVA!)'
        ],
        thanglishAudio:
          'Oru iconic solved example! 20 kVA, 200 by 20 Volt two-winding transformer ah 220 by 200 Volt autotransformer ah connect pannaa new kVA enna? K = V L by V H = 200 by 220 = 10 by 11! So (1 minus K) = 1 by 11! Formula: S auto = 20 divided by (1/11) = 220 kVA! Paathingala — 20 kVA unit ippo 220 kVA load edukkudhu! Inga inductive power just 20 kVA, conductive power direct-ah 200 kVA! And copper saving = 90.9%!',
        tamilCaption:
          'கணக்கு: 20 kVA (200/20 V) → 220/200 V ஆட்டோ. K = 200/220 = 10/11. 1−K = 1/11. புதிய திறன் = 20 / (1/11) = 220 kVA (Conductive: 200 kVA, Inductive: 20 kVA).',
        englishCaption:
          'Reconnecting a 20 kVA, 200/20 V two-winding unit as a 220/200 V autotransformer gives K = 10/11 and (1−K) = 1/11. Rating multiplies 11× to 220 kVA (200 kVA conductive + 20 kVA inductive).',
        examTip: 'Quick sanity check: Inductive power inside an autotransformer can NEVER exceed the original two-winding kVA rating (20 kVA)!',
        durationSec: 24
      }
    ],
    quiz: [
      {
        question: 'When one transformer is removed from a Δ–Δ bank (open-delta / V–V), the available bank capacity becomes:',
        options: ['66.7% of Δ–Δ', '57.7% (1/√3) of Δ–Δ', '86.6% of Δ–Δ', '50% of Δ–Δ'],
        correctIndex: 1,
        explanation: 'V–V bank capacity is 1/√3 = 57.7% of the Δ–Δ bank; each remaining transformer runs at 86.6% of its own rating.'
      },
      {
        question: 'Compared to a two-winding transformer of the same output, an autotransformer has (AE 2026 Q199):',
        options: ['Lower efficiency and electrical isolation', 'Higher kVA rating, higher efficiency, and NO electrical isolation', 'Higher copper requirement', 'Zero short-circuit current'],
        correctIndex: 1,
        explanation: 'Shared winding gives conductive transfer, huge Cu savings, higher kVA & efficiency, but eliminates electrical isolation.'
      }
    ]
  }
];
