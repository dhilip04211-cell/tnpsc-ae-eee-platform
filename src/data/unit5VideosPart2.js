// Unit V — Electrical Machines: Animated Video Lessons (Part 2: Induction, Synchronous & Special Machines, Lessons 7–11)
// Every concept, formula, test, characteristic, solved example & PYQ trap explained in Thanglish + Tamil + English.

export const UNIT5_VIDEOS_PART2 = [
  {
    slug: 'u5-induction-machines-rmf-equivalent-tests',
    lessonNumber: 7,
    title: '3-Phase Induction Motors: RMF, Slip, Power Flow, Torque-Slip & Tests',
    tamilTitle: '3-Phase இண்டக்ஷன் மோட்டார்: RMF, Slip, திறன் பாய்வு, டார்க்-ஸ்லிப் & சோதனைகள்',
    category: 'Induction Machines',
    durationMin: 9,
    pyqRefs: ['Core AE Concept'],
    keyFormula: 'N_s = \\frac{120 f}{P}, \\quad s = \\frac{N_s - N_r}{N_s}, \\quad P_g : P_{cu,r} : P_m = 1 : s : (1-s)',
    scenes: [
      {
        id: 'u5-l7-s1',
        title: 'Rotating Magnetic Field (RMF), Slip & Rotor Frequency',
        animationType: 'induction_rmf',
        animationProps: { mode: 'rmf' },
        formulaLatex: 'N_s = \\frac{120 f}{P}, \\quad s = \\frac{N_s - N_r}{N_s}, \\quad f_r = s f',
        keyPoints: [
          'Balanced 3φ supply through 120° spatially displaced stator windings creates a smooth constant-magnitude Rotating Magnetic Field of peak 1.5 Φm at synchronous speed Ns = 120f/P.',
          'Slip s = (Ns − Nr)/Ns. At standstill: s = 1 (fr = f). At synchronous speed: s = 0 (no relative cutting → zero induced EMF & zero torque!).',
          'Induced rotor current frequency fr = s·f (at rated slip ~2–5%, fr is only 1–2.5 Hz!).',
          'SUPER-TRAP: Relative speed between stator RMF and rotor RMF is ALWAYS ZERO (both rotate at Ns relative to stator)!'
        ],
        thanglishAudio:
          'Welcome to 3-Phase Induction Motors — the workhorse of industry! Stator la 120 degree space displacement la irukkura R, Y, B windings ku balanced 3-phase supply kudutha, constant magnitude 1.5 Phi m ulla Rotating Magnetic Field (RMF) create aagum! Idhu synchronous speed N s = 120 f divided by P la suthum. Rotor speed N r eppovum N s ah vida kammi — idhanala dhaan relative cutting irukku! Slip formula s = (N s minus N r) divided by N s. Rotor frequency f r = s into f! Super famous TNPSC trap: Stator RMF speed N s, rotor speed N r, aana ROTOR RMF speed relative to stator-um N s dhaan! So stator RMF kum rotor RMF kum relative speed eppovum ZERO!',
        tamilCaption:
          '120° இடைவெளி கொண்ட 3φ வைண்டிங் 1.5Φm அளவுள்ள RMF-ஐ Ns = 120f/P வேகத்தில் உருவாக்கும். Slip s = (Ns−Nr)/Ns; Rotor frequency fr = sf. ஸ்டேட்டர் RMF-க்கும் ரோட்டர் RMF-க்கும் இடையேயான சார்பு வேகம் எப்போதும் பூஜ்ஜியம் (0)!',
        englishCaption:
          'Balanced 3φ currents produce a 1.5Φm rotating magnetic field at Ns = 120f/P. Slip s = (Ns−Nr)/Ns sets rotor frequency fr = sf. Crucially, rotor RMF also moves at Ns relative to the stator, so relative speed between stator and rotor RMFs is ALWAYS zero.',
        examTip: 'Remember: Rotor speed vs stator = Nr; Rotor RMF vs rotor = sNs; Rotor RMF vs stator = Nr + sNs = Ns (relative speed = 0)!',
        durationSec: 29
      },
      {
        id: 'u5-l7-s2',
        title: 'Squirrel-Cage vs Slip-Ring & Power Flow Stages',
        animationType: 'induction_torque_slip',
        animationProps: { mode: 'power_flow' },
        formulaLatex: 'P_g : P_{cu,r} : P_m = 1 : s : (1 - s)',
        keyPoints: [
          'Squirrel-Cage Rotor: Short-circuited copper/aluminum bars via end-rings; rugged, cheap, no brushes. Bars are SKEWED to reduce magnetic hum, vibration, and cogging (magnetic locking)!',
          'Slip-Ring (Wound) Rotor: 3φ winding brought out via 3 slip rings & brushes → external resistor can be added for HIGH starting torque & smooth speed control.',
          'Golden Power Flow Ratio: Air-gap power Pg : Rotor copper loss Pcu,r : Gross mechanical power Pm = 1 : s : (1 − s).',
          'In the exact equivalent circuit, mechanical load is modeled by the variable fictitious resistance RL′ = R2′(1 − s)/s.'
        ],
        thanglishAudio:
          'Rendu rotor types: Squirrel-Cage la aluminum/copper bars end-rings oda short circuit aagi irukkum — no brushes, super rugged, cheap! Bars ah konjam cross-ah SKEW panniruppaanga — edhukku? Magnetic hum kuraikkavum, Cogging (magnetic locking) thadukkavum! Slip-Ring (Wound) rotor la external resistor add panni high starting torque edukkaalam. Next golden ratio: Air-gap power P g : Rotor copper loss P cu,r : Gross mechanical power P m = 1 : s : (1 minus s)! Equivalent circuit la mechanical load ah R L dash = R 2 dash into (1 minus s) divided by s nu represent pannuvom.',
        tamilCaption:
          'Squirrel-cage: உறுதியானது; Bars-ஐ சாய்வாக (Skew) அமைத்தால் cogging மற்றும் hum குறையும். Slip-ring: வெளிப்புற ரெசிஸ்டர் சேர்த்து அதிக ஆரம்ப டார்க் பெறலாம். திறன் விகிதம்: Pg : Pcu,r : Pm = 1 : s : (1 − s).',
        englishCaption:
          'Squirrel-cage rotors skew bars to prevent magnetic locking (cogging) and hum; slip-ring rotors allow external resistance for high starting torque. Power divides as Pg : Pcu,r : Pm = 1 : s : (1 − s), with load resistance RL′ = R2′(1−s)/s.',
        examTip: 'Quick exam trick: If air-gap power Pg = 20 kW and s = 4%, rotor copper loss = 0.04 × 20 kW = 800 W instantly!',
        durationSec: 27
      },
      {
        id: 'u5-l7-s3',
        title: 'Torque-Slip Characteristic, Max Torque & Rotor Resistance',
        animationType: 'induction_torque_slip',
        animationProps: { mode: 'torque_slip' },
        formulaLatex: 'T_{\\max} \\approx \\frac{3 V_{ph}^2}{2 \\omega_s X_{eq}}, \\quad s_m \\approx \\frac{R_2\'}{X_{eq}}',
        keyPoints: [
          'Torque is proportional to SUPPLY VOLTAGE SQUARED: T ∝ V²! (10% voltage drop drops torque by ~19%!).',
          'Low-slip (stable operating) region (s ≈ 0–5%): T ∝ s (linear, almost straight line). High-slip (unstable) region: T ∝ 1/s (hyperbolic).',
          'Maximum (Pull-Out / Breakdown) Torque Tmax is INDEPENDENT of rotor resistance R2′!',
          'Slip at maximum torque sm ≈ R2′/Xeq IS proportional to R2′ → adding R2 shifts the peak toward s = 1! Starting torque equals max torque when R2′ = Xeq.'
        ],
        thanglishAudio:
          'Idhu Electric Machines la MOST IMPORTANT curve: Torque-Slip Characteristic! Starting torque and running torque renduமே voltage SQUARE ku proportional: T proportional to V square! Normal running low-slip region la T proportional to s (straight line, stable!). High-slip region la T proportional to 1 by s (unstable!). Maximum (Pull-out / Breakdown) Torque T max formula paaru: rotor resistance R 2 adhula illave illa! So T max is INDEPENDENT of R 2! Aana max torque varra slip s m = R 2 dash divided by X eq — R 2 add panna peak left-side s = 1 pakkam shift aagum, starting torque increase aagum! R 2 dash equal to X eq na Starting Torque = Maximum Torque!',
        tamilCaption:
          'டார்க் T ∝ V². குறைந்த slip-ல் T ∝ s (நிலையான பகுதி); அதிக slip-ல் T ∝ 1/s. அதிகபட்ச டார்க் (Tmax) ரோட்டர் ரெசிஸ்டன்ஸ் R2-ஐ சாராது! ஆனால் sm = R2′/Xeq என்பதால் R2 கூட்டினால் sm அதிகரிக்கும்; R2′ = Xeq எனில் Tst = Tmax.',
        englishCaption:
          'Torque scales as V². It rises linearly at low slip (T ∝ s, stable) and falls as 1/s at high slip. Breakdown torque Tmax is independent of R2′, while sm ≈ R2′/Xeq shifts left toward s = 1 as R2 increases; Tst = Tmax when R2′ = Xeq.',
        examTip: 'Classic PYQ: Adding external rotor resistance INCREASES starting torque and sm, while leaving Tmax COMPLETELY UNCHANGED!',
        durationSec: 29
      },
      {
        id: 'u5-l7-s4',
        title: 'Crawling, Cogging & IM Tests (No-Load & Blocked-Rotor)',
        animationType: 'induction_torque_slip',
        animationProps: { mode: 'crawling' },
        formulaLatex: 'N_{\\text{crawl}} \\approx \\frac{N_s}{7} \\text{ (7th Space Harmonic)}',
        keyPoints: [
          'Crawling: Tendency of squirrel-cage motor to run stably at a very low speed ~Ns/7 (1/7th of sync speed) due to the 7th space harmonic (5th harmonic rotates backward → braking; 7th forward → dip!).',
          'Cogging (Magnetic Locking): Rotor refuses to start when stator slots = rotor slots (or integral multiples). Prevented by unequal slots and skewed rotor bars!',
          'No-Load Test (equivalent to Transformer OC test): Rated V, f at no-load → finds core + friction/windage losses & R0, X0.',
          'Blocked-Rotor Test (equivalent to Transformer SC test): Rotor locked (s = 1), reduced V at rated I → finds total copper loss & Req, Xeq.'
        ],
        thanglishAudio:
          'Rendu super favorite TNPSC short questions: Crawling and Cogging! Crawling na squirrel-cage motor full speed ku pogaama N s divided by 7 la slow-ah oduradhu — idhukku kaaranam 7th SPACE HARMONIC! (5th harmonic backward-ah suthum, 7th harmonic forward-ah suthu dip create pannum). Cogging na stator slots-um rotor slots-um equal-ah irundha magnetic locking aagi motor start-eh aagadhu! Unequal slots and skewed rotor bars idha prevent pannum! IM Tests: No-Load test = Transformer OC test (iron + mechanical loss). Blocked-Rotor test = Transformer SC test (copper loss, Req, Xeq, rotor locked s = 1)!',
        tamilCaption:
          'Crawling: 7வது இட-ஹார்மோனிக் (7th space harmonic) காரணமாக Ns/7 வேகத்தில் ஓடுதல். Cogging: Stator, Rotor slots சமமாக இருப்பதால் காந்தப் பூட்டு ஏற்பட்டு தொடங்காமல் இருத்தல். No-load ≈ OC test; Blocked-rotor ≈ SC test.',
        englishCaption:
          'Crawling (running sluggishly at Ns/7) is caused by the 7th space harmonic. Cogging (magnetic locking at standstill) happens when stator and rotor slot counts match and is prevented by skewing bars. No-load mirrors OC test; blocked-rotor mirrors SC test.',
        examTip: 'Lock both numbers: Crawling = 7th space harmonic (Ns/7). Cogging = equal stator/rotor slots (fixed by skewing).',
        durationSec: 27
      },
      {
        id: 'u5-l7-s4b',
        title: 'No-Load, Blocked-Rotor Tests & Circle Diagram',
        animationType: 'induction_circle_tests',
        animationProps: {},
        formulaLatex: 'I_0 \\text{ (No-Load, } s\\approx 0\\text{)} \\quad | \\quad I_{sc} \\text{ (Blocked-Rotor, } s=1\\text{)}',
        keyPoints: [
          'No-Load Test (equivalent to Transformer OC test): Rated V & f at no-load → measures iron + friction/windage losses and magnetizing branch (R0, X0).',
          'Blocked-Rotor Test (equivalent to Transformer SC test): Rotor locked (s = 1), reduced V at rated I → measures full-load copper loss and Req, Xeq.',
          'Circle Diagram: Graphical plot constructed from No-Load point (I0) and Blocked-Rotor point (Isc) to predict efficiency, PF, slip, output power & Tmax!'
        ],
        thanglishAudio:
          'Syllabus la thaniya mention pannirukka Circle Diagram and IM Tests! No-load test transformer OC test maari — iron loss plus friction windage loss, R 0, X 0 find pannum. Blocked-rotor test transformer SC test maari — rotor locked, s equal to 1 — copper loss, R eq, X eq find pannum! Indha rendu test points I 0 and I sc ah vechu varaiyura Circle Diagram moolama endha load layum motor efficiency, power factor, output power and max torque easily read pannalaam!',
        tamilCaption:
          'இண்டக்ஷன் மோட்டார் சோதனைகள் மற்றும் Circle Diagram: No-load சோதனை (OC போல) இரும்பு மற்றும் உராய்வு இழப்புகளையும், Blocked-rotor சோதனை (SC போல) செப்பு இழப்புகளையும் கண்டறியும். இவ்விரு புள்ளிகளைக் கொண்டு வரையப்படும் Circle Diagram மூலம் Tmax, செயல்திறன், மற்றும் PF ஆகியவற்றை அறியலாம்.',
        englishCaption:
          'The no-load test captures core plus mechanical losses (R0, X0), while the blocked-rotor test (s = 1) captures copper loss and Req, Xeq. Together they construct the circle diagram for predicting performance and Tmax.',
        examTip: 'Remember: Blocked-rotor test is equivalent to s = 1 (short-circuited transformer secondary).',
        durationSec: 25
      },
      {
        id: 'u5-l7-s5',
        title: 'Solved Problem: Slip, Rotor Frequency & Rotor Copper Loss',
        animationType: 'worked_example',
        animationProps: {
          title: '3φ Induction Motor Slip, fr & Rotor Cu Loss',
          given: ['P = 4, f = 50 Hz', 'Nr = 1440 rpm', 'Air-gap Power Pg = 20 kW'],
          steps: [
            'Ns = 120f / P = 120 × 50 / 4 = 1500 rpm',
            'Slip s = (1500 − 1440) / 1500 = 0.04 (4%)',
            'Rotor freq fr = s × f = 0.04 × 50 = 2 Hz',
            'Pcu,r = s × Pg = 0.04 × 20,000 = 800 W'
          ],
          answer: 's = 4%  |  fr = 2 Hz  |  Pcu,r = 800 W',
          note: 'Gross Mech Power Pm = 19.2 kW'
        },
        formulaLatex: 'N_s = 1500,\\; s = 0.04,\\; f_r = 2\\text{ Hz},\\; P_{cu,r} = 0.04 \\times 20000 = 800\\text{ W}',
        keyPoints: [
          'Given: 4-pole, 50 Hz, 3φ induction motor runs at Nr = 1440 rpm with air-gap power Pg = 20 kW.',
          'Step 1: Ns = 120 × 50 / 4 = 1500 rpm.',
          'Step 2: Slip s = (1500 − 1440) / 1500 = 60 / 1500 = 0.04 (4%).',
          'Step 3: Rotor frequency fr = s × f = 0.04 × 50 = 2 Hz.',
          'Step 4: Rotor copper loss Pcu,r = s × Pg = 0.04 × 20,000 = 800 W! Gross mechanical power Pm = (1−0.04)×20,000 = 19.2 kW.'
        ],
        thanglishAudio:
          'Oru 30-second numerical solved problem: 4-pole, 50 Hz IM running at 1440 RPM, air-gap power 20 kW. Slip, rotor frequency, and rotor copper loss enna? Step 1: N s = 120 into 50 divided by 4 = 1500 RPM. Step 2: Slip s = (1500 minus 1440) divided by 1500 = 0.04 (4%). Step 3: Rotor frequency f r = 0.04 into 50 = 2 Hertz! Step 4: Rotor copper loss P cu,r = s into P g = 0.04 into 20,000 = 800 Watts! Gross mechanical power P m = 20,000 minus 800 = 19.2 kW!',
        tamilCaption:
          'கணக்கு: 4-pole, 50 Hz, Nr = 1440 rpm, Pg = 20 kW. Ns = 1500 rpm. s = 60/1500 = 0.04 (4%). fr = 0.04 × 50 = 2 Hz. Pcu,r = 0.04 × 20,000 = 800 W.',
        englishCaption:
          'For a 4-pole, 50 Hz motor at 1440 rpm with Pg = 20 kW: Ns = 1500 rpm, s = 0.04 (4%), fr = 2 Hz, rotor copper loss Pcu,r = 800 W, and gross mechanical power Pm = 19.2 kW.',
        examTip: 'Always double check whether the problem gives shaft output Pm or air-gap power Pg: Pcu,r = s·Pg = [s/(1−s)]·Pm!',
        durationSec: 23
      }
    ],
    quiz: [
      {
        question: 'In a 3-phase induction motor, the relative speed between the stator RMF and the rotor RMF is:',
        options: ['sNs', 'Ns − Nr', 'Zero', '2Ns'],
        correctIndex: 2,
        explanation: 'Both stator RMF and rotor RMF rotate at synchronous speed Ns with respect to the stator, so their relative speed is ALWAYS zero.'
      },
      {
        question: 'Crawling in a 3-phase squirrel-cage induction motor near Ns/7 is caused by:',
        options: ['Low supply voltage', '7th space harmonic', 'Equal stator and rotor slots', 'Broken rotor end-ring'],
        correctIndex: 1,
        explanation: 'The 7th space harmonic creates a forward-rotating dip near Ns/7. Cogging (not crawling) is caused by equal stator/rotor slots.'
      }
    ]
  },

  {
    slug: 'u5-induction-machines-starting-speed-braking',
    lessonNumber: 8,
    title: 'Induction Motors: Starters (DOL, Star-Delta, Auto), Speed Control & Braking',
    tamilTitle: 'இண்டக்ஷன் மோட்டார்: ஸ்டார்ட்டர்கள், வேகக் கட்டுப்பாடு & பிரேக்கிங்',
    category: 'Induction Machines',
    durationMin: 7,
    pyqRefs: ['Core AE Concept'],
    keyFormula: '\\frac{T_{st}}{T_{FL}} = \\left(\\frac{I_{st}}{I_{FL}}\\right)^2 s_{FL}, \\quad \\text{Y-}\\Delta: \\frac{1}{3} I_{\\text{DOL}},\\; \\frac{1}{3} T_{\\text{DOL}}',
    scenes: [
      {
        id: 'u5-l8-s1',
        title: 'Induction Motor Starters: DOL, Stator R, Auto & Star-Delta',
        animationType: 'induction_starters',
        animationProps: { mode: 'starters' },
        formulaLatex: '\\text{Auto/Y-}\\Delta: I_{\\text{line}} = x^2 I_{sc},\\; T_{st} = x^2 T_{\\text{DOL}} \\quad | \\quad \\text{Y-}\\Delta \\Rightarrow x = \\frac{1}{\\sqrt{3}}',
        keyPoints: [
          'DOL (Direct-On-Line): Full V applied → I_st = 5–8× I_FL. Used only for small motors (< 5 HP / 3.7 kW).',
          'Stator Resistor Starter: Voltage reduced to xV → line current = x·I_sc, torque = x²·T_DOL (poor efficiency & current-to-torque ratio!).',
          'Autotransformer Starter (tapping x): Line current = x²·I_sc AND torque = x²·T_DOL! BEST reduced-voltage starter for large cage motors.',
          'Star-Delta (Y–Δ) Starter: Equivalent to autotransformer with x = 1/√3! Gives EXACTLY 1/3 line current AND 1/3 starting torque of DOL. Needs 6 stator terminals brought out (normally Δ-running motor)!'
        ],
        thanglishAudio:
          'Induction motor starters comparison chart idhu — 100% exam gold! DOL starter small motors below 5 HP ku mattum, ஏன்னா starting current 5 to 8 times irukkum! Stator Resistor starter la voltage x V aana current x I sc, aana torque x SQUARE T DOL — torque romba drop aagum! Autotransformer starter la tap x na line current x SQUARE I sc, torque-um x SQUARE T DOL — massive advantage! Star-Delta starter oru special autotransformer with x = 1 by root 3! Adhanala line current EXACTLY 1/3 of DOL, starting torque-um EXACTLY 1/3 of DOL! Condition: motor normally Delta la run aaganum, 6 terminals veliya irukkanum! Slip-ring motor ku mattum Rotor Resistance starter use pannuvom.',
        tamilCaption:
          'DOL (<5 HP): முழு Isc. Stator Resistor: I = x·Isc, T = x²·TDOL. Autotransformer (tap x): I = x²·Isc, T = x²·TDOL (சிறந்தது). Star-Delta (x=1/√3): I = 1/3, T = 1/3 (6 முனைகள் தேவை).',
        englishCaption:
          'DOL suits motors under 5 HP. Stator-resistor starting gives I = x·Isc and T = x²·TDOL. Autotransformer starting drops both line current and torque by x². Star-delta matches x = 1/√3, yielding exactly 1/3 line current and 1/3 torque (requires 6 terminals).',
        examTip: 'Classic comparison trap: For the same tap x, Autotransformer draws LESS line current (x²Isc) than Stator Resistor (xIsc) for the exact same starting torque!',
        durationSec: 29
      },
      {
        id: 'u5-l8-s2',
        title: 'Speed Control: V/f Control, Pole Changing, Kramer & Scherbius',
        animationType: 'induction_speed_control',
        animationProps: {},
        formulaLatex: 'N_s = \\frac{120 f}{P}, \\quad \\frac{V}{f} = \\text{const} \\implies \\Phi_m \\approx \\text{const}',
        keyPoints: [
          'Stator Voltage Control: T ∝ V²; used for fan/pump loads (torque ∝ speed²). Narrow speed range, high slip loss.',
          'V/f (Constant Flux) Control via VFD Inverter: Below base speed keep V/f constant → CONSTANT TORQUE drive! Above base speed hold V rated and raise f → CONSTANT POWER drive!',
          'Pole Changing (Dahlander winding): Stator-side stepped speeds (e.g., 4/8 poles) for cage motors.',
          'Slip-Power Recovery (slip-ring motors ONLY): Kramer drive → SUB-synchronous speed control. Scherbius drive → BOTH SUB- and SUPER-synchronous speeds!'
        ],
        thanglishAudio:
          'Induction motor speed control methods: Fan/Pump ku Stator Voltage control (simple, torque proportional to V square). Modern VFD drives use Constant V by f control! Below base frequency V by f constant-ah vacha flux constant — Constant Torque drive! Above base frequency V rated la fix panni f mattum kootina — Constant Power drive! Pole changing squirrel-cage motor ku discrete step speeds kudukkum. Slip-ring motors la slip energy waste pannaama recover pannuvom: Kramer Drive SUB-synchronous speed ku; Scherbius Drive BOTH SUB and SUPER-synchronous speed ku!',
        tamilCaption:
          'Constant V/f (VFD): அடிப்படை வேகத்திற்கு கீழ் Constant Torque; மேல் Constant Power. Pole changing: படிநிலை வேகம். Kramer drive: Sub-sync மட்டுமே. Scherbius drive: Sub & Super-sync இரண்டும்.',
        englishCaption:
          'Constant V/f inverter control provides constant torque below base speed and constant power above it. Pole changing offers discrete speeds on cage motors. Kramer recovers slip power below Ns; Scherbius operates both below and above Ns.',
        examTip: 'Remember S-S: Scherbius = Sub AND Super-synchronous speed. Kramer = Sub-synchronous only!',
        durationSec: 26
      },
      {
        id: 'u5-l8-s3',
        title: 'Braking of 3φ Induction Motors: Regenerative, Plugging & DC Dynamic',
        animationType: 'induction_braking_modes',
        animationProps: {},
        formulaLatex: '\\text{Regen: } N_r > N_s \\;(s < 0) \\quad | \\quad \\text{Plugging: } s\' = 2 - s \\approx 2',
        keyPoints: [
          'Regenerative Braking: Occurs automatically when rotor runs FASTER than synchronous speed (Nr > Ns ⇒ slip s < 0)! Motor becomes an induction generator feeding power back to the grid.',
          'Plugging (Reverse-Sequence Braking): Simply interchange ANY TWO stator supply phases while running! Field reverses → new slip s′ = 2 − s ≈ 2 → huge braking torque & rotor frequency ≈ 2f (rotor copper loss = 3× KE!).',
          'DC Dynamic Braking: Disconnect AC, inject DC into two stator phases → stationary magnetic field induces braking currents in spinning rotor; smooth, zero reversal risk.'
        ],
        thanglishAudio:
          '3-phase Induction Motor braking moonu vagai: First, Regenerative Braking — rotor speed synchronous speed ah vida adhigama poogum bodhu (N r greater than N s, so slip s NEGATIVE!), motor induction generator ah maari power ah grid ku thirumbi anuppum! Second, Plugging — running motor la yedhaavadhu RENDU stator phases ah swap pannanum! RMF reverse aagi new slip s dash = 2 minus s ≈ 2 aagidum! Romba high braking torque and heat loss — rotor copper loss 3 times kinetic energy! Third, DC Dynamic Braking — AC cut panni rendu stator terminals ku DC kuduppom; stationary field create aagi smooth-ah stop pannum.',
        tamilCaption:
          'Regenerative: Nr > Ns (s < 0), மின்சாரம் கிரிட்டுக்கு திரும்பும். Plugging: ஏதேனும் 2 ஸ்டேட்டர் phase-களை மாற்றினால் s′ = 2−s ≈ 2 ஆகி வேகமாக நிற்கும். DC Dynamic: DC மின்னோட்டம் செலுத்தி மென்மையாக நிறுத்துதல்.',
        englishCaption:
          'Regenerative braking happens above synchronous speed (s < 0). Plugging swaps any two stator leads so s′ = 2 − s ≈ 2, giving strong braking with heavy loss. DC dynamic braking injects DC into the stator for smooth stopping without reversal.',
        examTip: 'Plugging slip trap: s′ = 2 − s (NOT 1 + s!). For normal running s ≈ 0.04, plugging slip s′ = 1.96 ≈ 2!',
        durationSec: 26
      },
      {
        id: 'u5-l8-s4',
        title: 'Solved Problem: Star-Delta Starting Torque Ratio',
        animationType: 'worked_example',
        animationProps: {
          title: 'Star-Delta Starting Torque Ratio',
          given: ['DOL Ist = 5 × IFL', 'Full-load slip sFL = 4% = 0.04', 'Starter: Star-Delta (1/3)'],
          steps: [
            'DOL Ratio: Tst,DOL / TFL = (Ist / IFL)² × sFL',
            'Plug in: (5)² × 0.04 = 25 × 0.04 = 1.0',
            'Star-Delta factor: x² = (1 / √3)² = 1 / 3',
            'Tst,Y-Δ / TFL = 1.0 × (1/3) = 0.333'
          ],
          answer: '0.333 × TFL  (33.3% of Full-Load Torque)',
          note: 'Both I_line and Tst drop to 1/3 of DOL'
        },
        formulaLatex: '\\frac{T_{st,\\text{DOL}}}{T_{FL}} = (5)^2 (0.04) = 1.0 \\implies \\frac{T_{st,Y-\\Delta}}{T_{FL}} = \\frac{1}{3} = 0.333',
        keyPoints: [
          'Given: 3φ IM has DOL starting current Ist = 5 × IFL and full-load slip sFL = 4% (0.04).',
          'Step 1 (DOL torque ratio): Tst,DOL / TFL = (Ist / IFL)² × sFL = 5² × 0.04 = 25 × 0.04 = 1.0 × TFL.',
          'Step 2 (Star-Delta starter): Reduces starting torque to exactly 1/3 of DOL!',
          'Therefore Tst,Y-Δ = 1.0 / 3 = 0.333 × TFL (33.3% of full-load torque)!'
        ],
        thanglishAudio:
          'Super-classic TNPSC numerical! Oru 3-phase induction motor oda DOL starting current 5 times full-load current, full-load slip 4%. Star-Delta starter use panna starting torque ratio enna? Step 1: Formula T st by T FL = (I st by I FL) whole square into s FL! Plug in: 5 square into 0.04 = 25 into 0.04 = 1.0 T FL! Step 2: Star-Delta starter starting torque ah 1/3 ah kuraikkum! So T st (Y-Delta) = 1/3 of 1.0 T FL = 0.333 T FL!',
        tamilCaption:
          'கணக்கு: Ist = 5·IFL, sFL = 0.04. DOL டார்க்: Tst/TFL = 5² × 0.04 = 1.0. Star-Delta டார்க் = 1/3 × 1.0 = 0.333 TFL (33.3%).',
        englishCaption:
          'With Ist/IFL = 5 and sFL = 0.04, DOL starting torque is 5² × 0.04 = 1.0 TFL. A star-delta starter cuts this to 1/3, giving Tst = 0.333 TFL.',
        examTip: 'Memorize: Tst/TFL = (Ist/IFL)²·sFL for DOL, then multiply by x² (where x² = 1/3 for Star-Delta).',
        durationSec: 21
      }
    ],
    quiz: [
      {
        question: 'A star-delta starter reduces both line starting current and starting torque of a 3φ IM to what fraction of DOL?',
        options: ['1/√3', '1/2', '1/3', '1/4'],
        correctIndex: 2,
        explanation: 'Star-delta acts like an autotransformer with tap x = 1/√3, so x² = 1/3 for both line current and starting torque.'
      },
      {
        question: 'Which induction motor slip-power recovery drive provides both sub-synchronous and super-synchronous speed control?',
        options: ['Kramer drive', 'Scherbius drive', 'DOL drive', 'Star-delta drive'],
        correctIndex: 1,
        explanation: 'Scherbius provides bidirectional slip-power flow (sub + super-synchronous). Kramer is sub-synchronous only.'
      }
    ]
  },

  {
    slug: 'u5-single-phase-and-special-induction-motors',
    lessonNumber: 9,
    title: 'Single-Phase Motors, LIM, Hysteresis, Reluctance & Universal Motors',
    tamilTitle: 'ஒற்றை-பேஸ் மோட்டார்கள், LIM, Hysteresis, Reluctance & Universal மோட்டார்',
    category: 'Induction Machines',
    durationMin: 7,
    pyqRefs: ['AE 2024 Q147'],
    keyFormula: 's_b = 2 - s, \\quad v_s = 2\\tau_p f, \\quad T_{\\text{rel}} \\propto \\left(\\frac{1}{X_q} - \\frac{1}{X_d}\\right)\\sin 2\\delta',
    scenes: [
      {
        id: 'u5-l9-s1',
        title: 'Double Revolving Field Theory (Why 1φ IM is NOT Self-Starting)',
        animationType: 'single_phase_special',
        animationProps: { mode: 'double_field' },
        formulaLatex: '\\Phi_{\\text{pulsating}} = \\frac{\\Phi_m}{2}\\text{ (forward, } s\\text{)} + \\frac{\\Phi_m}{2}\\text{ (backward, } 2 - s\\text{)}',
        keyPoints: [
          'A single-phase winding produces a PULSATING field, NOT a rotating field!',
          'Double Revolving Field Theory splits it into TWO equal counter-rotating fields (each Φm/2) at +Ns and −Ns.',
          'Forward slip = s; Backward slip = 2 − s. At standstill (s = 1): both slips = 1 → Tf = Tb → NET STARTING TORQUE = ZERO!',
          'Once nudged in either direction, one torque wins and motor accelerates in that direction!'
        ],
        thanglishAudio:
          'Single-phase induction motor ஏன் self-starting illa? Double Revolving Field Theory azhaga explain pannudhu! Single-phase pulsating magnetic field ah rendu equal counter-rotating fields (each Phi m by 2) ah pirikkalaam — onnu forward (+Ns), onnu backward (-Ns). Forward slip s na backward slip eppovum (2 minus s)! Standstill la s equal to 1, so forward slip-um 1, backward slip-um 1 — equal and opposite torques cancel aagi NET STARTING TORQUE ZERO! Oru pakkam konjam push panna antha side torque win aagi run aagum — adha automatic-ah panna dhaan auxiliary winding vaippom!',
        tamilCaption:
          'ஒற்றை-பேஸ் சுருள் துடிக்கும் (pulsating) காந்தப் புலத்தை உருவாக்கும். Double Revolving Field: இரு சம எதிர் புலங்கள் (Φm/2). சறுக்கல்: sf = s, sb = 2−s. தொடக்கத்தில் (s=1) இரு டார்க்கும் சமம் ⇒ நிகர டார்க் = 0.',
        englishCaption:
          'A pulsating 1φ field decomposes into two Φm/2 counter-rotating fields with slips s and 2 − s. At standstill (s = 1), equal opposite torques cancel to zero, so an auxiliary starting phase is mandatory.',
        examTip: 'Remember: Even during normal running (s = 0.04), backward slip is 2 − 0.04 = 1.96, which adds small losses and slight 2f torque pulsation.',
        durationSec: 26
      },
      {
        id: 'u5-l9-s2',
        title: 'Starting Types: Split-Phase, Capacitor, Shaded-Pole & Universal',
        animationType: 'single_phase_types',
        animationProps: {},
        formulaLatex: '\\text{Shaded-Pole rotation: Unshaded } \\to \\text{ Shaded region}',
        keyPoints: [
          'Split-Phase (Resistance-start): High-R auxiliary winding + centrifugal switch opens at ~75% Ns. Low starting torque (blowers, washing machines).',
          'Capacitor-Start: Electrolytic cap + centrifugal switch → ~90° phase shift, HUGE starting torque (300–400% TFL! Compressors, pumps).',
          'PSC (Permanent-Split Capacitor): No switch, ceiling fans! 2-Value Cap: Best starting AND running PF/efficiency.',
          'Shaded-Pole Motor: Fixed copper shading ring lags flux → rotor ALWAYS turns from UNSHADED → SHADED part! Cannot reverse easily; cheap low-power toys/fans.',
          'Universal Motor: Series commutator motor runs on BOTH AC & DC at high speed (up to 15,000 rpm — mixers, drills, vacuum cleaners!).'
        ],
        thanglishAudio:
          'Oru rapid-fire tour of single-phase motors! Split-Phase: auxiliary winding resistance high, 75% speed la centrifugal switch open aagum. Capacitor-Start: massive 300 to 400% starting torque — refrigerators, air compressors ku! PSC (Permanent Split Cap): centrifugal switch eh illa — namma veettu CEILING FAN! Shaded-Pole motor: romba famous question — rotation direction eppovum UNSHADED pole side la irundhu SHADED ring side ku dhaan! Direction easily reverse panna mudiyaadhu! Universal motor: AC and DC rendu layum work aagum, very high speed (mixies, hand drills, vacuum cleaners)!',
        tamilCaption:
          'Split-phase: ~75% Ns-ல் switch திறக்கும். Cap-start: 300–400% ஆரம்ப டார்க். PSC: Ceiling fan. Shaded-pole: Unshaded → Shaded திசையில் மட்டுமே சுழலும். Universal motor: AC & DC இரண்டிலும் இயங்கும் (Mixie, Drill).',
        englishCaption:
          'Split-phase drops start winding via a 75% centrifugal switch; capacitor-start yields 300–400% torque; PSC powers ceiling fans silently. Shaded-pole always turns unshaded → shaded. Universal motors run on both AC and DC at very high speeds.',
        examTip: 'Ceiling fan = Permanent Split Capacitor (PSC). Shaded-pole rotation = Unshaded → Shaded. High-speed mixer = Universal motor.',
        durationSec: 28
      },
      {
        id: 'u5-l9-s3',
        title: 'LIM, Hysteresis Motor (AE 2024 Q147) & Reluctance Motor',
        animationType: 'special_motors_trio',
        animationProps: {},
        formulaLatex: 'v_s = 2 \\tau_p f \\;(\\text{LIM}) \\quad | \\quad T_{\\text{rel}} \\propto \\left(\\frac{1}{X_q} - \\frac{1}{X_d}\\right)\\sin 2\\delta',
        keyPoints: [
          'Linear Induction Motor (LIM): Unrolled flat stator + conductive sheet rotor. Linear sync velocity vs = 2·τp·f (τp = pole pitch). Suffers END EFFECT (flux distortion at entry/exit edges). Used in Maglev trains & conveyors.',
          'Hysteresis Motor (AE 2024 Q147): Smooth, UNSLOTTED cylindrical rotor of high-retentivity hard/chrome steel (NO winding, NO teeth!). Runs SILENTLY at exact SYNCHRONOUS speed — ideal for record players, tape drives, electric clocks, timing devices!',
          'Reluctance Motor: Salient-pole slotted squirrel-cage rotor with NO DC excitation. Reluctance torque ∝ sin(2δ) → peak at δ = 45°! Synchronizes automatically for constant-speed timers & textile drives.'
        ],
        thanglishAudio:
          'Special motors section — AE 2024 Q147 direct hit! First, Linear Induction Motor (LIM): standard induction motor ah cut panni flat-ah virichaa LIM! Linear synchronous speed v s = 2 into pole pitch tau p into f! Entry/exit edges la magnetic END EFFECT varum — Maglev trains ku use pannuvom! Second, HYSTERESIS MOTOR (AE 2024 Q147): SMOOTH, UNSLOTTED rotor made of high-retentivity chrome/hard steel — teeth illa, winding illa! Very SILENT operation at exact SYNCHRONOUS speed! Clocks, audio turntables, timing devices ku best! Third, Reluctance Motor: Salient-pole rotor, NO DC excitation! Torque proportional to sine 2 delta — peak torque at delta = 45 degrees!',
        tamilCaption:
          'LIM: vs = 2τpf (End effect ஏற்படும்; Maglev). Hysteresis Motor (AE 2024 Q147): வழுவழுப்பான (Smooth unslotted) அதிக retentivity கொண்ட ரோட்டர், அமைதியான துல்லிய sync வேகம். Reluctance Motor: DC தூண்டுதல் இல்லை; டார்க் ∝ sin(2δ), அதிகபட்சம் 45°-ல்.',
        englishCaption:
          'LIM produces thrust at linear speed vs = 2τpf with edge end effects. Hysteresis motors (AE 2024 Q147) use a smooth unslotted hard-steel rotor for silent exact synchronous motion. Reluctance motors need no DC field and peak at δ = 45° via sin(2δ).',
        examTip: 'AE 2024 Q147: "Smooth unslotted high-retentivity rotor, ultra-quiet constant synchronous speed" = Hysteresis Motor!',
        durationSec: 28
      },
      {
        id: 'u5-l9-s4',
        title: 'Solved Problem: LIM Linear Speed & Traveling Velocity',
        animationType: 'worked_example',
        animationProps: {
          title: 'Linear Induction Motor (LIM) Velocity',
          given: ['Pole pitch τp = 0.1 m (10 cm)', 'Frequency f = 50 Hz', 'Slip s = 0.1 (10%)'],
          steps: [
            'Linear sync speed vs = 2 × τp × f',
            'vs = 2 × 0.1 × 50 = 10 m/s',
            'Actual speed v = vs × (1 − s)',
            'v = 10 × (1 − 0.1) = 9 m/s (= 32.4 km/h)'
          ],
          answer: 'vs = 10 m/s  |  v = 9 m/s (32.4 km/h)',
          note: 'Multiply m/s by 3.6 → km/h'
        },
        formulaLatex: 'v_s = 2(0.1)(50) = 10\\text{ m/s}, \\quad v = v_s(1 - s) = 10(1 - 0.1) = 9\\text{ m/s}',
        keyPoints: [
          'Given: Linear Induction Motor with pole pitch τp = 0.1 m (10 cm), f = 50 Hz, slip s = 0.1 (10%).',
          'Step 1: Linear synchronous velocity vs = 2 × τp × f = 2 × 0.1 × 50 = 10 m/s.',
          'Step 2: Actual runner velocity v = vs(1 − s) = 10 × (1 − 0.1) = 9 m/s (= 32.4 km/h)!',
          'Bonus: Multiply by 3.6 to convert m/s to km/h instantly!'
        ],
        thanglishAudio:
          'Quick LIM numerical! Pole pitch tau p = 0.1 meter, frequency 50 Hz, slip 10% (0.1). Actual velocity enna? Step 1: Linear synchronous velocity v s = 2 into tau p into f = 2 into 0.1 into 50 = 10 meters per second! Step 2: Actual velocity v = v s into (1 minus s) = 10 into 0.9 = 9 meters per second! Remember: km/h venum na 3.6 aala multiply pannunga = 32.4 km/h!',
        tamilCaption:
          'கணக்கு (LIM): τp = 0.1 m, f = 50 Hz, s = 0.1. vs = 2×0.1×50 = 10 m/s. உண்மை வேகம் v = 10×(1−0.1) = 9 m/s (32.4 km/h).',
        englishCaption:
          'For a LIM with τp = 0.1 m, f = 50 Hz, and s = 0.1: vs = 2τpf = 10 m/s, and actual velocity v = vs(1 − s) = 9 m/s (32.4 km/h).',
        examTip: 'Watch pole pitch units! Often given in cm (e.g., 10 cm = 0.1 m) — always convert to meters first.',
        durationSec: 20
      }
    ],
    quiz: [
      {
        question: 'Which special motor has a smooth, unslotted cylindrical rotor of high-retentivity steel for silent synchronous operation (AE 2024 Q147)?',
        options: ['Reluctance motor', 'Hysteresis motor', 'Shaded-pole motor', 'Universal motor'],
        correctIndex: 1,
        explanation: 'The hysteresis motor uses a smooth unslotted hard-steel rotor with high hysteresis loop area, giving silent, toothless synchronous rotation.'
      },
      {
        question: 'In a shaded-pole induction motor, the rotor always rotates:',
        options: ['From shaded part to unshaded part', 'From unshaded part to shaded part', 'In either direction randomly', 'Only on DC supply'],
        correctIndex: 1,
        explanation: 'Flux in the shaded ring lags the main unshaded flux, creating a sweeping field from unshaded → shaded.'
      }
    ]
  },

  {
    slug: 'u5-synchronous-machines-regulation-parallel',
    lessonNumber: 10,
    title: 'Alternators: Construction, Winding Factors, VR Methods, Power Angle & Parallel Op',
    tamilTitle: 'ஆல்டர்னேட்டர்: கட்டமைப்பு, Winding Factor, VR முறைகள், Power Angle & இணை இயக்கம்',
    category: 'Synchronous & Special',
    durationMin: 9,
    pyqRefs: ['AE 2024 Q143'],
    keyFormula: 'E_{ph} = 4.44\\,f\\,N_{ph}\\,\\Phi\\,K_p\\,K_d, \\quad P = \\frac{E_f V_t}{X_s}\\sin\\delta',
    scenes: [
      {
        id: 'u5-l10-s1',
        title: 'Cylindrical vs Salient-Pole Rotor & EMF Winding Factors',
        animationType: 'sync_construction',
        animationProps: {},
        formulaLatex: 'K_p = \\cos\\!\\left(\\frac{\\alpha}{2}\\right), \\quad K_d = \\frac{\\sin(m\\beta/2)}{m\\sin(\\beta/2)}, \\quad \\alpha = \\frac{180^\\circ}{n}',
        keyPoints: [
          'Cylindrical (Non-Salient) Rotor: 2–4 poles, high speed (1500–3000 rpm), long axial length, small diameter, uniform air-gap (Xd ≈ Xq). Used in thermal/nuclear TURBO-alternators.',
          'Salient-Pole Rotor: Many poles (6–60+), low speed, LARGE diameter, short axial length, non-uniform air-gap (Xd > Xq!). Used in HYDRO-alternators.',
          'EMF equation: Eph = 4.44 f Nph Φ Kp Kd (Kw = Kp × Kd).',
          'Short-pitching by angle α eliminates the nth harmonic when α = 180°/n! (e.g., 5th harmonic → α = 180°/5 = 36°!)'
        ],
        thanglishAudio:
          'Welcome to Synchronous Machines! Two rotor constructions: Cylindrical (Non-Salient) rotor — 2 to 4 poles, high speed 3000 RPM, small diameter, long length, thermal power stations (Turbo-alternators). Salient-Pole rotor — many poles, low speed, BIG diameter, short length, hydro plants! Salient pole la air-gap non-uniform, so d-axis reactance X d eppovum q-axis reactance X q ah vida adhigam (X d greater than X q)! EMF equation la rendu factors add aagum: Pitch factor K p = cos(alpha by 2), Distribution factor K d = sin(m beta/2) divided by m sin(beta/2). nth harmonic eliminate panna short-pitch angle alpha = 180 divided by n!',
        tamilCaption:
          'Cylindrical (2–4 poles): அதிக வேகம், Thermal, Xd ≈ Xq. Salient-pole (பல poles): குறைந்த வேகம், பெரிய விட்டம், Hydro, Xd > Xq. EMF = 4.44 f Nph Φ Kp Kd. n-வது ஹார்மோனிக்கை நீக்க α = 180°/n.',
        englishCaption:
          'Cylindrical rotors (2–4 poles, Xd ≈ Xq) drive high-speed thermal turbo-alternators; salient-pole rotors (many poles, large diameter, Xd > Xq) drive low-speed hydro plants. Short-pitching by α = 180°/n cancels the nth harmonic.',
        examTip: 'Remember: Thermal = Tall/Thin/Fast (cylindrical). Hydro = Short/Wide/Slow (salient-pole, Xd > Xq).',
        durationSec: 28
      },
      {
        id: 'u5-l10-s2',
        title: 'Alternator Armature Reaction & VR Methods (AE 2024 Q143)',
        animationType: 'sync_alternator',
        animationProps: { mode: 'vr_methods' },
        formulaLatex: 'X_s = X_a + X_l \\;(\\text{AE 2024 Q143}), \\quad \\text{SCR} = \\frac{1}{X_{s,\\text{pu}}}',
        keyPoints: [
          'Alternator Armature Reaction (CRITICAL — OPPOSITE of synchronous motor!): UPF → Cross-magnetizing; Lagging PF → DEMAGNETIZING (drops terminal V!); Leading PF → MAGNETIZING (raises terminal V!).',
          'Synchronous Reactance (AE 2024 Q143): Xs = Xa + Xl (armature reaction reactance + leakage reactance).',
          'Voltage Regulation estimation methods: (1) EMF / Synchronous Impedance = PESSIMISTIC (gives HIGHER VR than actual), (2) MMF / Ampere-Turn = OPTIMISTIC (gives LOWER VR than actual), (3) ZPF / Potier Triangle = MOST ACCURATE!',
          'Short-Circuit Ratio (SCR) = 1 / Xs(pu). High SCR = lower Xs, better voltage stability, lower steady-state fault drop, larger physical size & cost.'
        ],
        thanglishAudio:
          'Alternator armature reaction romba important: Unity PF na Cross-magnetizing. Lagging PF (inductive load) na DEMAGNETIZING — voltage drop aagum! Leading PF (capacitive load) na MAGNETIZING — voltage rise aagum! Synchronous motor la idhu EXACTLY opposite! AE 2024 Q143 direct formula: Synchronous reactance X s = X a (armature reaction) + X l (leakage)! VR find panra moonu methods ranking eppovum keppaanga: EMF method = PESSIMISTIC (actual VR vida adhigama kaattum). MMF method = OPTIMISTIC (actual VR vida kammiya kaattum). ZPF (Potier) method = MOST ACCURATE! Short Circuit Ratio SCR = 1 divided by X s per unit!',
        tamilCaption:
          'Alternator: UPF = Cross; Lagging = Demagnetizing; Leading = Magnetizing. Xs = Xa + Xl (AE 2024 Q143). VR முறைகள்: EMF (Pessimistic), MMF (Optimistic), ZPF/Potier (மிகத் துல்லியமானது). SCR = 1/Xs(pu).',
        englishCaption:
          'In an alternator, lagging PF demagnetizes (lowering V), leading PF magnetizes (raising V), and UPF cross-magnetizes. Xs = Xa + Xl (AE 2024 Q143). VR methods: EMF is pessimistic, MMF is optimistic, and ZPF (Potier) is most accurate.',
        examTip: 'Alphabet trick: E = EMF = Excessive (pessimistic), M = MMF = Minimal (optimistic), Z = ZPF = Zero-bias (most accurate)!',
        durationSec: 28
      },
      {
        id: 'u5-l10-s3',
        title: 'Power-Angle Equation & Salient-Pole Two-Reaction Theory',
        animationType: 'sync_alternator',
        animationProps: { mode: 'power_angle' },
        formulaLatex: 'P_{\\text{cyl}} = \\frac{E_f V_t}{X_s}\\sin\\delta, \\quad P_{\\text{sal}} = \\frac{E_f V_t}{X_d}\\sin\\delta + \\frac{V_t^2}{2}\\left(\\frac{1}{X_q} - \\frac{1}{X_d}\\right)\\sin 2\\delta',
        keyPoints: [
          'Cylindrical machine power peaks at load/power angle δ = 90° (steady-state stability limit Pmax = EfVt/Xs).',
          'Salient-pole machine adds a RELUCTANCE power term proportional to sin(2δ) — exists EVEN IF Ef = 0 (unexcited)!',
          'Due to reluctance power, salient-pole machines are stiffer and reach peak power at δ < 90° (~65–75°).',
          'Synchronizing power coefficient: Ps = dP/dδ = (EfVt/Xs)cosδ (maximum at δ = 0, zero at δ = 90°).'
        ],
        thanglishAudio:
          'Power-angle equation! Cylindrical rotor ku P = (E f V t divided by X s) into sine delta. Maximum steady-state power delta = 90 degrees la varum! Salient-pole ku Two-Reaction theory use pannuvom — oru extra RELUCTANCE power term varum: (V t square by 2) into (1/X q minus 1/X d) into sine 2 delta! Paathingala: excitation E f zero aanaalum kooda indha reluctance power irukkum! Adhanala salient-pole peak power 90 degrees ku munnadiye (~70 degrees) vandhudum — stiff coupling!',
        tamilCaption:
          'Cylindrical: P = (EfVt/Xs) sinδ (அதிகபட்சம் δ = 90°). Salient-pole: கூடுதலாக Reluctance திறன் (Vt²/2)(1/Xq − 1/Xd) sin(2δ) உள்ளதால், peak திறன் δ < 90°-ல் கிடைக்கும்.',
        englishCaption:
          'Cylindrical machines transfer P = (EfVt/Xs)sinδ peaking at δ = 90°. Salient-pole units add a reluctance term (Vt²/2)(1/Xq − 1/Xd)sin2δ, increasing stiffness and shifting peak power below 90°.',
        examTip: 'Synchronizing torque dP/dδ is MAXIMUM at no-load (δ = 0°) and drops to ZERO at the stability limit (δ = 90°).',
        durationSec: 25
      },
      {
        id: 'u5-l10-s4',
        title: 'Synchronization & Infinite Bus Control (Governor vs Excitation)',
        animationType: 'sync_alternator',
        animationProps: { mode: 'infinite_bus' },
        formulaLatex: '\\text{Governor} \\to P,\\,\\delta \\quad | \\quad \\text{Excitation } (I_f) \\to Q,\\,\\cos\\phi',
        keyPoints: [
          '4 Conditions for Synchronization (parallel with grid/bus): Same terminal Voltage, same Frequency, same Phase Sequence, Zero phase displacement (verified by dark-lamp or Synchroscope!).',
          'Infinite Bus: Grid with CONSTANT Voltage (V) & CONSTANT Frequency (f) regardless of machine action.',
          'Changing PRIME MOVER / GOVERNOR (Steam/Water valve): Controls REAL Power (MW / P) and load angle δ! (Does NOT significantly alter Q).',
          'Changing FIELD EXCITATION (If): Controls REACTIVE Power (MVAR / Q) and Power Factor (cosφ)! (Does NOT alter real power P!).'
        ],
        thanglishAudio:
          'Synchronization & Infinite Bus — 100% surety question! Alternator ah grid oda sync panna naalu conditions: Same Voltage, same Frequency, same Phase Sequence, Zero phase angle — Synchroscope vechu check pannuvom! Infinite bus la V and f ALWAYS constant. Ippo golden control rule: Prime mover Governor (steam/water valve) ah maathina REAL POWER (P / MW) and load angle delta maarum! Field Excitation (I f) ah maathina REACTIVE POWER (Q / MVAR) and Power Factor (cos phi) maarum! Real power P maathave maathadhu!',
        tamilCaption:
          'இணைத்தல் (Synchronization): சம வோல்டேஜ், அதிர்வெண், phase sequence & 0° வேறுபாடு (Synchroscope). Infinite bus-ல்: Governor → Real power (P), δ. Excitation (If) → Reactive power (Q), PF.',
        englishCaption:
          'Parallel synchronization requires equal V, f, phase sequence, and 0° angle (checked by synchroscope). On an infinite bus, governor steam/water input governs real power P and δ, while field excitation If governs reactive power Q and PF.',
        examTip: 'Never mix these up: G-P (Governor → P), E-Q (Excitation → Q & PF)!',
        durationSec: 25
      },
      {
        id: 'u5-l10-s5',
        title: 'Solved Problem: Short-Pitch Angle to Eliminate 5th Harmonic',
        animationType: 'worked_example',
        animationProps: {
          title: 'Alternator Short-Pitch Angle (5th Harmonic)',
          given: ['Harmonic order n = 5', 'Eliminate 5th harmonic: Kp5 = 0'],
          steps: [
            'Formula: Kpn = cos(n · α / 2) = 0 ⇒ α = 180° / n',
            'For n = 5: α = 180° / 5 = 36° electrical',
            'Check: Kp5 = cos(5 × 36° / 2) = cos(90°) = 0 ✓',
            'Fundamental: Kp1 = cos(36° / 2) = cos(18°) = 0.951'
          ],
          answer: 'α = 36° electrical  (Kp1 = 0.951)',
          note: 'For 7th harmonic: α = 180°/7 ≈ 25.7°'
        },
        formulaLatex: '\\alpha = \\frac{180^\\circ}{5} = 36^\\circ, \\quad K_{p5} = \\cos\\!\\left(\\frac{5 \\times 36^\\circ}{2}\\right) = \\cos 90^\\circ = 0',
        keyPoints: [
          'To eliminate the nth harmonic in alternator EMF, set Kpn = cos(nα/2) = 0 ⇒ nα/2 = 90° ⇒ α = 180°/n.',
          'For 5th harmonic (n = 5): α = 180° / 5 = 36° electrical!',
          'Check: Kp5 = cos(5 × 36° / 2) = cos 90° = 0 (completely eliminated!).',
          'Fundamental pitch factor: Kp1 = cos(36° / 2) = cos 18° ≈ 0.951 (hardly reduced!). For 7th harmonic: α = 180°/7 ≈ 25.7°.'
        ],
        thanglishAudio:
          'Quick solved problem! 5th harmonic ah alternator EMF la eliminate panna enna short-pitch angle alpha venum? Formula: alpha = 180 divided by n! n = 5 plug in panna alpha = 180 divided by 5 = 36 degrees electrical! Verify: K p 5 = cos(5 into 36 by 2) = cos 90 = zero! Fundamental K p 1 just cos 18 = 0.951 dhaan — almost no loss! 7th harmonic na 180/7 = 25.7 degrees!',
        tamilCaption:
          'கணக்கு: 5வது ஹார்மோனிக்கை நீக்க α = 180°/5 = 36° electrical. சரிபார்ப்பு: Kp5 = cos(5×36°/2) = cos90° = 0. அடிப்படை Kp1 = cos18° = 0.951.',
        englishCaption:
          'To eliminate the 5th harmonic, short-pitch by α = 180°/5 = 36° electrical (Kp5 = cos90° = 0) while preserving fundamental factor Kp1 = cos18° ≈ 0.951.',
        examTip: 'Remember: Common chording angle of 5/6 coil pitch gives α = 30° — sharply reduces BOTH 5th and 7th harmonics together!',
        durationSec: 21
      }
    ],
    quiz: [
      {
        question: 'Which method of finding voltage regulation of an alternator gives the MOST ACCURATE result?',
        options: ['EMF (synchronous impedance) method', 'MMF (ampere-turn) method', 'ZPF (Potier triangle) method', 'No-load test only'],
        correctIndex: 2,
        explanation: 'ZPF/Potier separates leakage reactance and armature reaction accurately. EMF is pessimistic and MMF is optimistic.'
      },
      {
        question: 'On an alternator connected to an infinite bus, increasing the field excitation while keeping steam input constant:',
        options: ['Increases real power P only', 'Changes reactive power Q and power factor (more lagging)', 'Changes speed and frequency', 'Decreases P to zero'],
        correctIndex: 1,
        explanation: 'Governor controls real power P and δ; excitation If controls reactive power Q and power factor.'
      }
    ]
  },

  {
    slug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper',
    lessonNumber: 11,
    title: 'Synchronous Motor (V-Curves, Damper), PMSM, PMBLDC & Stepper Motors',
    tamilTitle: 'Synchronous Motor (V-Curve, Damper), PMSM, PMBLDC & Stepper மோட்டார்',
    category: 'Synchronous & Special',
    durationMin: 8,
    pyqRefs: ['AE 2024 Q141', 'AE 2024 Q142', 'AE 2024 Q144', 'AE 2024 Q145'],
    keyFormula: '\\theta_s = \\frac{360^\\circ}{N_p N_r} = \\frac{|N_s - N_r|}{N_s N_r}\\times 360^\\circ, \\quad N = \\frac{f_{\\text{pulse}}\\,\\theta_s}{6}',
    scenes: [
      {
        id: 'u5-l11-s1',
        title: 'V-Curve, Inverted-V Curve & Synchronous Condenser (AE 2024 Q144)',
        animationType: 'sync_v_curves_modern',
        animationProps: { mode: 'v_curves' },
        formulaLatex: '\\text{Under-excited: Lag PF} \\quad | \\quad \\text{Normal: UPF (min } I_a\\text{)} \\quad | \\quad \\text{Over-excited: Lead PF}',
        keyPoints: [
          'V-Curve (AE 2024 Q144): Plots Armature Current (Ia) vs Field Current (If) at constant shaft load. Minimum Ia occurs at UNITY POWER FACTOR (UPF)!',
          'Inverted-V Curve: Plots Power Factor (cosφ) vs Field Current (If) — peaks at cosφ = 1 (UPF).',
          'Under-excited (If low, Eb < V): draws LAGGING PF (acts like inductor).',
          'Over-excited (If high, Eb > V): draws LEADING PF (acts like capacitor!). An over-excited synchronous motor running at NO-LOAD is a SYNCHRONOUS CONDENSER for power-factor correction!'
        ],
        thanglishAudio:
          'Indha last lesson Unit V la 4 repeated 2024 PYQs irukku — romba dhaan golden lesson! First: V-Curve (AE 2024 Q144)! V-Curve enna plot pannum? Armature current I a vs Field current I f at constant load! Minimum point eppovum UNITY POWER FACTOR (UPF) la irukkum! Inverted-V curve Power Factor (cos phi) vs Field current I f plot pannum! Three super points: Under-excited (If kammi) = LAGGING PF. Normal excited = UPF (minimum I a!). Over-excited (If adhigam) = LEADING PF! Over-excited synchronous motor no-load la run panna adhukku per Synchronous Condenser — substations la power factor correct panna use pannuvom!',
        tamilCaption:
          'V-Curve (AE 2024 Q144): Ia vs If வரைபடம் (குறைந்தபட்ச Ia = UPF). Inverted-V: cosφ vs If. Under-excited = Lagging PF; Over-excited = Leading PF. சுமையின்றி Over-excited மோட்டார் = Synchronous Condenser.',
        englishCaption:
          'The V-curve (AE 2024 Q144) plots Ia versus If at constant load, hitting minimum Ia at unity PF; the inverted-V plots cosφ versus If. Under-excitation gives lagging PF, while over-excitation gives leading PF (used unloaded as a synchronous condenser).',
        examTip: 'AE 2024 Q144: V-curve axes = Ia (Y-axis) vs If (X-axis). Do NOT confuse with Inverted-V (PF vs If)!',
        durationSec: 27
      },
      {
        id: 'u5-l11-s2',
        title: 'Why Not Self-Starting & Role of Damper Winding (AE 2024 Q145)',
        animationType: 'sync_damper_hunting',
        animationProps: {},
        formulaLatex: '\\text{Damper Winding} = \\text{Starting (IM action)} + \\text{Anti-Hunting}',
        keyPoints: [
          'Why NOT self-starting? Stator RMF rotates rapidly at Ns while rotor inertia keeps rotor still → rotor sees rapidly alternating + and − torques → average starting torque = ZERO!',
          'Damper Winding (Amortisseur): Short-circuited copper bars embedded in rotor pole faces (looks like squirrel-cage!).',
          'DUAL FUNCTION (AE 2024 Q145): (1) Provides starting torque by INDUCTION MOTOR action up to ~95% Ns (then DC field pulls rotor into sync!), (2) Suppresses rotor oscillations / HUNTING during sudden load swings!'
        ],
        thanglishAudio:
          'Synchronous motor self-starting illa — ஏன்னா stator field romba fast-ah Ns la suthum, heavy rotor inertia la nikka, rapid + and - torque cancel aagi net starting torque zero! Adha fix panna pole faces la copper short-circuited Damper Winding (Amortisseur) vaippom! AE 2024 Q145 exact answer — Damper winding oda TWO jobs: One, Induction motor maari STARTING TORQUE kuduthu rotor ah ~95% speed ku kondu varum. Two, load sudden ah maarum bodhu varra mechanical oscillations (HUNTING) ah stop pannum!',
        tamilCaption:
          'அதிக inertia காரணமாக Synchronous motor தானாகத் தொடங்காது. Damper winding (AE 2024 Q145) இரு வேலைகள்: 1. Induction motor போல் ஆரம்ப டார்க் தருதல், 2. சுமை மாறும் போது ஏற்படும் Hunting-ஐ தடுத்தல்.',
        englishCaption:
          'A synchronous motor has zero net starting torque due to rotor inertia. Copper damper bars in pole faces serve two roles (AE 2024 Q145): starting the motor via induction action and damping load-angle oscillations (hunting).',
        examTip: 'Remember: Hunting = oscillation of rotor about δ. Damper winding carries NO current at exact steady synchronous speed!',
        durationSec: 25
      },
      {
        id: 'u5-l11-s3',
        title: 'PMSM vs PMBLDC (Sine vs Trapezoidal Back-EMF)',
        animationType: 'sync_v_curves_modern',
        animationProps: { mode: 'pmsm_bldc' },
        formulaLatex: '\\text{PMSM: Sine Back-EMF + Encoder} \\quad | \\quad \\text{BLDC: Trapezoidal Back-EMF + 3 Hall Sensors}',
        keyPoints: [
          'Both use permanent-magnet rotors (zero rotor copper loss, high efficiency, compact EV/drone power density!).',
          'PMSM (Permanent Magnet Synchronous Motor): SINUSOIDAL back-EMF, fed by 3φ SINUSOIDAL AC (FOC/vector control), needs continuous high-res Encoder/Resolver. Ultra-smooth, low torque ripple (EV traction, precision CNC).',
          'PMBLDC (Brushless DC Motor): TRAPEZOIDAL (120° flat-top) back-EMF, fed by QUASI-SQUARE DC pulses (2 phases ON at a time), needs only 3 low-cost Hall-effect sensors for electronic commutation (ceiling fans, e-scooters, drones!).'
        ],
        thanglishAudio:
          'Modern EV and Drone drives: PMSM vs PMBLDC! Rendulayum permanent magnet rotor irukku — rotor copper loss ZERO, efficiency ultra high! Difference romba clear: PMSM la back-EMF pure SINUSOIDAL wave — 3-phase sinusoidal AC kuduppom, high-resolution Encoder or Resolver venum — smooth, silent, zero torque ripple (electric cars, CNC machines!). PMBLDC la back-EMF TRAPEZOIDAL (120 degree flat top) — quasi-square DC pulses kuduppom, just 3 simple Hall-effect sensors podhum electronic commutation ku (drones, e-bikes, BLDC ceiling fans)!',
        tamilCaption:
          'PMSM: Sinusoidal back-EMF, 3φ sine AC, Encoder/Resolver (மிக மென்மையானது — EV, CNC). PMBLDC: Trapezoidal (120°) back-EMF, Quasi-square DC, 3 Hall sensors (Drone, e-bike, fan).',
        englishCaption:
          'PMSM exhibits sinusoidal back-EMF, driven by 3φ sine AC with an encoder/resolver for ultra-low ripple (EV traction). PMBLDC exhibits trapezoidal 120° back-EMF, driven by quasi-square DC using 3 Hall sensors for electronic commutation.',
        examTip: 'Quick exam table: PMSM = Sine + Encoder. BLDC = Trapezoidal + 3 Hall sensors (always 2 of 3 phases energized).',
        durationSec: 26
      },
      {
        id: 'u5-l11-s4',
        title: 'Stepper Motors: VR, PM, Hybrid & Step Angle (AE 2024 Q141–Q142)',
        animationType: 'sync_v_curves_modern',
        animationProps: { mode: 'stepper' },
        formulaLatex: '\\theta_s = \\frac{360^\\circ}{N_p N_r} = \\frac{|N_s - N_r|}{N_s N_r}\\times 360^\\circ, \\quad N = \\frac{f_{\\text{pulse}}\\,\\theta_s}{6}',
        keyPoints: [
          'Converts digital electrical PULSES directly into precise discrete angular STEPS (open-loop position control — NO feedback sensor needed!).',
          '3 Types: (1) Variable Reluctance (VR) — soft iron toothed rotor, NO magnet, zero detent torque; (2) Permanent Magnet (PM) — larger steps, has detent torque; (3) Hybrid — combines VR + PM, tiny precise 1.8° step (200 steps/rev! 3D printers, CNC).',
          'AE 2024 Q141–Q142: Holding Torque (max static torque with winding ENERGIZED at standstill) > Detent Torque (tiny residual cogging torque with winding DE-ENERGIZED, only in PM/Hybrid!).',
          'Microstepping divides full step into finer smooth steps with lower resonance.'
        ],
        thanglishAudio:
          'Final concept of Unit V: Stepper Motors — AE 2024 Q141 and Q142 direct hits! Digital pulse input ah exact angular step ah maathum — open-loop control, feedback sensor thevai illa! Moonu types: VR (Variable Reluctance) soft-iron toothed rotor, magnet illa — DETENT torque zero! PM (Permanent Magnet) magnet rotor, larger step angle. Hybrid = VR + PM combo, ultra precise 1.8 degree step (200 steps per revolution — 3D printers, CNC)! Golden definitions: Holding Torque = winding ON la irukkum bodhu standstill la irukkura max torque. Detent Torque = winding OFF la irukkum bodhu magnet naala varra chinna torque (VR stepper la detent torque ZERO!).',
        tamilCaption:
          'Stepper Motor: Digital pulses → துல்லிய கோணப் படிகள் (Open-loop). வகைகள்: VR (காந்தம் இல்லை, Detent torque = 0), PM, Hybrid (1.8°/step, 200 steps/rev). Holding torque (ON) > Detent torque (OFF).',
        englishCaption:
          'Stepper motors turn digital pulses into open-loop angular steps: VR (no magnet, zero detent torque), PM, and Hybrid (1.8°/step, 200 steps/rev). Holding torque (energized) always exceeds detent torque (unenergized PM/Hybrid).',
        examTip: 'Lock the speed formula: N (rpm) = (f_pulse × θs) / 6 (since 60 / 360 = 1/6)!',
        durationSec: 28
      },
      {
        id: 'u5-l11-s5',
        title: 'Solved Problem: Stepper Step Angle & Shaft Speed (rpm)',
        animationType: 'worked_example',
        animationProps: {
          title: 'Hybrid Stepper Step Angle & Speed',
          given: ['Phases Np = 4', 'Rotor teeth Nr = 50', 'Pulse rate f = 1200 pps'],
          steps: [
            'θs = 360° / (Np × Nr) = 360° / (4 × 50) = 1.8°',
            'Steps per rev = 360° / 1.8° = 200 steps/rev',
            'Speed N = (f × θs) / 6 = (1200 × 1.8) / 6',
            'Verify: 1200 / 200 = 6 rev/s = 360 rpm ✓'
          ],
          answer: 'θs = 1.8°/step  |  Speed N = 360 rpm',
          note: 'Standard 3D printer / CNC stepper!'
        },
        formulaLatex: '\\theta_s = \\frac{360^\\circ}{4 \\times 50} = 1.8^\\circ, \\quad N = \\frac{1200 \\times 1.8}{6} = 360\\text{ rpm}',
        keyPoints: [
          'Given: 4-phase hybrid stepper motor (Np = 4), Nr = 50 rotor teeth, stepping pulse frequency f = 1200 pulses/sec.',
          'Step 1 (Step angle): θs = 360° / (Np × Nr) = 360° / (4 × 50) = 360° / 200 = 1.8° per step!',
          'Step 2 (Steps per revolution): 360° / 1.8° = 200 steps/rev.',
          'Step 3 (Shaft speed): N = (f × θs) / 6 = (1200 × 1.8) / 6 = 360 rpm! (Verify: 1200 / 200 = 6 rev/s = 360 rpm!)'
        ],
        thanglishAudio:
          'Last solved problem of Unit V! 4-phase hybrid stepper motor, 50 rotor teeth, pulse frequency 1200 pulses per second. Step angle and RPM enna? Step 1: theta s = 360 divided by (4 into 50) = 360 divided by 200 = 1.8 degrees per step! (So 200 steps per revolution). Step 2: Speed N = (1200 into 1.8) divided by 6 = 360 RPM! Quick check: 1200 pulses per second divided by 200 steps per rev = 6 rev per second = 360 RPM! Super easy full marks — All the best for your TNPSC / TNEB AE Exam!',
        tamilCaption:
          'கணக்கு: Np = 4, Nr = 50, f = 1200 pps. θs = 360°/(4×50) = 1.8° (200 steps/rev). வேகம் N = (1200 × 1.8)/6 = 360 rpm.',
        englishCaption:
          'For Np = 4, Nr = 50, and f = 1200 pps: step angle θs = 360°/(4×50) = 1.8° (200 steps/rev), giving shaft speed N = (1200 × 1.8)/6 = 360 rpm.',
        examTip: 'Two equivalent paths: N = (f·θs)/6 OR N = 60·f / (steps per rev). Use whichever is fastest mentally!',
        durationSec: 23
      }
    ],
    quiz: [
      {
        question: 'The V-curve of a synchronous motor shows the variation of (AE 2024 Q144):',
        options: ['Speed vs Load', 'Armature current (Ia) vs Field current (If)', 'Power factor vs Speed', 'Torque vs Slip'],
        correctIndex: 1,
        explanation: 'V-curve plots Ia vs If at constant load, with minimum Ia at UPF. Inverted-V plots cosφ vs If.'
      },
      {
        question: 'Detent torque is zero in which type of stepper motor?',
        options: ['Permanent magnet stepper', 'Hybrid stepper', 'Variable reluctance (VR) stepper', 'All stepper motors'],
        correctIndex: 2,
        explanation: 'A VR stepper has a soft-iron rotor with NO permanent magnet, so there is zero residual torque when unenergized.'
      }
    ]
  }
];
