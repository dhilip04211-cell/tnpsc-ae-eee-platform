// Detailed Real-Lecturer Explanations + Practical Real-World Examples
// Part 2: Unit V Lessons 7–11 (Induction, Single-Phase, Synchronous & Modern Special Motors — 24 scenes)

export const UNIT5_EXAMPLES_PART2 = {
  // === LESSON 7: 3-Phase Induction Motor RMF, Slip, Torque-Slip & Tests ===
  'u5-l7-s1': {
    realWorldTitle: 'Overhead Tank Borewell Pump & Rice Mill Motor',
    realWorldEn: 'Switch on a 3-phase borewell pump or rice mill: 3 stationary stator coils spaced 120° apart carry currents 120° out of phase, creating a smoothly rotating magnetic field (Ns = 120f/P = 1500 rpm for 4-pole, 50 Hz) with zero brushes!',
    realWorldTa: '3-Phase போர்வெல் பம்ப் அல்லது அரிசி ஆலை மோட்டாரை ஆன் செய்தவுடன், 120° இடைவெளியில் உள்ள மூன்று நிலையான ஸ்டேட்டர் காயில்கள் சேர்ந்து 1500 rpm (4-pole, 50 Hz) வேகத்தில் சுழலும் காந்தப் புலத்தை (RMF) எந்தப் பிரஷும் இல்லாமல் உருவாக்குகின்றன!',
    analogy: 'Like stadium fans doing a Mexican Wave — nobody runs around the stadium, yet the wave spins smoothly at synchronous speed Ns = 120f/P!',
    deepTamil: 'ஏன் Rotor எப்போதும் Ns வேகத்தை விடக் குறைவாகவே சுழல்கிறது? ஒருவேளை Rotor வேகம் N = Ns ஆகிவிட்டால், Relative speed பூஜ்ஜியமாகிவிடும்; அப்போது Rotor-இல் EMF-உம் உருவாகாது, மின்னோட்டமும் பாயாது, டார்க்கும் பூஜ்ஜியமாகும்! ஆகவே Induction Motor எப்போதும் Slip > 0-இல் மட்டுமே இயங்கும்.',
    deepEnglish: 'Why can an induction motor never hit synchronous speed Ns? If N = Ns, relative speed drops to zero, rotor flux-cutting stops, induced EMF and current collapse to zero, and torque vanishes — so slip s must always stay slightly above zero (typically 2–5%).',
    examTrap: 'Reverse ANY TWO stator supply lines to reverse the direction of RMF (and motor rotation) instantly!'
  },
  'u5-l7-s2': {
    realWorldTitle: 'Maintenance-Free Squirrel Cage vs Crane Slip-Ring IM',
    realWorldEn: '90% of factory fans, pumps, and compressors use rugged Squirrel-Cage motors (no brushes, zero sparks). Heavy cement kilns and cranes pick Slip-Ring (wound-rotor) motors so external resistance can be inserted for huge starting torque.',
    realWorldTa: 'தொழிற்சாலை ஃபேன், பம்ப், கம்ப்ரஸர்களில் 90% Squirrel-Cage மோட்டார்களே — ஏனெனில் பிரஷ் இல்லை, பராமரிப்பு இல்லை, தீப்பொறி இல்லை! ஆனால் சிமென்ட் ஆலை மற்றும் கிரேன்களில் அதிக Starting Torque தேவை என்பதால் Slip-Ring (Wound-Rotor) மோட்டார் பயன்படுகிறது.',
    analogy: 'Power flow splits cleanly like a bill split among 3 lines — Pg (Air-gap) : Pcu (Rotor copper loss) : Pm (Mechanical power) = 1 : s : (1 − s)!',
    deepTamil: 'TNPSC தேர்வுகளில் அடிக்கடி வரும் விகிதம்: Pg : Pcu : Pm = 1 : s : (1 − s). உதாரணமாக Slip = 0.04 (4%) என்றால், காற்று-இடைவெளித் திறனில் 4% Rotor செம்பு இழப்பாகவும், மீதமுள்ள 96% இயந்திரத் திறனாகவும் மாறுகிறது! எனவே Rotor செயல்திறன் = 1 − s = 96%.',
    deepEnglish: 'Memorize the golden ratio across the air gap: Pg : P_rotor_Cu : P_mech = 1 : s : (1 − s). At 4% slip, exactly 4% of air-gap power becomes rotor copper loss and 96% becomes gross mechanical power!',
    examTrap: 'Increasing slip directly cuts rotor efficiency (η_rotor = 1 − s).'
  },
  'u5-l7-s3': {
    realWorldTitle: 'Escalator / Rock-Crusher Heavy-Load Torque-Slip Response',
    realWorldEn: 'Adding external rotor resistance in a slip-ring crane motor moves the peak torque point toward s = 1 (starting!), giving rock-crushing torque at standstill without pulling dangerously high starting current.',
    realWorldTa: 'Slip-Ring கிரேன் மோட்டாரில் வெளிப்புற Rotor Resistance சேர்க்கும்போது, Maximum Torque கிடைக்கும் புள்ளி s = 1 (தொடக்க நிலை) நோக்கி நகர்கிறது! அதனால் குறைந்த மின்னோட்டத்திலேயே அதிக Starting Torque கிடைக்கிறது.',
    analogy: 'Maximum torque height is fixed by stator voltage & leakage reactance (Tmax ∝ V²/X2) — rotor resistance only slides the peak left or right along the speed axis!',
    deepTamil: 'மிக முக்கியக் கருத்து: Rotor Resistance R2 அதிகரித்தால் Maximum Torque மதிப்பு மாறாது! மாறாக Maximum Torque ஏற்படும் Slip (sm = R2/X2) மட்டுமே அதிகரிக்கும். ஆனால் Supply Voltage V பாதியானால் T ∝ V² என்பதால் டார்க் நான்கு மடங்கு (1/4) குறைந்துவிடும்!',
    deepEnglish: 'Two crucial AE rules: (1) Changing rotor resistance R2 shifts sm = R2/X2 but keeps Tmax UNCHANGED; (2) Torque is proportional to V² — a 10% voltage sag slashes torque by ~19%!',
    examTrap: 'Tmax is INDEPENDENT of rotor resistance R2 — only the slip sm at which Tmax occurs depends on R2.'
  },
  'u5-l7-s4': {
    realWorldTitle: 'Why Squirrel-Cage Rotors Have Skewed Slots',
    realWorldEn: 'Open any ceiling fan or industrial induction motor rotor — the bars are slanted (skewed) diagonally! Skewing breaks magnetic locking (Cogging), flattens harmonic dips (Crawling at Ns/7), and cuts magnetic humming noise.',
    realWorldTa: 'எந்தவொரு Squirrel-Cage மோட்டாரின் Rotor-ஐத் திறந்து பார்த்தாலும் தண்டுகள் சற்றுச் சாய்வாக (Skewed) அமைக்கப்பட்டிருக்கும்! இது Cogging (சுழலாமல் பூட்டிக்கொள்ளல்), Crawling (Ns/7 வேகத்தில் தடுமாறுதல்) மற்றும் காந்த இரைச்சலைத் தடுக்கிறது.',
    analogy: 'Crawling = getting stuck in a small pothole caused by the 7th harmonic wave at 1/7th of synchronous speed; Cogging = stator & rotor magnet teeth locking straight like zipper teeth.',
    deepTamil: 'சுவாரஸ்யமான விவரம்: Crawling ஏற்படுத்துவது 7-வது ஹார்மோனிக் (Ns/7 வேகத்தில் மோட்டார் சிக்கிக்கொள்ளும்); 5-வது ஹார்மோனிக் எதிர் திசையில் சுழன்று Braking torque உருவாக்குகிறது. Stator மற்றும் Rotor ஸ்லாட்டுகளின் எண்ணிக்கை சமமாக இருந்தால் Cogging ஏற்படும் — அதனாலேயே அவற்றைச் சமமாக வைப்பதில்லை!',
    deepEnglish: 'Slot harmonics cause crawling (mostly 7th harmonic locking near Ns/7) and cogging (magnetic tooth locking when stator slots = rotor slots). Skewing rotor bars and choosing unequal slot counts solve both cleanly.',
    examTrap: 'Crawling is caused by the 7th harmonic (speed ≈ Ns/7); 5th harmonic rotates backward as a braking field.'
  },
  'u5-l7-s4b': {
    realWorldTitle: 'Predicting Motor Efficiency Without a Full-Load Dyno',
    realWorldEn: 'Motor factories run two quick tests — No-Load (rated V, free shaft → gives I0 & core/friction loss) and Blocked-Rotor (locked shaft, reduced V → gives Isc & copper loss) — then plot the Circle Diagram to read efficiency, slip, and max torque at every load.',
    realWorldTa: 'மோட்டார் தொழிற்சாலைகளில் முழு லோடு இல்லாமலேயே No-Load (இலவசச் சுழற்சி) மற்றும் Blocked-Rotor (பூட்டப்பட்ட ஷாஃப்ட்) என இரண்டு எளிய சோதனைகள் செய்து, அதிலிருந்து Circle Diagram வரைந்து முழு செயல்திறன், Power Factor, Slip, Max Torque ஆகியவற்றைப் படிக்கிறார்கள்!',
    analogy: 'Think of the Circle Diagram as a compass map built from just 2 survey pins (I0 and Is): every load point simply walks around the top arc of the circle!',
    deepTamil: 'Transformer-இன் OC & SC சோதனைகளும் Induction Motor-இன் No-Load & Blocked-Rotor சோதனைகளும் முற்றிலும் ஒரே கருத்துடையவை! ஆனால் Induction Motor-இல் காற்று-இடைவெளி (Air-gap) உள்ளதால் No-load மின்னோட்டம் I0, Full-load மின்னோட்டத்தில் 25–40% வரை மிக அதிகமாக இருக்கும் (Transformer-இல் வெறும் 2–5%!).',
    deepEnglish: 'Direct link to Transformers: No-Load test ↔ OC test; Blocked-Rotor test ↔ SC test. The big difference is the air gap — IM magnetizing current is 25–40% of rated current (versus only 2–5% in a transformer!).',
    examTrap: 'Because of the air gap, an induction motor has much lower no-load power factor and higher I0 than a transformer.'
  },
  'u5-l7-s5': {
    realWorldTitle: 'Diagnosing Slip & Rotor Heat in an Agricultural Pump',
    realWorldEn: 'If a 4-pole, 50 Hz pump runs at 1440 rpm under load, its slip is 4%, rotor current frequency is just fr = s·f = 2 Hz, and rotor copper loss equals exactly 4% of air-gap power!',
    realWorldTa: 'ஒரு 4-Pole, 50 Hz விவசாயப் பம்ப் 1440 rpm வேகத்தில் ஓடினால்: Ns = 1500 rpm, Slip s = 4%, Rotor மின்னோட்ட அதிர்வெண் வெறும் fr = s·f = 2 Hz மட்டுமே! மேலும் Rotor Copper Loss காற்று-இடைவெளித் திறனில் சரியாக 4% ஆகும்.',
    analogy: 'Rotor frequency fr = s·f is like watching a passing train from another moving train — the faster you match its speed, the slower the windows flash past!',
    deepTamil: 'மூன்று வரி குறுக்குவழி: (1) Ns = 120f/P, (2) s = (Ns − N)/Ns, (3) fr = s·f மற்றும் Pcu = s·Pg. இவ்வளவு எளிதாக எந்தக் கணக்கிலும் முழு மதிப்பெண் பெறலாம்!',
    deepEnglish: 'Fast 3-line workflow: compute Ns = 120f/P, then slip s = (Ns − N)/Ns, then rotor frequency fr = s·f and copper loss Pcu = s·Pg.',
    examTrap: 'At standstill (s = 1), rotor frequency equals supply frequency (fr = f = 50 Hz).'
  },

  // === LESSON 8: Induction Motor Starters, Speed Control & Braking ===
  'u5-l8-s1': {
    realWorldTitle: 'Star-Delta Starter Box on Village Borewells',
    realWorldEn: 'Look at the green/grey switch box beside a 10 HP agricultural pump: it starts in STAR (applying V/√3 per phase → 1/3 starting current & torque), then automatically clicks over to DELTA once near rated speed!',
    realWorldTa: '10 HP விவசாயப் பம்பின் அருகில் உள்ள ஸ்டார்ட்டர் பெட்டியைப் பாருங்கள்: முதலில் STAR இணைப்பில் (ஒரு பேஸுக்கு V/√3 → 1/3 மின்னோட்டம் & டார்க்) பாதுகாப்பாகத் தொடங்கும்; வேகம் எடுத்ததும் தானாகவே DELTA இணைப்புக்கு மாறிவிடும்!',
    analogy: 'DOL = full throttle launch (safe only up to ~5 HP). Star-Delta = gentle launch cutting both current and torque to one-third. Autotransformer = adjustable launch ratio (x² reduction!).',
    deepTamil: 'TNPSC-இல் மிகத் தெளிவாக ஒப்பிட வேண்டியது: Star-Delta-வில் I_line மற்றும் T_start இரண்டும் DOL-இல் சரியாக 1/3 பங்காகக் குறையும். Autotransformer (tapping ratio x)-இல் I_line மற்றும் T_start இரண்டும் x² மடங்காகக் குறையும் (உதா: x = 0.5 → 1/4 = 25%)!',
    deepEnglish: 'Compare cleanly: DOL → full V (up to ~5 HP). Star-Delta → I_line = (1/3)I_DOL and T_st = (1/3)T_DOL (requires 6 stator terminals brought out!). Autotransformer tapping x → both line current and torque scale by x².',
    examTrap: 'Star-Delta starter REQUIRES a delta-connected motor with all 6 stator winding leads accessible!'
  },
  'u5-l8-s2': {
    realWorldTitle: 'Inverter Air Conditioner & Metro Train VFD Drives',
    realWorldEn: 'Modern Inverter ACs, washing machines, and Chennai Metro trains use VFD (Variable Frequency Drive) V/f control — keeping the V/f ratio constant keeps magnetic flux Φ constant so torque stays smooth at every speed!',
    realWorldTa: 'இன்றைய Inverter AC, வாஷிங் மெஷின், மற்றும் சென்னை மெட்ரோ ரயில்களில் VFD (V/f Control) பயன்படுகிறது! மின்னழுத்தம் V மற்றும் அதிர்வெண் f ஆகியவற்றைச் சம விகிதத்தில் மாற்றுவதால் காந்தப் பாயம் Φ நிலையாக இருந்து, எல்லா வேகத்திலும் சீரான டார்க் கிடைக்கிறது.',
    analogy: 'Keep V/f constant like keeping fuel-air ratio constant in an engine — drop frequency alone without dropping voltage and the iron core saturates and overheats!',
    deepTamil: 'Slip-Power Recovery (Kramer மற்றும் Scherbius) முறைகள் Slip-Ring மோட்டார்களின் வீணாகும் Rotor திறனைத் திரும்பப் பெற்று செயல்திறனை உயர்த்துகின்றன. Kramer முறை Sub-synchronous வேகத்திற்கு மட்டுமே; Static Scherbius / Cycloconverter நவீன இரு-திசைக் கட்டுப்பாட்டிற்குப் பயன்படுகிறது.',
    deepEnglish: 'Keeping V/f constant maintains constant air-gap flux Φ (avoiding core saturation at low frequency and torque collapse at high frequency). Kramer and Scherbius recover slip power from wound-rotor motors instead of burning it in resistors.',
    examTrap: 'Never cut frequency f drastically without proportionally reducing V — flux Φ ∝ V/f would saturate the core!'
  },
  'u5-l8-s3': {
    realWorldTitle: 'Metro Escalator Holding & Conveyor Emergency Stop',
    realWorldEn: 'When a downhill mine conveyor overspeeds above Ns (negative slip s < 0), the motor automatically regenerates power back into the grid! For rapid stops on a drill press, DC dynamic braking injects steady DC into two stator phases.',
    realWorldTa: 'சுரங்கத்தில் கீழிறங்கும் Conveyor belt வேகம் Ns-ஐத் தாண்டினால் (s < 0), மோட்டார் தானாகவே Regenerative Braking மூலம் மின்சாரத்தைக் கிரிட்டிற்குத் திருப்பி அனுப்புகிறது! திடீர் நிறுத்தத்திற்கு இரண்டு ஸ்டேட்டர் முனைகளில் DC செலுத்தி DC Dynamic Braking செய்கிறார்கள்.',
    analogy: 'Regenerative = s < 0 (above Ns, generator mode). Plugging = swap 2 phases (s between 1 and 2, brutal stop!). DC Dynamic = stationary magnetic brake pad.',
    deepTamil: 'Plugging-இல் இரண்டு Stator Phase-களை மாற்றியவுடன் Slip மதிப்பு s = 2 − s ஆக உயர்ந்துவிடும் (கிட்டத்தட்ட s ≈ 2!). இதனால் வேகமாக நிறுத்த முடியும், ஆனால் சற்று நேரம் தாமதித்தால் மோட்டார் எதிர் திசையில் சுழலத் தொடங்கிவிடும் — எனவே Zero-Speed Switch கட்டாயம்!',
    deepEnglish: 'During plugging (swapping any two supply phases), effective slip jumps to (2 − s) ≈ 2! Use a zero-speed switch to disconnect supply the instant speed hits zero, or the motor will accelerate backward.',
    examTrap: 'Regenerative braking in a standard 3φ IM works ONLY when speed exceeds synchronous speed (s < 0).'
  },
  'u5-l8-s4': {
    realWorldTitle: 'Calculating Star-Delta Pump Starter Torque Drop',
    realWorldEn: 'If a 415 V pump has locked-rotor torque 180 N·m on DOL, switching to Star-Delta reduces starting torque to 60 N·m — engineers verify the load needs under 60 N·m to start without stalling!',
    realWorldTa: 'ஒரு 415 V பம்பிற்கு DOL-இல் 180 N·m டார்க் கிடைத்தால், Star-Delta ஸ்டார்ட்டரில் அது 60 N·m ஆகக் குறையும். ஆகவே பம்ப் சுழலத் தொடங்க 60 N·m-க்குக் குறைவான டார்க் போதுமா என்று பொறியாளர்கள் முன்னரே சரிபார்க்கிறார்கள்!',
    analogy: 'One simple fraction (1/3) governs both line current AND starting torque for Star-Delta.',
    deepTamil: 'கணக்கின் சூத்திரம்: T_st(Star) / T_st(Delta) = (V_phase,Y / V_phase,Δ)² = (1/√3)² = 1/3! அதேபோல் I_line(Star) / I_line(Delta) = 1/3. இரண்டும் 1/3 என்பதால் எளிதில் நினைவில் இருக்கும்.',
    deepEnglish: 'Clean derivation: torque scales as V_phase², so (1/√3)² = 1/3. Line current in star is I_phase,Y = I_phase,Δ/√3 while delta line current is √3·I_phase,Δ — so the ratio is also exactly 1/3!',
    examTrap: 'Phase current drops by 1/√3, while LINE current and starting TORQUE both drop by 1/3.'
  },

  // === LESSON 9: Single-Phase Motors, LIM, Hysteresis, Reluctance & Universal ===
  'u5-l9-s1': {
    realWorldTitle: 'Ceiling Fan With a Failed Capacitor',
    realWorldEn: 'Ever seen a ceiling fan hum loudly without spinning until you gently push a blade with a stick — and then it spins whichever way you pushed it? That proves Double Revolving Field Theory in your own bedroom!',
    realWorldTa: 'உங்கள் வீட்டு சீலிங் ஃபேன் Capacitor பழுதானால், வெறும் "ஹம்" சத்தம் மட்டுமே கேட்டுச் சுழலாமல் நிற்கும்! ஒரு குச்சியால் எந்தப் பக்கம் தள்ளி விட்டாலும் அந்தப் பக்கமே வேகமாகச் சுழலும் — இதுதான் Double Revolving Field Theory-க்கு நேரடி ஆதாரம்!',
    analogy: 'A single-phase pulsating magnet equals two equal athletes (forward + backward) pulling a rope equally hard at standstill — net torque = 0 until you nudge one side!',
    deepTamil: 'ஒற்றை-பேஸ் சப்ளை ஒரு நேரத்தில் முன்னும் பின்னும் அசையும் Pulsating field-ஐ மட்டுமே உருவாக்கும். அதை இரண்டு சமமான எதிர்-சுழல் புலங்களாகப் (Φm/2 முன்னோக்கி, Φm/2 பின்னோக்கி) பிரிக்கலாம். N = 0-இல் இரண்டின் Slip-உம் s = 1 என்பதால் T_net = Tf − Tb = 0! அதனால் 1φ IM தானே தொடங்குவதில்லை.',
    deepEnglish: 'Double revolving field theory splits a pulsating 1φ flux Φm into two counter-rotating waves of Φm/2 each. At standstill (N = 0), both have slip = 1, producing equal and opposite torques → ZERO starting torque until a phase shift breaks the tie!',
    examTrap: 'If rotor runs at slip s with respect to the forward field, its slip with respect to the backward field is (2 − s)!'
  },
  'u5-l9-s2': {
    realWorldTitle: 'Ceiling Fan, Fridge Compressor, Hair Dryer & Mixer Grinder',
    realWorldEn: 'Ceiling fan → Permanent Split Capacitor (PSC). Fridge/AC → Capacitor-Start/Run. Exhaust/table toy fan → Shaded-Pole. Mixer Grinder & Power Drill → Universal Motor (hits 12,000–20,000 rpm on AC or DC!).',
    realWorldTa: 'சீலிங் ஃபேன் → PSC (Capacitor) மோட்டார். பிரிட்ஜ் & ஏசி → Capacitor-Start/Run. சின்ன டேபிள் / எக்ஸாஸ்ட் ஃபேன் → Shaded-Pole மோட்டார். மிக்ஸி மற்றும் ட்ரில்லிங் மெஷின் → Universal மோட்டார் (12,000–20,000 rpm அதிவேகம்!).',
    analogy: 'Match the appliance to its motor: high speed & noise → Universal; quiet 24/7 fan → PSC; tiny cheap clock/hairdryer → Shaded-pole; tough compressor → Cap-Start.',
    deepTamil: 'மிக முக்கிய தேர்வுத் தகவல்: Shaded-Pole மோட்டாரில் சுழற்சித் திசையை மாற்ற முடியாது (Unshaded pole பகுதியிலிருந்து Shaded pole பகுதியை நோக்கி மட்டுமே சுழலும்)! Universal மோட்டார் AC மற்றும் DC இரண்டிலும் இயங்கும் ஒரே AC Series வகை மோட்டார் — ஆனால் சிறிய பிரஷ் தேய்மானம் இருக்கும்.',
    deepEnglish: 'Shaded-pole motors always rotate from the unshaded to the shaded portion of the pole — non-reversible by wiring! Universal motors (compensated AC series) run on both AC and DC, delivering the highest speed-to-weight ratio for mixers and power tools.',
    examTrap: 'Shaded-pole motor has the lowest efficiency & starting torque — NEVER used for compressors or pumps.'
  },
  'u5-l9-s3': {
    realWorldTitle: 'Maglev Train (LIM), Record Player (Hysteresis) & Timers (Reluctance)',
    realWorldEn: 'Linear Induction Motors propel airport shuttle/Maglev trains along flat tracks with zero gears. Hysteresis motors run ultra-quiet precision clocks & turntables (AE 2024 Q147). Reluctance motors lock precisely to grid frequency for textile timers.',
    realWorldTa: 'Maglev ரயில் மற்றும் விமான நிலைய ஷட்டில் வண்டிகளில் Linear Induction Motor (LIM) நேர்க்கோட்டு உந்துதல் தருகிறது. மிக அமைதியான துல்லிய கடிகாரங்கள் & ஆடியோ டர்ன்டேபிள்களில் Hysteresis மோட்டார் (AE 2024 Q147)! ஜவுளித் தொழிற்சாலை டைமர்களில் Reluctance மோட்டார் பயன்படுகிறது.',
    analogy: 'Slice a round motor along its radius and unroll it flat onto the street → that is a LIM pushing a train directly without wheels or gears!',
    deepTamil: 'Hysteresis மோட்டாரில் Rotor முற்றிலும் வழவழப்பான Chrome/Cobalt Steel உருளையாக இருக்கும் (Slots இல்லை, Teeth இல்லை, Winding இல்லை!). அதனால்தான் Cogging சுத்தமாக இல்லாமல் மிக அமைதியாகச் சுழலும். மேலும் இது Starting முதல் Synchronous speed வரை நிலையான டார்க்கைத் தருகிறது!',
    deepEnglish: 'Why is a Hysteresis motor completely silent? Its smooth hard-steel rotor has NO slots, NO teeth, and NO windings — torque comes purely from hysteresis lag angle δ between rotor magnetization and stator field. Ideal for audio/timing instruments!',
    examTrap: 'Hysteresis motor rotor = smooth, slotless, hard magnetic steel (high hysteresis loss, NOT low!).'
  },
  'u5-l9-s4': {
    realWorldTitle: 'Designing Maglev / Conveyor Track Pole Pitch',
    realWorldEn: 'Notice that LIM synchronous velocity vs = 2·τ·f depends ONLY on pole pitch τ and supply frequency f — completely independent of the total number of poles along the track!',
    realWorldTa: 'கவனிக்க வேண்டிய அற்புதம்: LIM-இன் நேர்க்கோட்டு வேகம் vs = 2·τ·f என்பது Pole Pitch (τ) மற்றும் Frequency (f) இரண்டை மட்டுமே சார்ந்தது — தண்டவாளத்தில் எத்தனை துருவங்கள் உள்ளன என்பதைச் சார்ந்ததில்லை!',
    analogy: 'Just like stride length × steps per second gives walking speed — (2τ) is one full wave cycle, × f gives speed in m/s!',
    deepTamil: 'எளிய மாற்றத்தைக் கவனியுங்கள்: Pole pitch cm-இல் கொடுத்தால் முதலில் meter-ஆக மாற்றவும் (×10⁻²). பிறகு vs = 2·τ·f (m/s). km/h-இல் கேட்டால் 3.6 ஆல் பெருக்கவும்! Actual speed v = (1 − s)·vs.',
    deepEnglish: 'Convert pole pitch τ to meters first! Linear synchronous speed vs = 2τf (m/s); multiply by 3.6 for km/h. Actual linear speed is simply v = (1 − s)·vs.',
    examTrap: 'Do NOT plug P (number of poles) into vs = 2τf — LIM speed is independent of P!'
  },

  // === LESSON 10: Alternators Construction, Winding Factors, VR & Parallel Op ===
  'u5-l10-s1': {
    realWorldTitle: 'Neyveli Thermal (Cylindrical) vs Mettur Hydro (Salient-Pole)',
    realWorldEn: 'High-speed steam turbines at Neyveli / North Chennai (3000 rpm, 2-pole) use sleek long Cylindrical rotors for mechanical strength. Slow water turbines at Mettur / Kundah (150–500 rpm, 12–40 poles) use wide, short Salient-Pole rotors!',
    realWorldTa: 'நெய்வேலி மற்றும் வடசென்னை அனல் மின் நிலையங்களில் 3000 rpm (2-pole) வேகத்திற்கு நீண்ட, மெல்லிய Cylindrical (Non-salient) Rotor பயன்படுகிறது. மேட்டூர் மற்றும் குந்தா நீர்மின் நிலையங்களில் (150–500 rpm, பல துருவங்கள்) அகலமான Salient-Pole Rotor பயன்படுகிறது!',
    analogy: 'Cylindrical = slim bullet rocket (aerodynamic for 3000 rpm). Salient-pole = wide waterwheel (plenty of room for 24–40 poles at slow river speeds).',
    deepTamil: 'ஏன் Winding Factor (Kw = Kp × Kd) 1-ஐ விடக் குறைவாக உள்ளது? Short-pitching (Kp = cos α/2) ஹார்மோனிக் அலைகளை நீக்கி சுத்தமான சைன் அலையைத் தருகிறது; Distributing (Kd) காயில்களைப் பல ஸ்லாட்டுகளில் பரப்பி வெப்பச் சமநிலையைத் தருகிறது. இதனால் EMF சற்றுக் குறைந்தாலும் மின்சாரத்தின் தரம் உயர்கிறது!',
    deepEnglish: 'Why sacrifice a bit of EMF via Kp < 1 and Kd < 1? Short-pitching (Kp = cos α/2) cancels troublesome harmonics for a pure sine wave, while distributed slots (Kd) prevent localized hot spots and reduce harmonic ripple.',
    examTrap: 'Short-pitching improves waveform purity; it makes Kw < 1 (always slightly less than unity).'
  },
  'u5-l10-s2': {
    realWorldTitle: 'Substation Voltage Regulation Accuracy (AE 2024 Q143)',
    realWorldEn: 'Because testing a 500 MW alternator at full load in a factory is impossible, engineers run Open-Circuit (OCC) and Short-Circuit (SCC) tests to predict Voltage Regulation using EMF (pessimistic), MMF (optimistic), or ZPF Potier (most accurate!).',
    realWorldTa: '500 MW ஆல்டர்னேட்டரைத் தொழிற்சாலையில் முழு லோடில் சோதிக்க முடியாது! எனவே OCC மற்றும் SCC சோதனை மூலம் EMF (அதிகபட்ச மதிப்பு / pessimistic), MMF (குறைந்த மதிப்பு / optimistic), மற்றும் ZPF Potier (மிகத் துல்லியமானது!) முறைகளில் VR கணக்கிடப்படுகிறது.',
    analogy: 'EMF method over-estimates drop (worst-case safety margin), MMF under-estimates drop (optimistic), and ZPF hits the bullseye!',
    deepTamil: 'மூன்று முறைகளையும் வரிசையாக மனதில் வையுங்கள்: VR (EMF) > VR (ZPF) > VR (MMF). Armature Reaction சுருக்கமும் மிக முக்கியம்: ZPF Lagging → Demagnetizing (VR மிக அதிகம், +ve); ZPF Leading → Magnetizing (VR எதிர்மறை −ve!); Unity PF → Cross-magnetizing!',
    deepEnglish: 'Order of predicted regulation: EMF (pessimistic, highest) > ZPF Potier (most accurate) > MMF (optimistic, lowest). Remember alternator AR reverses motor intuition: ZPF lagging is demagnetizing (+ve VR), ZPF leading is magnetizing (−ve VR)!',
    examTrap: 'EMF method = pessimistic (assumes unsaturated Xs); MMF method = optimistic.'
  },
  'u5-l10-s3': {
    realWorldTitle: 'Power Grid Stability & Maximum Pull-Out Power',
    realWorldEn: 'Every grid transmission tie-line transfers active power according to P = (E·V/Xs)·sin δ. Grid operators keep load angle δ well below 30°–45° so a sudden lightning fault won’t push δ past 90° and trip the generator out of step!',
    realWorldTa: 'மின் கட்டமைப்பு (Grid) எப்போதும் P = (E·V/Xs)·sin δ சமன்பாட்டின் படி திறனை அனுப்புகிறது! இடி அல்லது பழுது ஏற்படும்போது இயந்திரம் ஒத்திசைவை (Synchronism) இழக்காமல் இருக்க Load angle δ-வை 30°–45°-க்குள்ளேயே பாதுகாப்பாக வைத்திருப்பார்கள்.',
    analogy: 'Think of δ as stretching a rubber band linking rotor and grid: pull farther (δ↑) for more power, peak pull at 90° — pull past 90° and the band snaps (loss of synchronism)!',
    deepTamil: 'Salient-Pole இயந்திரத்தில் கூடுதலாக Reluctance Power (sin 2δ உறுப்பு!) சேர்வதால், Excitation பூஜ்ஜியமானாலும் (E = 0) சிறிய அளவு திறனை அனுப்ப முடியும்! மேலும் Maximum Power, δ = 90°-க்குச் சற்று முன்னதாகவே கிடைக்கும்.',
    deepEnglish: 'In cylindrical rotors, Pmax occurs exactly at δ = 90°. In salient-pole machines, reluctance power (proportional to sin 2δ) adds extra torque, shifting peak power slightly below 90° and keeping synchronizing power intact even at low excitation!',
    examTrap: 'Reluctance power depends on sin(2δ) — it peaks at δ = 45°, NOT 90°!'
  },
  'u5-l10-s4': {
    realWorldTitle: 'Synchronizing a Power Plant Unit to the National Grid',
    realWorldEn: 'Before closing the main breaker onto the live Tamil Nadu grid, engineers check the synchroscope needle (equal V, equal f, same phase sequence, zero phase angle!). Afterward: Governor steam valve controls Active Power (MW), Field Excitation controls Reactive Power (MVAR)!',
    realWorldTa: 'தமிழ்நாடு மின் கட்டமைப்பில் ஒரு புதிய ஜெனரேட்டரை இணைப்பதற்கு முன் Synchroscope மூலம் சம வோல்டேஜ், சம Frequency, ஒரே Phase sequence, மற்றும் பூஜ்ஜிய கோணத்தைச் சரிபார்க்கிறார்கள். இணைந்த பிறகு: Governor (நீராவி வால்வு) Active Power (MW)-ஐயும், Field Excitation Reactive Power (MVAR / PF)-ஐயும் கட்டுப்படுத்தும்!',
    analogy: 'Merging onto a fast highway (Infinite Bus): match speed (frequency) & lane (phase) first! Once merged, gas pedal (governor) shifts MW; steering tilt (excitation) shifts MVAR!',
    deepTamil: 'மிகப் பிரபலமான தேர்வுக் கேள்வி: Infinite Bus-உடன் இணைந்த ஆல்டர்னேட்டரின் Excitation-ஐ மட்டும் மாற்றினால் Active Power (P) மாறுமா? மாறாது! வெறும் Reactive Power (Q) மற்றும் Power Factor மட்டுமே மாறும்! Active Power (P)-ஐ மாற்ற Governor (Steam/Water input)-ஐ மட்டுமே மாற்ற வேண்டும்.',
    deepEnglish: 'Golden infinite-bus decoupling rule: adjusting Governor (steam/water valve) changes ACTIVE power (kW/MW) only. Adjusting DC Field Excitation changes REACTIVE power (kVAR/MVAR) and power factor only!',
    examTrap: 'Voltage & Frequency of an infinite bus NEVER change — regardless of one unit’s excitation or governor tweak.'
  },
  'u5-l10-s5': {
    realWorldTitle: 'Designing Pure Sine-Wave Generator Coils',
    realWorldEn: 'By shortening coil span by just 36° (chording α = 36° for 5th harmonic, or α = 30° for 3rd harmonic), alternator designers erase harmonic heating from the generated wave right inside the slot geometry!',
    realWorldTa: 'காயில் இடைவெளியை வெறும் 36° சுருக்குவதால் (α = 180°/5 = 36°), 5-வது ஹார்மோனிக் முற்றிலும் நீக்கப்படுகிறது! இதனால் மின்சாரம் சுத்தமான சைன் அலையாக உருவாகிறது.',
    analogy: 'Like noise-cancelling headphones using opposite phase geometry to erase the n-th harmonic wave completely.',
    deepTamil: 'ஒரு வரி சூத்திரம்: n-வது ஹார்மோனிக்கை நீக்க Short-pitch கோணம் α = 180° / n! ஆகவே 3rd → 60°, 5th → 36°, 7th → 25.7°. (மேலும் 3rd harmonic Star-Delta இணைப்பிலும் நீங்கிவிடுவதால் நடைமுறையில் 5th மற்றும் 7th-ஐ நீக்குவார்கள்!)',
    deepEnglish: 'Instant rule: to kill the n-th harmonic completely, set chording angle α = 180° / n (so Kp,n = cos(n·α/2) = cos 90° = 0!). 3rd → 60°, 5th → 36°, 7th → 25.7°.',
    examTrap: 'Remember to divide 180° by n (NOT 360°!) because cos(n·α/2) hits zero at 90°.'
  },

  // === LESSON 11: Synchronous Motor, V-Curves, Damper, PMSM, BLDC & Stepper ===
  'u5-l11-s1': {
    realWorldTitle: 'Industrial Substation Synchronous Condenser (AE 2024 Q144)',
    realWorldEn: 'Large factories and EHV substations spin an unloaded, over-excited synchronous motor (Synchronous Condenser) purely to inject leading reactive power — raising plant power factor from 0.75 lag to 0.98 and slashing electricity penalties!',
    realWorldTa: 'பெரிய தொழிற்சாலைகளிலும் EHV சப்ஸ்டேஷன்களிலும் லோடு இல்லாத Over-Excited Synchronous Motor (Synchronous Condenser)-ஐச் சுழல விட்டு Leading Reactive Power உருவாக்குகிறார்கள் — இதனால் Power Factor 0.75-இலிருந்து 0.98 ஆக உயர்ந்து EB அபராதம் தவிர்க்கப்படுகிறது!',
    analogy: 'Under-excited = acts like an inductor (lagging PF). Normal excitation = pure resistor (unity PF). Over-excited = acts like a giant adjustable capacitor bank (leading PF)!',
    deepTamil: 'V-Curve (Ia vs If) வடிவத்தில் அடிப்புள்ளி Unity PF (மிகக் குறைந்த மின்னோட்டம்!). இடது பக்கம் Under-excited (Lagging PF); வலது பக்கம் Over-excited (Leading PF). Inverted V-Curve (cos φ vs If) தலைகீழ் V போல ఉச்சியில் Unity PF-ஐக் காட்டும்!',
    deepEnglish: 'Key contrast: on a Synchronous MOTOR, over-excitation produces LEADING PF (acts as a capacitor / synchronous condenser). On an Alternator, over-excitation supplies lagging reactive power to the grid.',
    examTrap: 'V-curve plots Armature Current Ia (y-axis) vs Field Current If (x-axis) at constant power — minimum Ia is ALWAYS at unity PF.'
  },
  'u5-l11-s2': {
    realWorldTitle: 'Smooth Damper Bars Inside Every Big Synchronous Motor (AE 2024 Q145)',
    realWorldEn: 'Copper damper bars embedded in pole faces act like a hidden squirrel-cage rotor during start-up (giving induction starting torque!) and vanish electrically once N = Ns — waking up instantly only if sudden load shocks cause hunting oscillations!',
    realWorldTa: 'Synchronous மோட்டாரின் Pole faces-இல் பதிக்கப்பட்ட தாமிர Damper bars தொடங்கும் போது ஒரு மறைந்த Squirrel-Cage போலச் செயல்பட்டு மோட்டாரைத் தொடங்குகின்றன! N = Ns அடைந்ததும் செயலற்றிருக்கும்; திடீர் லோடு அதிர்வு (Hunting) வந்தால் மட்டுமே மீண்டும் விழித்து அதிர்வை அடக்கும்!',
    analogy: 'Damper winding works like car shock absorbers: silent on smooth highway cruising (N = Ns), immediately absorbing bumps whenever load surges cause hunting!',
    deepTamil: 'Synchronous மோட்டார் ஏன் தானே தொடங்குவதில்லை? ஏனெனில் 50 Hz ஸ்டேட்டர் காந்தப் புலம் விநாடிக்கு 50 முறை திசை மாறுவதால், கனமான Rotor முதலில் முன்னால் தள்ளப்பட்டு 10 ms-க்குள் பின்னால் இழுக்கப்படுகிறது — Inertia காரணமாக Average starting torque பூஜ்ஜியம்! Damper winding மட்டுமே இந்தத் தடையைத் தீர்க்கிறது.',
    deepEnglish: 'Double duty of damper winding: (1) provides starting torque as an induction squirrel cage when N < Ns, and (2) damps mechanical oscillations (hunting) around synchronous speed via Lenz’s law when N swings slightly above or below Ns.',
    examTrap: 'In steady-state locked operation (N = Ns, no hunting), current in the damper winding is ZERO.'
  },
  'u5-l11-s3': {
    realWorldTitle: 'Electric Cars (PMSM) vs Electric Scooters & Drones (PMBLDC)',
    realWorldEn: 'High-efficiency EV sedans (Tesla, Nexon EV) run PMSM motors with smooth sinusoidal back-EMF for whisper-quiet torque. E-scooters, ceiling BLDC fans, and drones run PMBLDC motors with trapezoidal back-EMF and simple Hall-sensor commutation!',
    realWorldTa: 'நவீன மின்சாரக் கார்களில் (EV Cars) மிக அமைதியான மற்றும் சீரான டார்க் தரும் Sinusoidal Back-EMF கொண்ட PMSM மோட்டார்கள் இயங்குகின்றன! அதேபோல் E-Scooter, BLDC சீலிங் ஃபேன் மற்றும் ட்ரோன்களில் Trapezoidal Back-EMF கொண்ட PMBLDC மோட்டார்கள் பயன்படுகின்றன!',
    analogy: 'PMSM = symphony orchestra (smooth sine current & zero ripple). PMBLDC = crisp digital drumbeat (trapezoidal wave, 120° Hall switching, super compact & efficient!).',
    deepTamil: 'ஒரே வரியில் வித்தியாசம்: இரண்டிலும் Permanent Magnet Rotor மற்றும் Electronic Inverter தான் உள்ளன (பிரஷ் இல்லை!). ஆனால் PMSM = Sinusoidal Back-EMF + Vector Control (FOC); PMBLDC = Trapezoidal Back-EMF + 120° 6-Step Hall-sensor switching!',
    deepEnglish: 'Exam comparison: both are brushless permanent-magnet synchronous drives. PMSM uses sinusoidal back-EMF & sine currents (minimal torque ripple, EV traction); PMBLDC uses trapezoidal back-EMF & quasi-square 120° Hall-switched currents (fans, scooters, drones).',
    examTrap: 'PMBLDC is powered by a DC link via an electronic inverter — NOT directly from mains DC like a brushed motor!'
  },
  'u5-l11-s4': {
    realWorldTitle: '3D Printers, CNC Routers & ATM Cash Dispensers (AE 2024 Q141–Q142)',
    realWorldEn: 'Every time a 3D printer nozzle lands to 0.01 mm precision, or an ATM counts out an exact number of notes without an encoder feedback wire, a Hybrid Stepper Motor is clicking through fixed discrete steps!',
    realWorldTa: '3D பிரிண்டர் முனை 0.01 mm துல்லியமாக நகர்வதும், ATM இயந்திரம் சரியாக ரூபாய் நோட்டுகளை எண்ணுவதும் எந்தவொரு Feedback Encoder-உம் இல்லாமல் Hybrid Stepper Motor-இன் துல்லியமான கோணப் படிகள் (Discrete steps) மூலமே நடக்கிறது!',
    analogy: 'Like the second hand of a quartz wall clock ticking exactly 1 step per digital pulse — count 200 pulses and you know it rotated precisely 360°!',
    deepTamil: 'மூன்று வகைகள்: (1) Variable Reluctance (VR) — rotor காந்தமல்லாதது, Holding torque இல்லை; (2) Permanent Magnet (PM) — பெரிய step angle (7.5°–15°); (3) Hybrid Stepper — இரண்டும் கலந்தது, மிகத் துல்லியமான 1.8° step angle (ஒரு சுற்றுக்கு 200 படிகள்)!',
    deepEnglish: 'Stepper motors operate open-loop (no encoder needed!): send exact pulse counts for exact position. Hybrid steppers dominate CNC & 3D printing with tiny 1.8° step angles (200 steps/rev) and strong holding torque.',
    examTrap: 'Only PM and Hybrid steppers have detent/holding torque when unenergized — Variable Reluctance does not!'
  },
  'u5-l11-s5': {
    realWorldTitle: 'Controlling CNC Table Speed via Microcontroller Pulses',
    realWorldEn: 'A 1.8° hybrid stepper receives 1000 pulses/second from an Arduino or PLC → Steps/rev = 360/1.8 = 200 → Shaft speed = (1000 / 200) × 60 = 300 rpm precisely!',
    realWorldTa: 'ஒரு 1.8° Hybrid Stepper மோட்டாருக்கு PLC-இலிருந்து விநாடிக்கு 1000 Pulses கொடுத்தால்: ஒரு சுற்றுக்கு 360 / 1.8 = 200 படிகள் → வேகம் = (1000 / 200) × 60 = சரியாக 300 rpm!',
    analogy: 'Pulse frequency f sets speed (rpm = f × β / 6); total pulse count sets exact final angle!',
    deepTamil: 'இரண்டு எளிய சூத்திரங்களை எப்போதும் சேர்த்துப் படியுங்கள்: (1) Step angle β = 360° / (m·Nr) அல்லது (Ns − Nr)/(Ns·Nr) × 360°; (2) Shaft speed (rpm) = (f × 60) / (360 / β) = (f × β) / 6! மிக எளிமையாக 10 நொடிகளில் விடை கிடைக்கும்.',
    deepEnglish: 'Twin AE exam formulas: (1) β = 360° / (m·Nr) for multi-stack/VR or (Ns−Nr)·360°/(Ns·Nr) for vernier; (2) Speed N (rpm) = (Pulse frequency f × Step angle β) / 6.',
    examTrap: 'Check whether the formula asks for speed in rps (f / steps_per_rev) or rpm (multiply rps by 60!).'
  }
};
