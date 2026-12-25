// Detailed Real-Lecturer Explanations + Practical Real-World Examples
// Part 1: Unit V Lessons 1–6 (DC Machines & Transformers — 32 scenes)

export const UNIT5_EXAMPLES_PART1 = {
  // === LESSON 1: DC Machine Construction, Windings, EMF, Excitation, AR & Commutation ===
  'u5-l1-s1': {
    realWorldTitle: 'Car Starter Motor & Train Traction Motor',
    realWorldEn: 'Inside a car starter motor or old Indian Railways DC locomotive, the heavy cast-steel outer shell is the Yoke protecting the poles, while soft-iron laminated armature discs spin on ball bearings to prevent overheating from eddy currents.',
    realWorldTa: 'கார் ஸ்டார்ட்டர் மோட்டார் மற்றும் பழைய ரயில் DC என்ஜினின் வெளிப்புற இரும்பு ஓடு தான் Yoke. உள்ளே உள்ள மெல்லிய Silicon Steel தகடுகள் (Armature laminations) Eddy Current வெப்பத்தைத் தடுக்கின்றன; Carbon brushes மின்சாரத்தைச் சுழலும் காயிலுக்கு அனுப்புகின்றன.',
    analogy: 'Think of the Yoke as a protective ribcage, Poles as magnets holding the air-gap highway, and the Commutator as a mechanical traffic switcher flipping AC to DC every half-turn.',
    deepTamil: 'முக்கியமாக இரண்டு கேள்விகள்: ஏன் Armature-ஐ மட்டும் laminate செய்கிறோம்? ஏனெனில் Armature சுழலும் போது காந்தப் புலம் தொடர்ந்து மாறுகிறது; இதனால் Eddy Current இழப்பு ஏற்பட்டு சூடாகும். அதனால் 0.35 முதல் 0.5 mm மெல்லிய Silicon Steel தகடுகளாக அமைக்கிறோம். ஆனால் Yoke மற்றும் Poles-இல் DC நிலையான காந்தப் புலம் உள்ளதால் laminate செய்ய வேண்டியதில்லை.',
    deepEnglish: 'Why laminate the armature core while keeping the yoke solid? Because the armature rotates continuously through alternating north and south poles, causing cyclic flux reversal and eddy-current heating. Thin 0.35–0.5 mm silicon steel laminations break eddy paths, while the yoke carries steady DC flux.',
    examTrap: 'Armature core is laminated silicon steel (NOT solid steel); Yoke is solid cast steel (large machines) or cast iron (small machines).'
  },
  'u5-l1-s2': {
    realWorldTitle: 'Electroplating Plant vs High-Voltage DC Testing',
    realWorldEn: 'An electroplating factory needs huge current (500 A) at low voltage (6–12 V), so it uses Lap winding (A = P). A high-voltage DC laboratory generator needs higher voltage at low current, so it uses Wave winding (A = 2).',
    realWorldTa: 'Electroplating தொழிற்சாலையில் குறைந்த வோல்டேஜ் (6–12 V) ஆனால் மிக அதிக மின்னோட்டம் (500 A) தேவை — அதற்கு Lap winding (A = P) சிறந்த தேர்வு. அதே போல் அதிக வோல்டேஜ் ஆனால் குறைந்த மின்னோட்டம் தேவைப்படும் இடங்களில் Wave winding (A = 2) பயன்படுகிறது.',
    analogy: 'Lap winding is like connecting 4 garden pipes side by side (high flow/current, same pressure/voltage). Wave winding connects them end-to-end in 2 long lines (high pressure/voltage, lower flow).',
    deepTamil: 'எளிமையாக நினைவில் கொள்ளுங்கள்: L-A-P என்றால் A = P (பல இணையான பாதைகள் → அதிக மின்னோட்டம்!). W-A-V-E என்றால் எப்போதும் A = 2 (துருவங்கள் எத்தனையானாலும் இரண்டு பாதைகள் மட்டுமே → அதிக வோல்டேஜ்!). அதனால் ஒரு 6-Pole இயந்திரத்தில் Lap என்றால் A = 6, Wave என்றால் A = 2.',
    deepEnglish: 'Memory hook: Lap gives A = P parallel paths so currents add up for low-voltage high-current service. Wave always gives A = 2 regardless of pole count, so conductor EMFs add in series for high-voltage low-current applications.',
    examTrap: 'In Wave winding, A is ALWAYS 2 (even for 8 poles!), whereas in Lap winding A = P (for simplex winding).'
  },
  'u5-l1-s3': {
    realWorldTitle: 'Bicycle Dynamo & Speedometer Scaling',
    realWorldEn: 'On a bicycle dynamo, pedaling faster (increasing N) directly brightens the headlight bulb because generated EMF E is directly proportional to speed N (E ∝ ΦN).',
    realWorldTa: 'சைக்கிள் டைனமோவில் பெடலை வேகமாக மிதித்தால் (N அதிகரித்தால்) ஹெட்லைட் வெளிச்சம் அதிகமாகிறது — ஏனென்றால் உருவாகும் EMF, வேகம் N மற்றும் காந்தப் பாயம் Φ ஆகியவற்றுக்கு நேர்விகிதத்தில் உள்ளது (E = ΦZNP / 60A).',
    analogy: 'EMF is like water pressure created by a spinning turbine: spin faster (N↑) or use stronger blades (Φ↑) and you push harder (E↑).',
    deepTamil: 'ஒரு ஜெனரேட்டர் உருவான பிறகு Z, P, A, 60 ஆகிய அனைத்தும் மாறிலிகள்! ஆகவே E = k·Φ·N மற்றும் டார்க் T = k·Φ·Ia. இந்த இரண்டு எளிய விகிதங்கள் தெரிந்தாலே DC இயந்திரக் கணக்குகளில் 80 சதவீதத்தைக் காகிதமின்றித் தீர்க்க முடியும்.',
    deepEnglish: 'Once a machine is built, Z, P, A, and 60 are fixed constants, reducing everything to E ∝ ΦN and T ∝ ΦIa. Mastering these two proportionalities unlocks nearly 80% of TNPSC AE DC machine questions.',
    examTrap: 'Torque depends on flux Φ and armature current Ia (NOT speed N directly); EMF depends on Φ and speed N.'
  },
  'u5-l1-s3b': {
    realWorldTitle: 'Suburban Train, Welding Set & Elevator Drives',
    realWorldEn: 'Series motors power traction cranes & hoists (huge starting torque ∝ Ia²). Shunt motors run lathes & printing presses (nearly constant speed). Compound generators light up distant railway coaches with steady terminal voltage.',
    realWorldTa: 'ரயில், கிரேன் மற்றும் எலிவேட்டர்களில் மிக அதிக Starting Torque (T ∝ Ia²) தேவைப்படுவதால் DC Series Motor பயன்படுகிறது. லேத் மெஷின் மற்றும் பிரிண்டிங் பிரஸ்ஸில் நிலையான வேகம் தேவை — அதற்கு Shunt Motor. நீண்ட தூர லோடுக்கு நிலையான வோல்டேஜ் தர Compound Generator பயன்படுகிறது.',
    analogy: 'Shunt = steady marathon runner (constant pace). Series = weightlifter (huge torque at lift-off, dangerously fast if empty!). Compound = smart hybrid combining both strengths.',
    deepTamil: 'கவனிக்க வேண்டிய மிக முக்கிய எச்சரிக்கை: DC Series Motor-ஐ ஒருபோதும் லோடு இல்லாமல் (No-Load) இயக்கக் கூடாது! ஏனெனில் No-load-இல் Ia ≈ 0 ஆகும்போது Φ ≈ 0 ஆகி, N ∝ 1/Φ என்பதால் வேகம் கட்டுப்பாடின்றி உயர்ந்து Rotor சிதறிவிடக்கூடும்.',
    deepEnglish: 'Critical safety rule: never start a DC series motor without mechanical load! Because field current equals armature current, near-zero load collapses flux Φ and drives speed N ∝ Eb/Φ to destructive runaway levels.',
    examTrap: 'NEVER run a DC series motor on no-load — use gear/direct coupling, never a belt drive that could snap!'
  },
  'u5-l1-s4': {
    realWorldTitle: 'Sparking Inside Heavy Drill & Grinder Motors',
    realWorldEn: 'When you press a heavy-duty power drill deep into concrete, load current surges and you often see brighter bluish sparks at the carbon brushes — that is armature reaction shifting the Magnetic Neutral Axis (MNA)!',
    realWorldTa: 'கான்கிரீட் சுவரில் ட்ரில்லிங் மெஷினை அழுத்தும்போது லோடு மின்னோட்டம் உயரும்; உடனே கார்பன் பிரஷ் இடத்தில் நீலத் தீப்பொறி அதிகமாகத் தெரியும் — காரணம் Armature Reaction-ஆல் MNA (Magnetic Neutral Axis) சுழலும் திசையில் நகர்வதே!',
    analogy: 'Imagine a straight river (main flux) hit sideways by a strong cross-wind (armature flux) — the water bends sideways (cross-magnetizing) and slows slightly overall (demagnetizing).',
    deepTamil: 'இரண்டு விளைவுகள் நிகழ்கின்றன: ஒன்று Cross-magnetizing — இது காந்தப் பாயத்தை வளைத்து MNA-வை நகர்த்துகிறது (Generator-இல் சுழற்சித் திசையிலும், Motor-இல் எதிர் திசையிலும்!). மற்றொன்று Demagnetizing — இது முக்கியக் காந்தப் பாயத்தைக் குறைக்கிறது. இதைத் தடுக்க Compensating Winding-ஐ Pole Face-இல் Armature உடன் தொடராக (series) அமைக்கிறோம்.',
    deepEnglish: 'Armature flux creates two effects: cross-magnetization (distorts flux & shifts MNA forward in a generator, backward in a motor) and demagnetization (weakens net flux per pole). Compensating windings placed in pole faces in series with the armature cancel this distortion locally.',
    examTrap: 'MNA shifts WITH rotation in a generator, and AGAINST rotation in a motor.'
  },
  'u5-l1-s5': {
    realWorldTitle: 'High-Resistance Carbon Brushes & Interpoles in Cranes',
    realWorldEn: 'Industrial crane DC motors use narrow Interpoles (commutating poles) bolted between main poles and high-resistance graphite brushes to keep commutation spark-free even during sudden reversing surges.',
    realWorldTa: 'தொழிற்சாலை கிரேன் DC மோட்டார்களில் முக்கிய துருவங்களுக்கு நடுவே மெல்லிய Interpoles (commutating poles) பொருத்தப்பட்டிருக்கும்; மேலும் High-resistance carbon brushes பயன்படுத்தப்பட்டு sudden reversing நேரத்திலும் தீப்பொறி தடுக்கப்படுகிறது.',
    analogy: 'Think of current reversing in a coil like a car doing a U-turn at high speed — reactance voltage (L·di/dt) fights the turn; interpoles act as banked curves guiding the reversal smoothly.',
    deepTamil: 'Commutation என்பது ஒரு காயில் பிரஷைத் தாண்டும்போது அதன் மின்னோட்டம் +Ic-இலிருந்து -Ic ஆக மாறும் செயல். Inductance காரணமாக ஏற்படும் Reactance Voltage (L·di/dt) தீப்பொறியை உருவாக்குகிறது. Generator-இல் Interpole polarity அடுத்த Main Pole polarity-ஆகவும், Motor-இல் முந்தைய Main Pole polarity-ஆகவும் இருக்கும்!',
    deepEnglish: 'Sparking comes from reactance voltage L(di/dt) opposing current reversal inside the short-circuited coil under a brush. Interpoles (wired in series with armature) inject an opposing EMF: same polarity as the next main pole in a generator, and previous main pole in a motor.',
    examTrap: 'Generator interpole polarity = AHEAD (next) main pole; Motor interpole polarity = BEHIND (previous) main pole.'
  },
  'u5-l1-s6': {
    realWorldTitle: 'Nameplate Verification During Substation Commissioning',
    realWorldEn: 'Field engineers verify DC exciter generator EMF ratings before synchronizing by plugging pole count, total conductors, rated speed, and flux per pole directly into E = ΦZNP/60A.',
    realWorldTa: 'சப்ஸ்டேஷனில் DC Exciter ஜெனரேட்டரை இயக்குவதற்கு முன் பொறியாளர்கள் பெயர்ப்பலகை (Nameplate) மதிப்புகளான P, Z, N, Φ ஆகியவற்றை E = ΦZNP/60A சமன்பாட்டில் பொருத்தி சரிபார்க்கிறார்கள்.',
    analogy: 'Treat numericals like a 3-box recipe: (1) List Given & convert mWb to Wb, (2) Check Lap vs Wave for A, (3) Substitute and double-check units.',
    deepTamil: 'இந்தக் கணக்கில் கவனிக்க வேண்டிய பொன்விதி: Flux மதிப்பு 20 mWb என்று கொடுத்திருந்தால் உடனே 0.02 Wb என மாற்ற வேண்டும்! அடுத்து Lap Winding என்பதால் A = P = 4. எனவே P மற்றும் A ஒன்றையொன்று ரத்து செய்துவிடும்; கணக்கு மிக எளிதாக முடிந்துவிடும்.',
    deepEnglish: 'Always convert milli-webers (mWb) to webers (×10⁻³) first! For simplex Lap winding, A equals P, so P/A cancels cleanly to 1 — drastically cutting calculation errors under exam time pressure.',
    examTrap: 'Forgetting to convert mWb → Wb (10⁻³) is the #1 arithmetic mistake in DC EMF problems.'
  },

  // === LESSON 2: DC Generator & Motor Characteristics ===
  'u5-l2-s1': {
    realWorldTitle: 'Portable Diesel DC Welding Generator Self-Build-Up',
    realWorldEn: 'A self-excited DC shunt generator in a remote site starts with just 5–10 V from residual magnetism; if polarity is reversed or field resistance exceeds critical Rc, the generator refuses to build up voltage!',
    realWorldTa: 'தொலைதூர தளத்தில் உள்ள DC Shunt Generator-இல் தொடக்கத்தில் 5–10 V மட்டுமே Residual Magnetism மூலம் கிடைக்கும். Field resistance-ஐ Critical Resistance (Rc)-ஐ விடக் குறைவாக வைத்தால் மட்டுமே முழு வோல்டேஜ் (220 V) படிப்படியாக உருவாகும்.',
    analogy: 'Self-excitation is like a snowball rolling downhill: residual magnetism is the tiny starter snowball, and low field resistance lets it grow until magnetic saturation caps the size.',
    deepTamil: 'Self-excited DC Generator வோல்டேஜ் Build-up ஆக 4 நிபந்தனைகள் கட்டாயம்: (1) Residual magnetism இருக்க வேண்டும், (2) Field winding சரியான திசையில் இணைந்திருக்க வேண்டும், (3) Field resistance < Critical resistance (Rc), (4) வேகம் > Critical speed (Nc). இதில் ஒன்று தவறினாலும் வோல்டேஜ் ஏறாது!',
    deepEnglish: 'Four mandatory conditions for self-excitation voltage build-up: residual magnetism present, correct field-terminal polarity (aiding residual flux), total field resistance below critical resistance Rc, and prime-mover speed above critical speed Nc.',
    examTrap: 'If a DC shunt generator fails to build up after repair, the most common fix is "flashing the field" or swapping field leads.'
  },
  'u5-l2-s2': {
    realWorldTitle: 'Data-Center Battery Banks & Parallel DC Busbars',
    realWorldEn: 'Industrial DC power stations run shunt generators in parallel because their slightly drooping voltage curve naturally forces an overloaded unit to drop its share so its partner picks up load automatically.',
    realWorldTa: 'தொழிற்சாலை DC சப்ளை நிலையங்களில் Shunt ஜெனரேட்டர்களை இணையாக இயக்குகிறார்கள் — ஏனெனில் ஒன்றில் லோடு அதிகமானால் அதன் வோல்டேஜ் சற்று குறைந்து, தானாகவே மற்ற ஜெனரேட்டர் கூடுதல் லோடைப் பகிர்ந்துகொள்ளும்!',
    analogy: 'Parallel shunt generators act like two friends carrying a heavy bench: if one dips slightly lower, the other automatically bears more weight. Series/over-compound units need an Equalizer Bar to stay balanced.',
    deepTamil: 'Compound ஜெனரேட்டர்களை இணையாக இணைக்கும்போது மட்டும் கூடுதலாக Equalizer Bar அவசியம்! இல்லையென்றால் ஒரு ஜெனரேட்டரின் வோல்டேஜ் சிறிது உயர்ந்தவுடன் அதன் Series field இன்னும் வலிமையாகி, மொத்த லோடையும் அதுவே எடுத்துக்கொண்டு மற்றதை Motor ஆகச் சுழல வைத்துவிடும் (runaway!).',
    deepEnglish: 'Shunt generators share load stably because of their drooping characteristics. Over-compound and series generators have rising characteristics, so an equalizer bar connecting their armature–series junctions is mandatory to prevent one unit from hogging all load.',
    examTrap: 'Equalizer bar connects the ARMATURE ends of the series fields — never across the main output terminals.'
  },
  'u5-l2-s3': {
    realWorldTitle: 'Smart Self-Regulating Power Window / Conveyor Motor',
    realWorldEn: 'When a conveyor belt suddenly carries heavier boxes, it slows slightly, Back EMF Eb drops, so armature current Ia = (V − Eb)/Ra automatically rises to supply the extra torque needed — zero human intervention!',
    realWorldTa: 'தொழிற்சாலையில் Conveyor belt மீது திடீரென்று கனமான பெட்டிகள் ஏறினால், மோட்டார் வேகம் சற்று குறையும்; உடனே Back EMF (Eb) குறைந்து, Ia = (V − Eb)/Ra அதிகரித்து, தானாகவே கூடுதல் டார்க் உருவாகிறது!',
    analogy: 'Back EMF (Eb) works like a built-in cruise-control governor: more load → slight dip in speed → Eb drops → motor automatically pulls more current to match the load.',
    deepTamil: 'Back EMF இல்லையென்றால் DC மோட்டார் ஒரு எளிய மின்தடை (Resistor) போலத்தான் இயங்கும்! 220 V சப்ளை மற்றும் 0.5 Ω Armature Resistance உள்ள மோட்டார் ஓடாமல் இருந்தால் I = 220/0.5 = 440 A பாயும்! ஓடும்போது Eb = 210 V உருவாகி, Ia = (220 − 210)/0.5 = 20 A மட்டுமே பாதுகாப்பாகப் பாய்கிறது.',
    deepEnglish: 'Back EMF is the self-regulating heart of every DC motor. On a 220 V supply with Ra = 0.5 Ω, standstill current would hit 440 A; at rated speed with Eb = 210 V, current safely settles to just (220−210)/0.5 = 20 A.',
    examTrap: 'Back EMF ALWAYS opposes applied voltage V (Lenz’s Law) and is slightly LESS than V in motoring mode.'
  },
  'u5-l2-s4': {
    realWorldTitle: 'Punching Press Flywheel & AE 2026 Q194',
    realWorldEn: 'Cumulative compound motors power heavy steel punching presses and rolling mills — their series coil absorbs sudden impact loads while their shunt coil stops the machine from overspeeding between strokes.',
    realWorldTa: 'இரும்பு தகடு துளையிடும் Punching Press மற்றும் Rolling Mill இயந்திரங்களில் Cumulative Compound Motor பயன்படுகிறது — திடீர் அடி (impact load) வரும்போது Series காயில் டார்க்கைத் தருகிறது, லோடு இல்லாதபோது Shunt காயில் வேகத்தைக் கட்டுப்படுத்துகிறது.',
    analogy: 'Cumulative = two teammates pushing in the same direction (steady + strong). Differential = teammates fighting each other (dangerous — speed can actually rise as load rises!).',
    deepTamil: 'அதிகபட்ச இயந்திரத் திறன் (Max Mechanical Power) Pm = V·Ia − Ia²·Ra என்பதை வகைப்படுத்தினால் (dPm/dIa = 0), V − 2Ia·Ra = 0 → Ia·Ra = V/2 → Eb = V/2! ஆனால் இந்த நேரத்தில் செயல்திறன் வெறும் 50 சதவீதத்திற்குக் குறைவாக மட்டுமே இருக்கும்; எனவே நடைமுறை மோட்டார்கள் Eb ≈ 0.9V-இல் இயங்குகின்றன.',
    deepEnglish: 'Setting dPm/dIa = 0 yields Eb = V/2 for maximum mechanical power. However, because half the input power is burned in Ra (η < 50%), real industrial motors operate near Eb ≈ 0.90–0.95 V rather than at maximum power!',
    examTrap: 'At maximum mechanical power (Eb = V/2), efficiency is strictly LESS than 50% (due to core & field losses).'
  },
  'u5-l2-s5': {
    realWorldTitle: 'Battery-Powered RC Car Peak Torque vs Cruising',
    realWorldEn: 'In a 12 V battery-powered toy car or robot wheel motor (Ra = 1 Ω), maximum mechanical power occurs when Back EMF hits 6 V (drawing 6 A → 36 W mechanical output), while 36 W heats the motor!',
    realWorldTa: '12 V பேட்டரி உள்ள ஒரு ரோபோட் மோட்டாரில் (Ra = 1 Ω), Eb = 6 V ஆகும்போது அதிகபட்ச திறன் 36 W கிடைக்கும்; ஆனால் அதே சமயம் 36 W வெப்பமாக வீணாகிறது! அதனால் நீண்ட நேரம் இயக்க Eb அதிகமாக இருக்கும் படி பயன்படுத்துவார்கள்.',
    analogy: 'Sprint speed (max power) drains energy fast at <50% efficiency; marathon cruise (normal load) achieves >85% efficiency.',
    deepTamil: 'நடைமுறைக் கணக்குகளுக்கு இரண்டு படிகள் மட்டுமே: (1) Max Power ஆகவே Eb = V/2 போடுங்கள்; (2) Ia = (V − Eb)/Ra = V/(2Ra) மற்றும் Pmax = Eb × Ia = V²/(4Ra). இச்சூத்திரத்தை நேரடியாகப் பயன்படுத்தினால் விநாடியில் விடை கிடைக்கும்!',
    deepEnglish: 'Two-step shortcut for AE exams: substitute Eb = V/2, then Ia = V/(2Ra) and Pmax = Eb·Ia = V²/(4Ra). Always double-check whether the question asks for shaft power or developed electromagnetic power.',
    examTrap: 'Pmax formula V²/(4Ra) gives developed armature power — subtract rotational losses to get net shaft power.'
  },

  // === LESSON 3: DC Motor Starters, Speed Control, Braking & Testing ===
  'u5-l3-s1': {
    realWorldTitle: 'Industrial Crane & Workshop Lathe Starter Box',
    realWorldEn: 'When a factory lathe operator rotates the brass handle of a 3-point starter from OFF to RUN, stepped resistors gradually drop out as Back EMF builds, and the No-Volt Coil (NVC) snaps the handle back to OFF during a power cut!',
    realWorldTa: 'தொழிற்சாலை லேத் மெஷினில் 3-Point Starter கைப்பிடியை மெதுவாக நகர்த்தும்போது தொடக்க மின்தடைகள் ஒவ்வொன்றாகக் குறையும். கரண்ட் கட் ஆனால் No-Volt Coil (NVC) காந்தத்தன்மையை இழந்து, கைப்பிடி ஸ்பிரிங் மூலம் தானாக OFF நிலைக்குத் திரும்பும்!',
    analogy: 'A starter is like easing a bicycle out of 1st gear into top gear — stepping resistances out gently so the chain (armature winding) doesn’t snap.',
    deepTamil: '3-Point மற்றும் 4-Point Starter-இன் முக்கிய வேறுபாடு இதுதான்: Field Weakening வேகக் கட்டுப்பாடு செய்யும்போது Shunt field current குறைகிறது. 3-Point starter-இல் NVC அதே Shunt field-இல் தொடராக இருப்பதால், வேகத்தை அதிகரிக்க முயலும்போது கைப்பிடி தவறுதலாக release ஆகிவிடும்! 4-Point starter-இல் NVC தனிப் பாதையில் உள்ளதால் அந்தப் பிரச்சனை இல்லை.',
    deepEnglish: 'Why upgrade from 3-point to 4-point starter? In a 3-point starter, the hold-on (NVC) coil sits in series with the shunt field, so weakening field flux for above-rated speed accidentally trips the handle! A 4-point starter puts NVC on an independent shunt branch across the supply.',
    examTrap: 'For wide above-rated speed control (field weakening), ALWAYS select a 4-point starter — NOT a 3-point starter.'
  },
  'u5-l3-s2': {
    realWorldTitle: 'Lathe Spindle & Paper-Mill Speed Control',
    realWorldEn: 'Cutting steel on a lathe needs slow speed with huge torque (Armature Voltage / Ward-Leonard control below base speed = Constant Torque). Spinning a lighter finishing cut needs high speed with steady power (Field Control above base speed = Constant Power).',
    realWorldTa: 'லேத் மெஷினில் தடிமனான இரும்பை வெட்டும்போது குறைந்த வேகத்தில் அதிக டார்க் தேவை — அதற்கு Base Speed-க்கு கீழ் Armature Voltage Control (Constant Torque Drive). மெல்லிய ஃபினிஷிங் வேலைக்கு அதிக வேகம் தேவை — அதற்கு Base Speed-க்கு மேல் Field Weakening (Constant Power Drive).',
    analogy: 'Like a car gearbox: 1st–3rd gear (below base speed) = constant max torque climbing hills; overdrive (above base speed) = constant power cruising fast.',
    deepTamil: 'மிகத் தெளிவான தேர்வு வரைபடம்: Rated வேகத்திற்குக் கீழே → Flux மாறாது (Constant Torque, Variable Power) → Armature control. Rated வேகத்திற்கு மேலே → Armature current & voltage மாறாது (Constant Power, Variable Torque) → Field weakening control!',
    deepEnglish: 'Memorize the two speed zones: below base speed (armature voltage control) gives Constant Torque / Variable Power; above base speed (field weakening control) gives Constant Power / Variable Torque.',
    examTrap: 'Armature rheostatic control wastes huge power as heat (I²R) — modern plants replace it with thyristor/chopper voltage control.'
  },
  'u5-l3-s3': {
    realWorldTitle: 'Subway Train Descending a Slope & Emergency Stop',
    realWorldEn: 'Electric trains descending ghat sections (like Nilgiri/Western Ghats) use Regenerative Braking to return power to the overhead line, saving 25–35% electricity. Emergency crane stops use Plugging (reversing armature polarity).',
    realWorldTa: 'மலைப்பாதையில் கீழிறங்கும் மின்சார ரயில்கள் Regenerative Braking மூலம் மோட்டாரை ஜெனரேட்டராக மாற்றி மின்சாரத்தை மீண்டும் லைனுக்கே அனுப்பி 25–35% மின்சாரத்தைச் சேமிக்கின்றன! அவசரமாக நிறுத்த Plugging (Armature polarity மாற்றுதல்) பயன்படுகிறது.',
    analogy: 'Regenerative = charging your battery while coasting downhill. Dynamic = burning downhill energy into a toaster (resistor). Plugging = slamming the motor into reverse (huge braking torque & heat!).',
    deepTamil: 'Plugging-இல் கவனிக்க வேண்டிய மிக முக்கியக் கணக்கு: Armature முனைகளை மாற்றும்போது Eb-உம் V-உம் ஒரே திசையில் கூடிவிடுகின்றன! ஆகவே வோல்டேஜ் (V + Eb) ≈ 2V ஆகிறது! இதனால் பெரிய பாதுகாப்பு மின்தடை (series resistance) கட்டாயம் சேர்க்க வேண்டும்.',
    deepEnglish: 'During plugging (reverse-current braking), V and Eb add together instead of opposing, producing nearly 2V across the armature! That gives the highest braking torque but requires an extra series resistor to limit peak current.',
    examTrap: 'In plugging, net armature voltage = V + Eb (nearly double!). In dynamic braking, voltage = Eb only.'
  },
  'u5-l3-s4': {
    realWorldTitle: 'Workshop Acceptance Testing Without Full Load',
    realWorldEn: 'Testing a 500 kW DC traction motor with a mechanical friction brake would melt the drum and waste 500 kW! Instead, factories use Swinburne’s no-load test (tiny power) or Hopkinson’s regenerative back-to-back test.',
    realWorldTa: '500 kW DC மோட்டாரை இயந்திர பிரேக் வைத்து முழு லோடில் சோதித்தால் 500 kW மின்சாரமும் வெப்பமாக வீணாகும்! அதற்குப் பதிலாக Swinburne No-load சோதனையோ அல்லது இரண்டு ஒரே மாதிரி இயந்திரங்களைக் கொண்ட Hopkinson Back-to-Back சோதனையோ செய்கிறார்கள்.',
    analogy: 'Swinburne = weighing the engine at idle to estimate fuel cost. Hopkinson = connecting two identical machines nose-to-tail so they circulate power between each other and you only pay for friction/heat losses.',
    deepTamil: 'எந்தச் சோதனை எந்த மோட்டாருக்கு? Swinburne சோதனை No-Load-இல் செய்வதால் DC Shunt மற்றும் Compound மோட்டார்களுக்கு மட்டுமே பொருந்தும் — DC Series மோட்டாரை ஒருபோதும் Swinburne சோதனை செய்யக் கூடாது (No-load runaway அபாயம்!). Series மோட்டாருக்கு Field’s Test அல்லது Brake Test பயன்படுகிறது.',
    deepEnglish: 'Quick test-selection guide: Swinburne (indirect no-load) → Shunt only (NEVER Series!). Hopkinson (regenerative full-load + temperature rise) → two identical shunt machines. Field’s test → two identical series machines. Brake test → small machines directly.',
    examTrap: 'Swinburne’s test CANNOT measure stray load loss or full-load temperature rise — and CANNOT be used on DC series motors!'
  },
  'u5-l3-s5': {
    realWorldTitle: 'Predicting Maximum-Efficiency Operating Current',
    realWorldEn: 'Maintenance engineers compute the exact current Ia where variable copper loss (Ia²Ra) equals constant no-load loss (Wc) so factories can size motors near peak efficiency (often 70–85% of full load).',
    realWorldTa: 'பராமரிப்புப் பொறியாளர்கள் Variable Copper Loss (Ia²Ra) மற்றும் Constant Loss (Wc) சமமாகும் மின்னோட்டம் Ia = √(Wc / Ra) மதிப்பைக் கணக்கிட்டு, தொழிற்சாலை மோட்டார்களை அதிகபட்ச செயல்திறன் அருகே இயக்குகிறார்கள்.',
    analogy: 'Maximum efficiency hits the exact balance point on a seesaw where fixed losses (core + friction) equal variable copper losses (Ia²Ra).',
    deepTamil: 'Swinburne கணக்கில் ஒரே சூத்திரம்: முதலில் No-Load Input P0 = V × I0 கணக்கிடுங்கள். அதிலிருந்து சிறிய No-load Copper Loss (Ia0²Ra) கழித்தால் Constant Loss Wc கிடைக்கும். பிறகு Max Efficiency Condition Ia = √(Wc / Ra) — அவ்வளவுதான்!',
    deepEnglish: 'Clean 3-step Swinburne recipe: (1) Find no-load input V·I0, (2) Subtract Ia0²·Ra to isolate constant loss Wc, (3) Compute maximum-efficiency armature current Ia = √(Wc / Ra).',
    examTrap: 'Remember to split shunt field current Ish = V/Rsh out of I0 before finding Ia0 = I0 − Ish!'
  },

  // === LESSON 4: Transformers Construction, Principle, Tests & Equivalent Circuit ===
  'u5-l4-s1': {
    realWorldTitle: 'Phone Charger Block & Why DC Destroys Transformers',
    realWorldEn: 'A 5 V phone charger steps down 230 V AC at 50 Hz using mutual induction. If you ever plugged a transformer primary into a 230 V DC battery, f = 0 → XL = 0 → Back EMF = 0 → huge I = V/R1 burns the primary coil immediately!',
    realWorldTa: 'உங்கள் மொபைல் சார்ஜர் 230 V AC-ஐ 5 V ஆகக் குறைக்கிறது. தவறுதலாக Transformer Primary-க்கு 230 V DC கொடுத்தால் f = 0, ஆகவே Inductive Reactance XL = 0, Back EMF E1 = 0! வெறும் மெல்லிய கம்பி resistance R1 மட்டும் இருப்பதால் மிக அதிக மின்னோட்டம் பாய்ந்து Primary காயில் எரிந்துவிடும்!',
    analogy: 'AC flux is like shaking a jump-rope to send waves across to a friend (mutual induction). DC is just holding the rope still — zero waves cross, and huge current floods your hands!',
    deepTamil: 'EMF சமன்பாடு E = 4.44 f N Φm — இதில் 4.44 என்பது சைன் அலையின் Form Factor (1.11) × 4 = 4.44! ஆகவே Frequency f மாறினால் (50 Hz → 60 Hz) அல்லது DC கொடுத்தால் (f = 0) E1 மற்றும் Flux இரண்டும் நேரடியாகப் பாதிக்கப்படும். மேலும் Transformer ஒரு Constant Flux இயந்திரம் (No-load முதல் Full-load வரை Φm மாறாது!).',
    deepEnglish: 'Where does 4.44 come from? 4 × Form Factor (1.11 for a pure sine wave). Notice also that V/f governs peak flux Φm: connecting a 50 Hz transformer to DC (f = 0) collapses counter-EMF and melts the primary winding.',
    examTrap: 'A transformer changes voltage & current while keeping FREQUENCY and total kVA power essentially constant.'
  },
  'u5-l4-s2': {
    realWorldTitle: 'TANGEDCO Substation Oil Transformer (Conservator & Breather)',
    realWorldEn: 'Look at any street or substation transformer in Tamil Nadu: the cylinder on top is the Conservator (allows oil expansion), the blue/pink crystal jar is the Silica-Gel Breather (absorbs moisture from inhaled air), and the Buchholz Relay guards against internal gas faults.',
    realWorldTa: 'தமிழ்நாடு தெருவோர மற்றும் சப்ஸ்டேஷன் டிரான்ஸ்ஃபார்மர்களைப் பாருங்கள்: மேலே உள்ள உருளை தொட்டி Conservator (எண்ணெய் விரிவடைய), நீல நிறப் படிக பாட்டில் Silica-Gel Breather (காற்றில் உள்ள ஈரப்பதத்தை உறிஞ்ச), முக்கிய குழாயில் Buchholz Relay (உள்ளகப் பழுதைக் கண்டறிய)!',
    analogy: 'Silica-gel breather = transformer’s nose mask blocking damp air. Buchholz relay = smoke/gas alarm sitting in the pipe between main tank and conservator.',
    deepTamil: 'நல்ல Silica gel நீல நிறமாக இருக்கும்; ஈரப்பதத்தை உறிஞ்சிய பிறகு இளஞ்சிவப்பு (pink) நிறமாக மாறிவிடும். Buchholz relay-இல் இரண்டு மிதவைகள் (floats) உள்ளன: மெதுவான பழுது (incipient fault) என்றால் வாயு சேர்ந்து Alarm ஒலிக்கும்; தீவிர குறுக்குச் சுற்று (severe fault) என்றால் எண்ணெய் வேகமாக அடித்து Trip செய்துவிடும்!',
    deepEnglish: 'Fresh silica gel is blue and turns pink when moisture-saturated. Note that Buchholz relays work ONLY on oil-immersed transformers and are installed at an incline in the pipe between the main tank and the conservator.',
    examTrap: 'Core-type transformers suit HIGH-voltage units (easier insulation); Shell-type suits LOW-voltage HIGH-current units.'
  },
  'u5-l4-s3': {
    realWorldTitle: 'Safe Factory Lab Testing of a 10 MVA Power Transformer',
    realWorldEn: 'Testing a 10 MVA substation transformer needs only two tiny wattmeters: OC test (on LV side at rated V, opens HV) finds iron loss Wi & shunt branch (R0, X0); SC test (on HV side at rated I, shorts LV) finds full-load copper loss Wcu & series branch (R01, X01).',
    realWorldTa: '10 MVA சப்ஸ்டேஷன் டிரான்ஸ்ஃபார்மரை முழு லோடு இல்லாமலேயே இரண்டு எளிய சோதனைகளால் சோதிக்கிறோம்: OC சோதனை (LV பக்கம், Rated V, HV திறந்தநிலை) → இரும்பு இழப்பு Wi மற்றும் R0, X0. SC சோதனை (HV பக்கம், Rated I, LV குறுக்குச் சுற்று) → முழு லோடு தாமிர இழப்பு Wcu மற்றும் R01, X01!',
    analogy: 'OC test = measuring an idling engine’s heartbeat (core loss). SC test = pushing briefly against a locked wheel at low voltage (copper loss).',
    deepTamil: 'ஏன் OC சோதனை LV பக்கத்திலும் SC சோதனை HV பக்கத்திலும் செய்கிறார்கள்? பாதுகாப்பு மற்றும் மீட்டர் வசதிக்காக! OC-இல் Rated வோல்டேஜ் தேவை — LV பக்கம் குறைந்த வோல்டேஜ் என்பதால் சாதாரண மீட்டர்கள் போதும். SC-இல் Rated மின்னோட்டம் தேவை — HV பக்கத்தில் மின்னோட்டம் மிகக் குறைவு என்பதால் சிறிய Ammeter மற்றும் குறைந்த (5–10%) வோல்டேஜ் போதும்!',
    deepEnglish: 'Side selection rule for safety & small meters: OC test needs rated voltage → run on LV side (HV open). SC test needs rated current → run on HV side (LV shorted, only ~5–10% rated voltage needed!).',
    examTrap: 'In OC test, core loss Wi ≈ W0 (tiny I0²R is neglected). In SC test, copper loss Wcu ≈ Wsc (low voltage makes iron loss negligible).'
  },
  'u5-l4-s4': {
    realWorldTitle: 'Full-Load Heat Run of Grid Transformers (AE 2026 Q195)',
    realWorldEn: 'Power companies must guarantee a grid transformer will not overheat after 24 hours at full load. Sumpner’s (Back-to-Back) test couples two identical units so full-load current circulates internally while the grid supplies only Wi + Wcu losses!',
    realWorldTa: 'பெரிய டிரான்ஸ்ஃபார்மர்கள் 24 மணி நேரம் முழு லோடில் ஓடினால் அதிக சூடாகாது என்பதை உறுதிசெய்ய Sumpner Back-to-Back சோதனை பயன்படுகிறது! இரண்டு ஒரே மாதிரியான டிரான்ஸ்ஃபார்மர்களை இணைப்பதால், மின் கட்டமைப்பு வெறும் (Wi + Wcu) இழப்பு மின்சாரத்தை மட்டுமே வழங்குகிறது.',
    analogy: 'Like recycling water inside a closed fountain loop — the faucet only tops up the tiny amount lost to evaporation (core + copper losses).',
    deepTamil: 'Sumpner சோதனையில் Primary-கள் இணையாக (parallel) இணைக்கப்பட்டு Wattmeter W1 இரண்டு இயந்திரங்களின் மொத்த Iron Loss-ஐ (2Wi) அளக்கும். Secondary-கள் எதிரிடையாக (series opposition) இணைக்கப்பட்டு சிறிய booster வோல்டேஜ் செலுத்தப்படும்; Wattmeter W2 இரண்டு இயந்திரங்களின் முழு லோடு Copper Loss-ஐ (2Wcu) அளக்கும்!',
    deepEnglish: 'In Sumpner’s test, primaries sit in parallel (measuring 2·Wi on W1) and secondaries sit in series opposition with an injected low voltage driving full-load current (measuring 2·Wcu on W2) — giving a true full-load temperature-rise test!',
    examTrap: 'Sumpner’s test requires TWO identical transformers and gives BOTH efficiency AND full-load temperature rise.'
  },
  'u5-l4-s2b': {
    realWorldTitle: 'Short-Circuit Current & Relay Protection Modeling',
    realWorldEn: 'Grid protection engineers collapse every substation transformer into its exact equivalent circuit (R01 + jX01) to predict fault currents and set overcurrent circuit-breaker trip delays accurately.',
    realWorldTa: 'மின் பாதுகாப்புப் பொறியாளர்கள் டிரான்ஸ்ஃபார்மரின் மொத்த Resistance மற்றும் Leakage Reactance மதிப்புகளை ஒரே Equivalent Circuit (R01 + jX01) ஆக மாற்றி, குறுக்குச் சுற்று மின்னோட்டத்தைக் (fault current) கணக்கிட்டு Circuit Breaker-ஐ அமைக்கிறார்கள்.',
    analogy: 'The equivalent circuit is the X-ray skeleton of the transformer: Rc/Xm represent core heat & magnetizing current, while R01/X01 represent winding wire resistance & stray flux drop.',
    deepTamil: 'Phasor படத்தைப் பார்த்தால் தெளிவாகப் புரியும்: No-load மின்னோட்டம் I0 என்பது இரண்டு கூறுகளைக் கொண்டது — இரும்பு இழப்புக்குரிய Iw (Φ-க்கு 90° முன்பாக, V-உடன் ஒரே கோட்டில்!) மற்றும் காந்தமாக்கல் மின்னோட்டம் Im (Φ-உடன் ஒரே கோட்டில், V-க்கு 90° பின்தங்கியது!). இதில் Im >> Iw.',
    deepEnglish: 'Look closely at the no-load phasor: I0 splits into tiny core-loss component Iw (in phase with V1) and larger magnetizing component Im (in phase with Φ, lagging V1 by 90°). Referring secondary impedances across turns ratio K multiplies by K² (or 1/K²).',
    examTrap: 'When referring impedance from secondary to primary, divide by K² (Z2′ = Z2 / K² where K = V2/V1 = N2/N1).'
  },
  'u5-l4-s5': {
    realWorldTitle: 'Matching Distribution Step-Down Ratios (AE 2026 Q198)',
    realWorldEn: 'An 11 kV / 415 V street transformer has K = V2/V1 = 415/11000 ≈ 0.0377. A 1 Ω load on the house side looks like 1 / K² ≈ 703 Ω when viewed from the 11 kV utility pole!',
    realWorldTa: '11 kV / 415 V தெரு டிரான்ஸ்ஃபார்மரில் K = 415 / 11000 ≈ 0.0377. நம் வீட்டுப் பக்கம் உள்ள ஒரு 1 Ω லோடு, 11 kV கம்பத்திலிருந்து பார்த்தால் 1 / K² ≈ 703 Ω ஆக மிகப் பெரிதாகத் தெரியும்!',
    analogy: 'Turns ratio works like a lever: step voltage down (K < 1) and current steps up (1/K), while impedance scales quadratically (K²).',
    deepTamil: 'AE 2026 தேர்வுக் கணக்குகளில் மிகச் சுருக்கமான சரிபார்ப்பு விதி: K = V2/V1 = N2/N1 = I1/I2. உயர்ந்த வோல்டேஜ் பக்கத்தில் எப்போதும் மின்னோட்டம் குறைவாகவும், impedance மிக அதிகமாகவும் இருக்கும்! உங்கள் விடை அந்த தர்க்கத்துடன் பொருந்துகிறதா என உடனே சரிபார்க்கவும்.',
    deepEnglish: 'Instant sanity check: on the HV side, voltage and impedance are ALWAYS larger, while current is ALWAYS smaller. Verify your K or K² direction with that physical check every single time.',
    examTrap: 'Voltage transforms by K; Current transforms by 1/K; Impedance transforms by K² (square!).'
  },

  // === LESSON 5: Efficiency, All-Day Efficiency, VR & Parallel Operation ===
  'u5-l5-s1': {
    realWorldTitle: 'Power Transmission Transformer Operating Near Full Load',
    realWorldEn: 'Large generator step-up transformers at power plants (like Mettur or North Chennai) stay close to 80–95% rated load continuously, so designers tune core loss Wi ≈ copper loss Wcu near full load for 98.5–99.3% efficiency!',
    realWorldTa: 'மின் உற்பத்தி நிலையங்களில் உள்ள பெரிய Step-Up டிரான்ஸ்ஃபார்மர்கள் எப்போதும் 80–95% லோடில் இயங்குவதால், அவற்றின் செயல்திறன் 98.5–99.3% வரை இருக்கும்படி முழு லோடு அருகே Wi = Wcu ஆக வடிவமைக்கப்படுகின்றன.',
    analogy: 'Commercial efficiency peaks at the exact load fraction x = √(Wi / Wcu) where constant iron loss equals variable copper loss.',
    deepTamil: 'ஒரு 100 kVA டிரான்ஸ்ஃபார்மரில் Wi = 1 kW மற்றும் முழு லோடு Wcu = 4 kW எனில், அதிகபட்ச செயல்திறன் எப்போது கிடைக்கும்? x = √(1 / 4) = 0.5 — அதாவது 50 kVA லோடில்! அதுவும் Unity Power Factor (cos φ = 1)-இல் கிடைக்கும் செயல்திறனே மிக உயர்ந்தது.',
    deepEnglish: 'Worked rule: if Wi = 1 kW and full-load Wcu = 4 kW, peak efficiency happens at load fraction x = √(1/4) = 0.5 (50% load). At any given load fraction x, efficiency is highest at unity power factor (cos φ = 1).',
    examTrap: 'At maximum efficiency, variable copper loss (x²·Wcu) equals constant iron loss (Wi) — total loss is 2·Wi.'
  },
  'u5-l5-s2': {
    realWorldTitle: 'Your Street-Pole Distribution Transformer (AE 2026 Q196)',
    realWorldEn: 'Your neighborhood 250 kVA pole transformer stays energized 24 hours a day, yet carries light load at 2 AM and heavy AC/geyser load at 8 PM! Since iron loss burns nonstop for 24 hours, manufacturers keep Wi extremely low.',
    realWorldTa: 'உங்கள் தெருவில் உள்ள 250 kVA டிரான்ஸ்ஃபார்மர் 24 மணி நேரமும் ஆன்-லேயே இருக்கும்; இரவு 2 மணிக்கு மிகக் குறைந்த லோடும், இரவு 8 மணிக்கு அதிக லோடும் இருக்கும். ஆனால் Iron Loss 24 மணி நேரமும் விடாமல் செலவாகிறது! அதனால் Distribution டிரான்ஸ்ஃபார்மரில் Wi மிகக் குறைவாக வடிவமைக்கப்படுகிறது.',
    analogy: 'Commercial η is like highway mileage at steady speed; All-Day η is your real 24-hour city fuel economy including idling at traffic lights (constant core loss).',
    deepTamil: 'அதனால்தான் Power Transformer (100% லோடு) மற்றும் Distribution Transformer (50% லோடு அருகே peak η) இரண்டின் வடிவமைப்பும் வேறுபடுகிறது! All-Day Efficiency எப்போதும் kWh (Energy) அடிப்படையில் கணக்கிடப்படுகிறது — kW அல்ல!',
    deepEnglish: 'All-day efficiency = (24-hour Output kWh) / (24-hour Output kWh + 24×Wi + Σ t_i · x_i² · Wcu). Because Wi runs continuously for 24 hours, distribution transformers are built with minimal core loss and hit peak η near 50% load.',
    examTrap: 'All-Day efficiency is ALWAYS LESS than ordinary full-load commercial efficiency.'
  },
  'u5-l5-s3': {
    realWorldTitle: 'Voltage Dip When AC Turns On vs Rise on Long Cables',
    realWorldEn: 'At lagging PF (motors/fans), secondary voltage drops below no-load voltage (positive VR). At capacitive leading PF (long unloaded cable or capacitor bank), terminal voltage can actually RISE above no-load voltage (negative VR)!',
    realWorldTa: 'மோட்டார், ஃபேன் போன்ற Lagging PF லோடுகள் இயங்கும்போது வோல்டேஜ் குறைகிறது (+ve VR). நீண்ட Unloaded கேபிள் அல்லது Capacitor Bank இணைந்த Leading PF-இல் வெளியீட்டு வோல்டேஜ் No-load வோல்டேஜை விட உயரவும் கூடும் (−ve VR)!',
    analogy: 'Positive VR = dimming porch lights when a water pump starts. Zero VR = exact cancellation of internal drop by leading capacitive boost.',
    deepTamil: 'தேர்வில் அடிக்கடி வரும் இரண்டு பொன்சூத்திரங்கள்: (1) Zero Voltage Regulation எப்போது நிகழும்? Leading Power Factor-இல் tan φ = R/X ஆகும்போது! (2) Maximum Voltage Regulation எப்போது நிகழும்? Lagging Power Factor-இல் tan φ = X/R ஆகும்போது!',
    deepEnglish: 'Memorize this exact contrast: Zero VR happens ONLY at LEADING PF when tan φ = R/X (cos φ = X/Z). Maximum VR happens at LAGGING PF when tan φ = X/R (cos φ = R/Z).',
    examTrap: 'Do NOT swap R/X and X/R! Zero VR → Leading PF, tan φ = R/X. Max VR → Lagging PF, tan φ = X/R.'
  },
  'u5-l5-s4': {
    realWorldTitle: 'Substations Adding a Second Transformer for Peak Summer',
    realWorldEn: 'When summer AC demand doubles in Chennai, utilities parallel a second transformer of equal voltage ratio and matching vector group (same phase shift!) so zero circulating current flows between the two tanks.',
    realWorldTa: 'கோடையில் AC பயன்பாடு அதிகரிக்கும்போது சப்ஸ்டேஷனில் இரண்டாவது டிரான்ஸ்ஃபார்மரை இணையாக இணைக்கிறார்கள். அபோது Voltage ratio, Polarity, மற்றும் Vector group (Phase shift) ஆகியவை கட்டாயம் ஒரே மாதிரியாக இருக்க வேண்டும் — இல்லையெனில் மிகப்பெரிய Circulating current ஓடி சேதமடையும்!',
    analogy: 'Two water pumps feeding one tank must have identical pressure (voltage ratio) and push the same direction (polarity & phase sequence) — otherwise water loops violently between them.',
    deepTamil: 'முக்கிய விதி: Equal voltage ratio & polarity & phase sequence ஆகியவை கட்டாயம் (essential). Equal % impedance என்பது கட்டாயம் அல்ல, ஆனால் இரண்டும் ஒரே %Z கொண்டிருந்தால் மட்டுமே ஒவ்வொரு டிரான்ஸ்ஃபார்மரும் அதன் kVA மதிப்புக்குச் சமமாக (proportional load sharing) லோடைப் பகிரும்!',
    deepEnglish: 'Essential conditions: same polarity, identical voltage ratio, same phase sequence, and zero relative phase displacement (matching vector group). Desirable condition: equal per-unit impedance (same %Z) so loads share strictly in proportion to kVA ratings.',
    examTrap: 'Connecting Δ-Y and Y-Y transformers in parallel creates a 30° phase shift — causing a dangerous dead short-circuit!'
  },
  'u5-l5-s5': {
    realWorldTitle: 'Sizing Optimal kVA Dispatch (AE 2024 Q152)',
    realWorldEn: 'Using a 500 kVA unit with Wi = 3 kW and full-load Wcu = 12 kW, operators instantly know peak efficiency happens at 500 × √(3/12) = 250 kVA before dispatching extra feeders.',
    realWorldTa: '500 kVA டிரான்ஸ்ஃபார்மரில் Wi = 3 kW மற்றும் முழு லோடு Wcu = 12 kW என்றால், அதிகபட்ச செயல்திறன் 500 × √(3/12) = 250 kVA லோடில் கிடைக்கிறது என்று பொறியாளர்கள் கணக்கிட்டு லோடு பிரித்துக் கொடுக்கிறார்கள்.',
    analogy: 'Think of the formula as a ratio scaler: kVA_opt = kVA_rated × √(Wi / Wcu_FL).',
    deepTamil: 'முக்கியமாகக் கவனிக்க வேண்டியது: சோதனையில் Copper Loss பாதி லோடில் (half-load) கொடுத்திருந்தால், முதலில் அதை 4 ஆல் பெருக்கி முழு லோடு Wcu ஆக மாற்றவும் (Pcu ∝ I²)! அதன் பிறகே kVA_rated × √(Wi / Wcu_FL) சூத்திரத்தில் போட வேண்டும்.',
    deepEnglish: 'Check the load level of the given copper loss! If Wcu is given at half load (x = 0.5), multiply by 4 to get full-load Wcu_FL before substituting into kVA_opt = kVA_rated × √(Wi / Wcu_FL).',
    examTrap: 'Square the load fraction! Copper loss at 50% load is (0.5)² = 1/4 of full-load copper loss.'
  },

  // === LESSON 6: 3-Phase Transformers, Vector Groups, Open-Delta, Scott & Autotransformer ===
  'u5-l6-s1': {
    realWorldTitle: 'Power Plant Step-Up (Δ–Y) vs Street Distribution (Δ–Y)',
    realWorldEn: 'At substations, Δ–Y is king: the Delta side traps 3rd-harmonic magnetizing currents cleanly while the Star side gives a solid Neutral wire for single-phase 230 V home connections alongside 415 V 3-phase motors!',
    realWorldTa: 'சப்ஸ்டேஷன்களில் Δ–Y இணைப்பே மிகப் பிரபலம்: Delta பக்கம் 3-வது ஹார்மோனிக் மின்னோட்டத்தை உள்ளேயே சுழல விட்டு நீக்குகிறது; Star பக்கம் நம் வீடுகளுக்கு 230 V சிங்கிள்-பேஸ் சப்ளை தர Neutral கம்பியை அளிக்கிறது!',
    analogy: 'Clock notation (like Dyn11) reads like a wall clock: minute hand (HV) at 12, hour hand (LV) at 11 → 30° leading phase shift!',
    deepTamil: '3-Phase Vector Group குறியீடு Dyn11-இல் ஒவ்வொரு எழுத்தும் ஒரு அர்த்தம் தருகிறது: D = HV Delta, y = LV Star, n = Neutral வெளியே கொண்டுவரப்பட்டது, 11 = LV ஆனது HV-ஐ விட 30° முன்னால் (11 × −30° = +30°). மேலும் Dyn1 மற்றும் Dyn11 இரண்டும் இணையாக இணைக்கப்பட முடியாது!',
    deepEnglish: 'Reading Dyn11 like a clock: uppercase D (HV delta), lowercase y (LV star), n (neutral brought out), and 11 means LV phase lags HV by 330° (i.e., leads by 30°). Each clock hour equals exactly 30° phase shift.',
    examTrap: 'Y–Y and Δ–Δ give 0° or 180° shift; Y–Δ and Δ–Y give ±30° shift (clock positions 1 or 11).'
  },
  'u5-l6-s2': {
    realWorldTitle: 'Emergency Power Continuity & Railway Electric Furnaces',
    realWorldEn: 'If one unit burns out in a 3-unit Δ–Δ substation bank, technicians unlink it and run the remaining 2 units in Open-Delta (V–V) at 57.7% capacity so the town stays lit! Scott (T–T) powers 2-phase furnaces or single-phase railway traction.',
    realWorldTa: '3-unit Δ–Δ பேங்கில் ஒன்று பழுதானால், மீதமுள்ள இரண்டையே Open-Delta (V–V) ஆக இணைத்து மொத்தத் திறனில் 57.7% மின்சாரத்தைத் தொடர்ந்து ஊருக்கு வழங்கலாம்! Scott (T–T) இணைப்பு 3-Phase-ஐ 2-Phase ஆக மாற்றப் பயன்படுகிறது.',
    analogy: 'Removing 1 leg of a 3-legged triangle doesn’t cut power to 66.7% — it drops to 1/√3 = 57.7% because the remaining two coils work at 86.6% utilization!',
    deepTamil: 'தேர்வில் கட்டாயம் கேட்கப்படும் இரண்டு எண்கள்: Open-Delta திறன் = 1/√3 = 57.7% (மூன்றில் ஒரு பகுதி போனால் 66.7% அல்ல, 57.7% மட்டுமே!). Scott இணைப்பில் Main transformer Center-tapped ஆகவும், Teaser transformer 0.866 (√3/2) turns ஆகவும் இருக்கும்.',
    deepEnglish: 'Open-Delta (V–V) delivers 57.7% (1/√3) of the original Δ–Δ capacity, NOT 66.7% — each remaining transformer operates at 86.6% (√3/2) utilization. In Scott (T–T), the teaser transformer uses 86.6% turns of the main center-tapped unit.',
    examTrap: 'Open-Delta capacity ratio = 57.7% (1/√3), Utilization factor = 86.6% (√3/2) — do NOT confuse the two!'
  },
  'u5-l6-s3': {
    realWorldTitle: 'Lab Variac & Grid 400 kV / 220 kV Interconnecting Autotransformers',
    realWorldEn: 'Every lab Variac dimmer knob and massive 400/220 kV grid substation interconnecting transformer uses an autotransformer because when K is close to 1 (220/400 = 0.55), copper savings are enormous!',
    realWorldTa: 'ஆய்வக Variac மற்றும் 400 kV / 220 kV பெரிய கிரிட் சப்ஸ்டேஷன்களில் Autotransformer பயன்படுகிறது — ஏனெனில் மின்னழுத்த விகிதம் K (V_low / V_high) 1-க்கு அருகே இருக்கும்போது மிக அதிக அளவு தாமிரம் (Copper) சேமிக்கப்படுகிறது!',
    analogy: 'Instead of pouring water from bucket A into a completely separate bucket B, an autotransformer lets most power flow straight through one shared pipe (conductive) and transforms only the difference (inductive).',
    deepTamil: 'முக்கியச் சமன்பாடு: K = V_low / V_high (எப்போதும் K < 1!). சேமிக்கப்படும் தாமிரம் = K × (2-Winding தாமிரம்). Inductively transferred power = (1 − K) × Total Power. Conductively transferred power = K × Total Power. ஆனால் Primary-க்கும் Secondary-க்கும் மின்சாரத் தனிமை (Electrical Isolation) இல்லை என்பதே முக்கியக் குறைபாடு!',
    deepEnglish: 'With K = V_low / V_high (< 1): copper saving fraction = K, inductive power = (1 − K)·S, conductive power = K·S. The trade-off is ZERO electrical isolation — so never use an autotransformer for 11 kV / 415 V street distribution!',
    examTrap: 'For a fault on the low-voltage side, an autotransformer passes high HV voltage straight to LV — never used for large step-down home supply.'
  },
  'u5-l6-s4': {
    realWorldTitle: 'Upgrading Substation kVA Rating Without Buying New Copper',
    realWorldEn: 'A 10 kVA, 2000/200 V two-winding transformer reconnected as a 2200/2000 V autotransformer jumps to 110 kVA — an 11× boost in transferable power using the exact same copper coils!',
    realWorldTa: 'ஒரு 10 kVA, 2000/200 V டூ-வைண்டிங் டிரான்ஸ்ஃபார்மரை 2200/2000 V ஆட்டோ-டிரான்ஸ்ஃபார்மராக இணைத்தால் அதன் திறன் 10 kVA-இலிருந்து நேரடியாக 110 kVA (11 மடங்கு!) ஆக உயர்கிறது!',
    analogy: 'Same engine, smarter transmission — adding conductive pass-through boosts rating by a factor of 1/(1 − K).',
    deepTamil: 'இந்த மாற்றக் கணக்கிற்கு மிக எளிய குறுக்குவழி: Auto kVA = Two-winding kVA × (V_high / V_diff). இங்கே 10 × (2200 / 200) = 110 kVA! 10 kVA மட்டுமே Inductive ஆக மாறும்; மீதமுள்ள 100 kVA நேரடியாக Conductive வழியே செல்லும்.',
    deepEnglish: 'Fastest conversion formula: Auto_kVA = TwoWinding_kVA × (V_high / (V_high − V_low)). Here 10 × (2200 / 200) = 110 kVA — with 10 kVA inductive and 100 kVA conductive!',
    examTrap: 'Always ensure K = V_low / V_high < 1 so (1 − K) stays positive!'
  }
};
