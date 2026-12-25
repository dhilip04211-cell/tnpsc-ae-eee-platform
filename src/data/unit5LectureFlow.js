// Continuous Real-Lecturer Flow Graph for Unit V — Electrical Machines
// Links every lesson (L1 -> L11) and every consecutive scene (S1 -> S56)
// with natural Tamil, Thanglish, and English classroom transitions so the
// entire syllabus plays as one unbroken, connected professor lecture.

export const LECTURE_MASTER_INTRO = {
  title: 'Complete Electrical Machines Masterclass',
  tamilTitle: 'மின் இயந்திரங்கள் — அடிப்படை முதல் முழு பாடத்திட்டம் வரை தொடர் வகுப்பு',
  roadmap: [
    { step: 1, label: 'DC Machines', lessons: 'L1–L3', idea: 'Rotating coil + Commutator' },
    { step: 2, label: 'Transformers', lessons: 'L4–L6', idea: 'Static AC mutual flux' },
    { step: 3, label: 'Induction Motors', lessons: 'L7–L9', idea: 'Rotating transformer (Slip > 0)' },
    { step: 4, label: 'Synchronous & Special', lessons: 'L10–L11', idea: 'Locked speed (Slip = 0) & Drives' }
  ],
  tamilIntro:
    'வணக்கம் மாணவர்களே! இன்று நாம் Unit 5 Electrical Machines முழுப் பாடத்திட்டத்தையும் ஒரு உண்மையான வகுப்பறை விரிவுரை போல, அடிப்படையிலிருந்து இறுதி வரை ஒன்றோடொன்று இணைத்துக் கற்கப் போகிறோம். முதலில் DC இயந்திரம், அதன் பிறகு அதே Faraday விதியுடன் Transformer, அதைச் சுழல விட்டு Induction Motor, இறுதியில் Synchronous மற்றும் Special Motors என ஒரே தொடர் கதையாகப் பார்ப்போம். தயாரா? தொடங்கலாம்!',
  thanglishIntro:
    'Vanakkam students! Inniku namma Unit 5 Electrical Machines full syllabus-ah oru real classroom lecture maari, basic-la irundhu end varaikkum ella concept-um connect panni continue-aa paaka porom. First DC Machines, adha link panni Transformers, adha rotate panna Induction Motors, last-aa Synchronous & Special Motors. Ready-aa? Start pannalam!',
  englishIntro:
    'Welcome students! Today we will walk through the entire Unit 5 Electrical Machines syllabus as one continuous connected lecture — starting from DC machines, linking Faraday’s law to static Transformers, rotating them into Induction Motors, and finishing with Synchronous and modern special motors.'
};

export const LECTURE_MASTER_FINALE = {
  title: 'Complete Syllabus Master Recap',
  tamilFinale:
    'வாழ்த்துகள் மாணவர்களே! இப்போது Unit 5 Electrical Machines முழுப் பாடத்திட்டத்தையும் அடிப்படையிலிருந்து இறுதி வரை ஒன்றாக இணைத்து முடித்துவிட்டோம். Faraday விதி → DC இயந்திரம் → Static Transformer → Rotating Induction Motor → Slip = 0 Synchronous Motor → நவீன PMSM, BLDC, Stepper என எல்லா இணைப்புகளும் இப்போது உங்கள் மனதில் தெளிவாகப் பதிந்திருக்கும். இப்போது Unit V PYQ Bank எடுத்துப் பயிற்சி செய்யுங்கள்!',
  thanglishFinale:
    'Congratulations students! Ippo namma Unit 5 Electrical Machines full syllabus-ah basic-la irundhu end varaikkum continuous-aa connect panni mudichitom. Faraday law -> DC -> Static Transformer -> Induction Motor -> Slip=0 Synchronous -> PMSM, BLDC, Stepper. Ippo PYQ Bank eduthu confident-aa practice pannunga!',
  englishFinale:
    'Congratulations! You have completed the entire Unit 5 Electrical Machines syllabus in one continuous connected flow — from DC fundamentals and static transformers to induction, synchronous, and modern special motors. Head to the PYQ Bank to test your mastery!'
};

// Lesson-to-lesson conceptual bridges (keyed by destination lesson number 2..11)
export const LESSON_BRIDGES = {
  2: {
    fromLesson: 1,
    fromLabel: 'DC Construction, EMF & Armature Reaction',
    toLabel: 'DC Generator & Motor Characteristics',
    linkPrinciple: 'Now apply E = ΦZNP/60A & Φ distortion under real load',
    tamil:
      'முதல் பாடத்தில் DC இயந்திரத்தின் பாகங்கள், EMF சமன்பாடு, மற்றும் ஆர்மேச்சர் எதிர்வினை ஆகிய அடிப்படைகளைப் பார்த்தோம். இப்போது அந்தச் சமன்பாடுகளை நிஜ லோடுக்குப் பொருத்தி, Generator மற்றும் Motor பண்பு வளைவுகளைப் பார்ப்போம்.',
    thanglish:
      'Lesson 1-la DC machine parts, EMF equation, armature reaction basics paathom. Ippo adhe formulas-ah real load-ku apply panni Generator & Motor characteristics curves epdi maardhunnu connect panni paakalam.',
    english:
      'Building directly on Lesson 1’s construction, EMF equation, and armature reaction, we now apply them under real load to understand DC generator and motor characteristic curves.'
  },
  3: {
    fromLesson: 2,
    fromLabel: 'Back EMF, Speed & Torque Equations',
    toLabel: 'Starters, Speed Control, Braking & Testing',
    linkPrinciple: 'Starting high current, controlling N = Eb/kΦ, stopping & measuring η',
    tamil:
      'இரண்டாம் பாடத்தில் Back EMF மற்றும் வேக-டார்க் சமன்பாடுகளைத் தெளிவாகப் புரிந்துகொண்டோம். இப்போது N = 0 ஆகும்போது Back EMF பூஜ்ஜியம் என்பதால் Starter ஏன் தேவை, வேகத்தை எப்படி மாற்றுவது, எப்படி நிறுத்துவது மற்றும் செயல்திறனை எப்படிச் சோதிப்பது என்று தொடர்ச்சியாகப் பார்ப்போம்.',
    thanglish:
      'Lesson 2-la Back EMF, speed & torque equations paathom. Ippo N = 0-na Eb = 0 — so Starter yen venum, speed control, braking, efficiency testing ellam adhe equation-la irundhu step-by-step paakalam.',
    english:
      'From Lesson 2’s Back EMF and speed equations, we now solve the practical questions: how to start safely when Eb = 0, how to control speed, how to brake, and how to test efficiency.'
  },
  4: {
    fromLesson: 3,
    fromLabel: 'DC Rotating Machines (Complete)',
    toLabel: 'Transformers: Principle, Construction & Tests',
    linkPrinciple: 'Same Faraday’s Law — stop the rotor, make the flux AC!',
    tamil:
      'இத்துடன் DC இயந்திரங்களின் மூன்று பாடங்களும் முடிந்தன! இப்போது ஒரு முக்கியமான திருப்பம்: DC இயந்திரத்தில் காந்தப் புலம் நிலையாக இருந்து கம்பி சுழன்றது. இப்போது கம்பியை நிறுத்திவிட்டு காந்தப் புலத்தை AC ஆக மாற்றினால் — அதாவது நகரும் பாகம் இல்லாத Transformer பிறக்கிறது! Faraday விதி அதேதான்.',
    thanglish:
      'Ippodhu DC machines 3 lessons complete! Oru super link paaru: DC-la flux static, coil rotating. Ippo coil-ah stop panni flux-ah AC-aa maathuna — zero moving parts-oda Transformer pirakkudhu! Same Faraday’s law.',
    english:
      'DC machines are now complete! Here is the big conceptual bridge: keep the coils stationary and make the magnetic flux alternating — the exact same Faraday’s Law gives us the static Transformer.'
  },
  5: {
    fromLesson: 4,
    fromLabel: 'Transformer Equivalent Circuit & OC/SC Tests',
    toLabel: 'Efficiency, All-Day η, VR & Parallel Operation',
    linkPrinciple: 'Use measured W0, Wsc, R0, X0 to calculate performance',
    tamil:
      'நான்காம் பாடத்தில் OC, SC மற்றும் Sumpner சோதனைகள் மூலம் இழப்புகளையும் Equivalent Circuit மதிப்புகளையும் கண்டறிந்தோம். இப்போது அந்த மதிப்புகளைக் கொண்டு Transformer-இன் செயல்திறன், All-Day Efficiency, Voltage Regulation மற்றும் இணை இயக்கத்தைக் கணக்கிடுவோம்.',
    thanglish:
      'Lesson 4-la OC, SC, Sumpner tests moolama losses & equivalent circuit values eduthom. Ippo adha use panni Commercial & All-Day efficiency, Voltage Regulation, parallel operation ellam calculate pannalam.',
    english:
      'Using the losses and equivalent-circuit parameters found in Lesson 4 via OC and SC tests, we now evaluate commercial efficiency, all-day efficiency, voltage regulation, and parallel operation.'
  },
  6: {
    fromLesson: 5,
    fromLabel: 'Single-Phase Transformer Performance',
    toLabel: '3-Phase Transformers, Scott & Autotransformer',
    linkPrinciple: 'Scale 1φ units into power-grid 3φ banks & copper-saving taps',
    tamil:
      'ஐந்தாம் பாடத்தில் ஒற்றை-பேஸ் Transformer செயல்திறன் மற்றும் இணை இயக்கம் வரை பார்த்தோம். ஆனால் மின் உற்பத்தி மற்றும் விநியோக அமைப்பு மூன்று-பேஸ்! இப்போது 3-Phase இணைப்புகள், Vector Groups, Open-Delta, Scott, மற்றும் தாமிரத்தைச் சேமிக்கும் Autotransformer ஆகியவற்றைப் பார்ப்போம்.',
    thanglish:
      'Lesson 5-la single-phase transformer performance mudichom. Real power grid 3-phase! So ippo Y-Delta vector groups, Open-Delta, Scott, and copper-saving Autotransformer epdi connect aagudhunnu paakalam.',
    english:
      'Having mastered single-phase transformers, we now scale up to real 3-phase power systems — covering vector groups, Open-Delta, Scott T–T conversion, and the copper-saving autotransformer.'
  },
  7: {
    fromLesson: 6,
    fromLabel: '3-Phase Static Transformers',
    toLabel: '3-Phase Induction Motor: RMF, Slip & Tests',
    linkPrinciple: 'An Induction Motor is literally a rotating 3-phase Transformer!',
    tamil:
      'அற்புதமான இணைப்பு இதுதான்! Transformer-இல் மூன்று-பேஸ் இணைப்புகள் வரை பார்த்தோம். இப்போது Transformer-இன் Secondary காயிலை Short-circuit செய்து சுழல விட்டால் என்ன ஆகும்? அதுதான் 3-Phase Induction Motor — ஒரு சுழலும் மின்மாற்றி! இப்போது RMF, Slip, Torque-Slip மற்றும் Circle Diagram பற்றிப் பார்ப்போம்.',
    thanglish:
      'Idhudhaan Electrical Machines-la best link! Transformer-la 3-phase paathom. Ippo adhe Transformer secondary-ah short panni rotate panna vitta — adhudhaan 3-Phase Induction Motor (Rotating Transformer)! RMF, Slip, Torque-Slip & Tests start pannalam.',
    english:
      'Here is the most famous bridge in electrical machines: short-circuit the secondary of a 3-phase transformer and let it rotate — you get a 3-phase Induction Motor! Let’s dive into RMF, slip, torque, and tests.'
  },
  8: {
    fromLesson: 7,
    fromLabel: 'Induction Motor RMF, Torque-Slip & Tests',
    toLabel: 'Starters, V/f Speed Control & IM Braking',
    linkPrinciple: 'Control starting inrush, adjust Ns = 120f/P & brake safely',
    tamil:
      'ஏழாம் பாடத்தில் RMF, Slip, மற்றும் Torque-Slip வளைவுகளைத் தெளிவாகப் புரிந்துகொண்டோம். இப்போது N = 0-இல் 5 முதல் 8 மடங்கு Starting Current வருவதால் ஸ்டார்ட்டர்கள், V/f வேகக் கட்டுப்பாடு, மற்றும் 3-Phase பிரேக்கிங் முறைகளைப் பார்ப்போம்.',
    thanglish:
      'Lesson 7-la RMF, Slip, Torque-Slip curve paathom. Ippo start aagumbodhu 5-8x current varudhunaala Starters, speed formula Ns=120f/P use panni V/f control, and braking modes epdi work aagudhunnu paakalam.',
    english:
      'Now that we understand the torque-slip curve from Lesson 7, we apply it practically: reducing starting inrush current, controlling speed via frequency and poles, and braking the rotor safely.'
  },
  9: {
    fromLesson: 8,
    fromLabel: '3-Phase Induction Motors',
    toLabel: 'Single-Phase, LIM, Hysteresis & Universal Motors',
    linkPrinciple: 'What if we only have a 1φ home supply — no natural RMF?',
    tamil:
      'மூன்று-பேஸ் Induction Motor எளிதாகத் தானே சுழலும் என்று பார்த்தோம். ஆனால் வீட்டில் இருப்பது ஒற்றை-பேஸ் (1φ) சப்ளை மட்டுமே! அதில் ஏன் தானே சுழலும் காந்தப் புலம் இல்லை, அதை எப்படித் தொடங்குவது, அதோடு LIM, Hysteresis, Reluctance மற்றும் Universal மோட்டார்களையும் பார்ப்போம்.',
    thanglish:
      '3-phase supply irundha RMF easy-aa create aagum. Aana veetula single-phase supply dhaan! So 1-phase IM yen self-start aagala, adha epdi start panradhu, koodave LIM, Hysteresis, Reluctance, Universal motors paakalam.',
    english:
      '3-phase supplies naturally create a rotating magnetic field, so 3φ motors self-start. Now we ask: what happens on a single-phase home supply? Plus we connect linearly to LIM, Hysteresis, Reluctance, and Universal motors.'
  },
  10: {
    fromLesson: 9,
    fromLabel: 'Induction Motors (Slip > 0)',
    toLabel: 'Alternators: Construction, VR & Parallel Operation',
    linkPrinciple: 'Eliminate slip completely (Slip = 0) & generate 3φ AC power!',
    tamil:
      'இதுவரை பார்த்த Induction மோட்டார்களில் Slip எப்போதும் பூஜ்ஜியத்தை விட அதிகமாக இருந்தது. இப்போது அந்த Slip-ஐப் பூஜ்ஜியமாக்கி (N = Ns), DC-ஆல் தூண்டப்பட்ட Rotor-ஐச் சுழல விட்டால் — உலகிற்கே மின்சாரம் தரும் Synchronous Alternator பிறக்கிறது! இதிலிருந்து இறுதிப் பகுதி தொடங்குகிறது.',
    thanglish:
      'Idhuvaraikkum Induction motor-la Slip eppovume zero-ah vida adhigam. Ippo Slip = 0 (N = Ns) aakki rotor-ku DC excitation koduthaa — Power plant-la electricity produce panra Synchronous Alternator ready! Final pillar start!',
    english:
      'Every induction machine we studied requires slip > 0. Now remove slip completely (N = Ns) and feed DC excitation to the rotor — we enter the final pillar: Synchronous Alternators that power our grid.'
  },
  11: {
    fromLesson: 10,
    fromLabel: 'Synchronous Alternators (Generating Mode)',
    toLabel: 'Synchronous Motor, V-Curves, PMSM, BLDC & Stepper',
    linkPrinciple: 'Run the exact same machine as a motor & evolve into modern EV drives',
    tamil:
      'பத்தாம் பாடத்தில் Synchronous Alternator மின்சாரம் தயாரிப்பதைப் பார்த்தோம். இப்போது அதே இயந்திரத்திற்கு AC மின்சாரம் கொடுத்தால் அது Synchronous Motor ஆகச் சுழலும்! V-Curves, Damper Winding, அதைத் தொடர்ந்து நவீன EV மற்றும் Robotics-இல் பயன்படும் PMSM, PMBLDC மற்றும் Stepper மோட்டார்களுடன் நம் முழுப் பாடத்திட்டத்தையும் நிறைவு செய்வோம்.',
    thanglish:
      'Lesson 10-la Synchronous Alternator power generate panradha paathom. Ippo adhe machine-ku AC supply koduthaa Synchronous Motor! V-curves, Damper winding, plus modern EV & robotics motors (PMSM, PMBLDC, Stepper)-oda full syllabus finish pannalam!',
    english:
      'In Lesson 10 we ran the synchronous machine as a generator. Now we reverse power flow to run it as a Synchronous Motor (V-curves & damper winding) and finish the syllabus with modern PMSM, PMBLDC, and Stepper drives.'
  }
};

// Scene-by-scene spoken lecturer bridge links (connects scene i-1 -> scene i seamlessly)
// Keyed by scene.id. Only non-empty bridges are prepended in Continuous Lecture Mode.
export const SCENE_BRIDGES = {
  // Lesson 1: DC Machines Basics
  'u5-l1-s1': {
    recallTag: 'Foundation · Day 1',
    tamil: 'முதலில் அடிப்படைக்குச் செல்வோம். ஒவ்வொரு DC இயந்திரத்திற்குள்ளும் என்ன பாகங்கள் இருக்கின்றன என்று பார்ப்போம்.',
    thanglish: 'First basic-la irundhu start pannalam — oru DC machine ulla enna parts irukku?',
    english: 'Let us begin at the foundation — looking inside a DC machine at its core parts.'
  },
  'u5-l1-s2': {
    recallTag: 'From Construction → Windings',
    tamil: 'கோர் பாகங்களைப் பார்த்துவிட்டோம். இப்போது அந்த ஆர்மேச்சர் ஸ்லாட்டுகளில் கம்பிகளை எப்படி இணைப்பது — Lap-ஆ Wave-ஆ?',
    thanglish: 'Core parts paathutom; ippo armature slots-la coils epdi connect pannalam — Lap or Wave?',
    english: 'Now that we know the core parts, let us see how coils are wound in the armature slots: Lap versus Wave.'
  },
  'u5-l1-s3': {
    recallTag: 'From A = P or 2 → EMF',
    tamil: 'இப்போது அந்த இணையான பாதைகள் A-வைப் பயன்படுத்தி, உருவாகும் EMF மற்றும் டார்க் சமன்பாட்டை உருவாக்குவோம்.',
    thanglish: 'Ippo andha parallel paths A-va use panni EMF & Torque equation derive pannalam.',
    english: 'Using those parallel paths A, we now build the fundamental EMF and Torque equations.'
  },
  'u5-l1-s3b': {
    recallTag: 'From Φ in EMF → How Φ is made',
    tamil: 'EMF சமன்பாட்டில் Φ உள்ளது அல்லவா? அந்த காந்தப் பாயத்தை எப்படித் தயாரிப்பது என்பதே Excitation முறைகள்.',
    thanglish: 'EMF equation-la Φ irukku illaya? Andha flux-ah epdi generate panradhudhaan Excitation methods.',
    english: 'Notice Φ in our EMF equation? Next, let us see the four ways to produce that magnetic field flux.'
  },
  'u5-l1-s4': {
    recallTag: 'From Load Current → Flux Distortion',
    tamil: 'இயந்திரத்திற்கு லோடு கொடுக்கும்போது ஆர்மேச்சரில் மின்னோட்டம் பாயும். அது முக்கியக் காந்தப் புலத்தை என்ன செய்கிறது என்று பார்ப்போம்.',
    thanglish: 'Load podumbodhu armature current flow aagum. Adhu main flux-ah epdi affect pannudhunnu paakalam.',
    english: 'When load current flows through the armature, it disturbs the main field flux — this is armature reaction.'
  },
  'u5-l1-s5': {
    recallTag: 'From Shifting MNA → Sparking',
    tamil: 'காந்த நடுநிலை அச்சு (MNA) நகர்ந்ததால் பிரஷ்களில் தீப்பொறி வருகிறது! அதைத் தடுக்கும் Commutation நுட்பத்தைப் பார்ப்போம்.',
    thanglish: 'MNA shift aanadhunaala brushes-la spark varudhu! Adha prevent panra Commutation paakalam.',
    english: 'Because armature reaction shifts the magnetic neutral axis, sparking occurs — leading us straight to commutation.'
  },
  'u5-l1-s6': {
    recallTag: 'Now Solve an Example',
    tamil: 'படித்த அனைத்துக் கோட்பாடுகளையும் இப்போது ஒரு 4-Pole ஜெனரேட்டர் கணக்கின் மூலம் உறுதிப்படுத்துவோம்.',
    thanglish: 'Padicha concepts ellam ippo oru real 4-pole numerical example moolama confirm pannalam.',
    english: 'Let us lock in these concepts by solving a classic 4-pole DC generator EMF problem step by step.'
  },

  // Lesson 2: DC Generator & Motor Characteristics
  'u5-l2-s2': {
    recallTag: 'From OCC → Parallel Operation',
    tamil: 'தனித்தனி ஜெனரேட்டர்களின் வளைவுகளைப் பார்த்தோம். இப்போது பெரிய லோடுக்கு இரண்டை இணையாக இயக்குவது எப்படி என்று பார்ப்போம்.',
    thanglish: 'Individual generator curves paathom; ippo heavy load-ku rendu generators parallel-la epdi run pannalam?',
    english: 'Now that we know each generator’s voltage curve, let us see how two generators share load in parallel.'
  },
  'u5-l2-s3': {
    recallTag: 'Flip Generator → Motor',
    tamil: 'இதுவரை ஜெனரேட்டரைப் பார்த்தோம். இப்போது அதே இயந்திரத்திற்கு DC சப்ளை கொடுத்தால் அது மோட்டார் ஆக மாறிவிடும்!',
    thanglish: 'Idhuvaraikkum generator paathom. Ippo adhe machine-ku DC supply koduthaa — adhu Motor!',
    english: 'Now reverse the energy flow: feed DC supply into the same machine and it becomes a DC motor with Back EMF.'
  },
  'u5-l2-s4': {
    recallTag: 'From Eb & T → Max Power',
    tamil: 'Back EMF சமன்பாட்டிலிருந்து மோட்டாரின் அதிகபட்ச திறன் எப்போது கிடைக்கும் என்ற முக்கியத் தேர்வுக் கேள்விக்கு வருவோம்.',
    thanglish: 'Back EMF equation-la irundhu eppodhu maximum power kedaikkum-nra TNPSC favorite concept paakalam.',
    english: 'Differentiating the Back EMF power equation reveals the famous maximum-power condition tested in AE exams.'
  },
  'u5-l2-s5': {
    recallTag: 'Verify with Example',
    tamil: 'அந்த Eb = V/2 விதியை ஒரு எளிய கணக்கில் உடனடியாகச் செய்து பார்ப்போம்.',
    thanglish: 'Andha Eb = V/2 rule-ah oru quick numerical-la solve panni verify pannalam.',
    english: 'Let us verify that maximum-power condition immediately with a worked numerical example.'
  },

  // Lesson 3: Starters, Speed Control, Braking & Testing
  'u5-l3-s2': {
    recallTag: 'After Starting → Control Speed',
    tamil: 'மோட்டாரைப் பாதுகாப்பாகத் தொடங்கிவிட்டோம். இப்போது அதன் வேகத்தை நமக்குத் தேவையான அளவிற்கு எப்படி மாற்றுவது?',
    thanglish: 'Motor safely start aayiduchu; ippo speed-ah venumna kuraikka or kootta epdi control panradhu?',
    english: 'Now that the motor is safely running, let us learn how to vary its speed above and below rated speed.'
  },
  'u5-l3-s3': {
    recallTag: 'After Running → How to Stop',
    tamil: 'ஓடும் மோட்டாரை வேகமாகவும் பாதுகாப்பாகவும் நிறுத்துவது எப்படி? மூன்று மின் பிரேக்கிங் முறைகளைப் பார்ப்போம்.',
    thanglish: 'Run aagura motor-ah fast & safely stop panna 3 electric braking methods paakalam.',
    english: 'Once we can start and control speed, the next step is stopping fast using three electric braking methods.'
  },
  'u5-l3-s4': {
    recallTag: 'Check Losses & Efficiency',
    tamil: 'இயந்திரத்தை இயக்கினோம், நிறுத்தினோம்; இப்போது அதன் இழப்புகளையும் செயல்திறனையும் அளவிடும் சோதனைகளைப் பார்ப்போம்.',
    thanglish: 'Start, control, brake paathom; ippo losses & efficiency measure panra tests paakalam.',
    english: 'To complete DC machines, we must measure losses and efficiency accurately using standard machine tests.'
  },
  'u5-l3-s5': {
    recallTag: 'Swinburne Calculation',
    tamil: 'Swinburne சோதனையைப் பயன்படுத்தி நிலையான இழப்பையும் அதிகபட்ச செயல்திறன் மின்னோட்டத்தையும் கணக்கிடுவோம்.',
    thanglish: 'Swinburne test data vachi constant loss & max efficiency current calculate pannalam.',
    english: 'Let us put Swinburne’s test to work with a step-by-step efficiency calculation.'
  },

  // Lesson 4: Transformers Construction & Tests
  'u5-l4-s2': {
    recallTag: 'From Equation → Physical Core',
    tamil: 'EMF சமன்பாடு புரிந்துவிட்டது. அந்த காந்தப் பாயத்தை இழப்பின்றி எடுத்துச் செல்ல Core மற்றும் Shell வகை கட்டமைப்புகள் எப்படி அமைக்கப்படுகின்றன?',
    thanglish: 'EMF equation clear! Ippo flux-ah loss illama kondu poga Core vs Shell construction paakalam.',
    english: 'Now that we have the EMF equation, let us inspect how Core and Shell steel laminations carry the flux safely.'
  },
  'u5-l4-s3': {
    recallTag: 'How to Measure Losses',
    tamil: 'பெரிய Transformer-ஐ முழு லோடில் சோதிக்க முடியாது. அதற்குப் பதிலாக OC மற்றும் SC சோதனைகளை எப்படிச் செய்கிறார்கள் என்று பார்ப்போம்.',
    thanglish: 'Periya transformer-ku full load poda mudiyadhu; adhanaala OC & SC tests epdi panraangannu paakalam.',
    english: 'Large transformers cannot be full-loaded in the lab — instead we separate their losses with OC and SC tests.'
  },
  'u5-l4-s4': {
    recallTag: 'Full-Load Without Waste',
    tamil: 'OC மற்றும் SC சோதனையில் வெப்ப உயர்வு தெரியாது. அதற்காகவே Sumpner Back-to-Back சோதனை பயன்படுகிறது!',
    thanglish: 'OC/SC-la temperature rise theriyadhu. Adhukkaaga dhaan Sumpner Back-to-Back test!',
    english: 'When we also need full-load temperature rise without wasting full power, we upgrade to Sumpner’s test.'
  },
  'u5-l4-s2b': {
    recallTag: 'Build the Circuit Model',
    tamil: 'இப்போது இந்த எல்லா சோதனை மதிப்புகளையும் ஒரே Equivalent Circuit மற்றும் Phasor படமாக இணைத்துப் பார்ப்போம்.',
    thanglish: 'Ippo indha test parameters ellam oru Equivalent Circuit & Phasor diagram-la connect panni paakalam.',
    english: 'Next, we unite all measured resistances and reactances into the complete Equivalent Circuit and Phasor Diagram.'
  },
  'u5-l4-s5': {
    recallTag: 'Solved AE 2026 Problem',
    tamil: 'Turns Ratio மற்றும் Referred Voltage ஆகியவற்றை 2026 தேர்வுக் கணக்கின் மூலம் நேரடியாகத் தீர்ப்போம்.',
    thanglish: 'Turns ratio & referred voltage-ah AE 2026 exam question-la solve panni paakalam.',
    english: 'Let us apply turns ratio and referred voltage directly to an AE 2026 exam problem.'
  },

  // Lesson 5: Efficiency, All-Day, VR, Parallel
  'u5-l5-s2': {
    recallTag: 'From Full-Load → 24-Hour Load',
    tamil: 'Power Transformer எப்போதும் ஒரே லோடில் ஓடும். ஆனால் Distribution Transformer 24 மணி நேரமும் மாறும் லோடில் இயங்கும் — அதற்கே All-Day Efficiency!',
    thanglish: 'Power tx steady load; aana Distribution tx 24 hrs varying load — adhuku dhaan All-Day Efficiency!',
    english: 'Commercial efficiency suits constant-load power transformers; distribution transformers need 24-hour All-Day efficiency.'
  },
  'u5-l5-s3': {
    recallTag: 'Check Output Voltage Drop',
    tamil: 'செயல்திறன் நன்றாக இருந்தால் மட்டும் போதாது — லோடு மாறும்போது Secondary வோல்டேஜ் எவ்வளவு குறைகிறது என்பதே Voltage Regulation.',
    thanglish: 'Efficiency mattum podhaadhu — load maarumbodhu voltage drop evlo? Adhudhaan Voltage Regulation.',
    english: 'Beyond efficiency, we must guarantee steady output voltage under varying power factor — Voltage Regulation.'
  },
  'u5-l5-s4': {
    recallTag: 'Connect Two Transformers',
    tamil: 'இப்போது இரண்டு Transformer-களை இணையாக இணைத்து ஒரே லோடைப் பகிரும் விதிகளைப் பார்ப்போம்.',
    thanglish: 'Ippo rendu transformers parallel-la connect panni load share panra conditions paakalam.',
    english: 'Finally, when demand exceeds one unit, we connect transformers in parallel under strict matching rules.'
  },
  'u5-l5-s5': {
    recallTag: 'Solved AE 2024 Problem',
    tamil: 'அதிகபட்ச செயல்திறனுக்கான kVA லோடை ஒரு 2024 தேர்வுக் கணக்கில் கணக்கிடுவோம்.',
    thanglish: 'Max efficiency kVA load-ah AE 2024 numerical-la step-by-step solve pannalam.',
    english: 'Let us solve the AE 2024 maximum-efficiency kVA load problem step by step.'
  },

  // Lesson 6: 3-Phase & Autotransformer
  'u5-l6-s2': {
    recallTag: 'From 3 Units → 2 Units',
    tamil: 'மூன்று Transformer-களில் ஒன்று பழுதானால் என்ன செய்வது? Open-Delta மற்றும் 3-to-2 Phase மாற்றும் Scott இணைப்பைப் பார்ப்போம்.',
    thanglish: '3 units-la onnu fail aana enna pannalam? Open-Delta (V-V) & Scott (T-T) paakalam.',
    english: 'What if one unit fails in a Delta bank? Open-Delta keeps power flowing, and Scott converts 3φ to 2φ.'
  },
  'u5-l6-s3': {
    recallTag: 'From Two Windings → One',
    tamil: 'இரண்டு தனி வைண்டிங்குகளை ஒரே வைண்டிங்காக மாற்றி விட்டால் என்ன நடக்கும்? அதுவே தாமிரத்தைச் சேமிக்கும் Autotransformer!',
    thanglish: 'Rendu separate windings-ah onna merge panna — copper save panra Autotransformer!',
    english: 'Now merge the primary and secondary into one shared winding — saving copper as an Autotransformer.'
  },
  'u5-l6-s4': {
    recallTag: 'Conversion Numerical',
    tamil: 'ஒரு 2-Winding Transformer-ஐ Autotransformer ஆக மாற்றினால் kVA திறன் எப்படி உயர்கிறது என்று கணக்கிடுவோம்.',
    thanglish: '2-winding transformer-ah Autotransformer-aa maathuna kVA rating evlo high aagudhunnu paakalam.',
    english: 'Let us calculate how sharply kVA capacity jumps when converting a 2-winding unit into an autotransformer.'
  },

  // Lesson 7: Induction Motors RMF, Slip, Tests
  'u5-l7-s2': {
    recallTag: 'From RMF → Rotor Types',
    tamil: 'சுழலும் காந்தப் புலம் (RMF) உருவானவுடன், அது எந்த வகை Rotor-ஐத் தள்ளிச் சுழல வைக்கிறது — Squirrel-Cage-ஆ Slip-Ring-ஆ?',
    thanglish: 'RMF create aayiduchu; ippo adhu edha push panni rotate pannudhu — Cage vs Slip-Ring & power flow!',
    english: 'With the rotating magnetic field established, let us compare rotor designs and trace power flow across the air gap.'
  },
  'u5-l7-s3': {
    recallTag: 'From Power Flow → Torque Curve',
    tamil: 'இப்போது Air-Gap திறனிலிருந்து டார்க்-ஸ்லிப் வளைவை வரைந்து, அதிகபட்ச டார்க் எப்போது கிடைக்கிறது என்று பார்ப்போம்.',
    thanglish: 'Power flow-la irundhu Torque-Slip curve draw panni max torque & rotor resistance effect paakalam.',
    english: 'From air-gap power flow, we derive the complete torque-slip curve and see how rotor resistance shifts peak torque.'
  },
  'u5-l7-s4': {
    recallTag: 'Real-World Abnormalities',
    tamil: 'வளைவைப் பார்த்தோம். இப்போது மோட்டாரில் ஏற்படும் Crawling, Cogging பிரச்சனைகளையும் சோதனை முறைகளையும் பார்ப்போம்.',
    thanglish: 'Curve paathutom; ippo practical issues Crawling, Cogging & IM test setups paakalam.',
    english: 'Next, we inspect harmonic effects like crawling and cogging, and begin the No-Load and Blocked-Rotor tests.'
  },
  'u5-l7-s4b': {
    recallTag: 'Plot the Circle Diagram',
    tamil: 'அந்த No-Load மற்றும் Blocked-Rotor சோதனை மதிப்புகளிலிருந்து மொத்த மோட்டார் செயல்பாட்டையும் காட்டும் Circle Diagram வரைவோம்.',
    thanglish: 'No-load & blocked-rotor readings vachi full motor performance kaatra Circle Diagram draw pannalam.',
    english: 'Those two simple test points let us construct the complete Circle Diagram to predict motor performance graphically.'
  },
  'u5-l7-s5': {
    recallTag: 'Solved IM Power Flow',
    tamil: 'Slip, Rotor Frequency, மற்றும் Rotor Copper Loss மூன்றையும் ஒரே கணக்கில் சுலபமாகத் தீர்ப்போம்.',
    thanglish: 'Slip, rotor frequency & rotor copper loss — moonum ore example-la solve pannalam.',
    english: 'Let us calculate slip, rotor frequency, and rotor copper loss together in one clear example.'
  },

  // Lesson 8: IM Starters, Speed Control, Braking
  'u5-l8-s2': {
    recallTag: 'From Starting → Speed Control',
    tamil: 'மோட்டார் ஸ்டார்ட் ஆகிவிட்டது. இப்போது Frequency மற்றும் Pole-களை மாற்றி அதன் வேகத்தைக் கட்டுப்படுத்தும் V/f உள்ளிட்ட முறைகளைப் பார்ப்போம்.',
    thanglish: 'Start aayiduchu; ippo V/f control, pole changing, Kramer & Scherbius speed control paakalam.',
    english: 'With safe starting solved, we now control induction motor speed efficiently using V/f, poles, and slip recovery.'
  },
  'u5-l8-s3': {
    recallTag: 'From Running → Braking',
    tamil: 'ஓடும் 3-Phase Induction மோட்டாரை நிறுத்துவதற்கு Regenerative, Plugging மற்றும் DC Dynamic பிரேக்கிங் முறைகளைப் பார்ப்போம்.',
    thanglish: 'Running 3φ IM-ah stop panna Regenerative, Plugging & DC Dynamic braking paakalam.',
    english: 'Next, we complete 3φ drive control by comparing regenerative, plugging, and DC dynamic braking.'
  },
  'u5-l8-s4': {
    recallTag: 'Star-Delta Torque Example',
    tamil: 'Star-Delta ஸ்டார்ட்டரில் Starting Torque ஏன் 1/3 ஆகக் குறைகிறது என்பதைக் கணக்கிட்டுப் பார்ப்போம்.',
    thanglish: 'Star-Delta starter-la starting torque yen 1/3 aagudhunnu calculation moolama paakalam.',
    english: 'Let us verify quantitatively why a Star-Delta starter cuts both line current and starting torque to one-third.'
  },

  // Lesson 9: Single-Phase & Special Motors
  'u5-l9-s2': {
    recallTag: 'Now Fix Self-Starting',
    tamil: 'இரண்டு எதிர்-சுழல் காந்தப் புலங்களால் மோட்டார் தானே ஓடவில்லை என்று பார்த்தோம். இப்போது Capacitor மற்றும் Split-Phase மூலம் அதை எப்படிச் சுழல வைப்பது?',
    thanglish: 'Double revolving field-naala self-start aagala; ippo Split-Phase, Capacitor & Shaded-Pole epdi fix pannudhu?',
    english: 'Now that we see why a single-phase motor cannot self-start, let us explore how phase-splitting designs break the tie.'
  },
  'u5-l9-s3': {
    recallTag: 'Unroll Into Linear & Special',
    tamil: 'வட்ட மோட்டாரைத் தட்டையாக விரித்தால் Linear Induction Motor! அதோடு Hysteresis மற்றும் Reluctance மோட்டார்களையும் பார்ப்போம்.',
    thanglish: 'Circular IM-ah flat-aa open panna LIM! Koodave Hysteresis & Reluctance motors paakalam.',
    english: 'Unroll a rotary induction motor flat and you get a Linear Induction Motor — alongside Hysteresis and Reluctance motors.'
  },
  'u5-l9-s4': {
    recallTag: 'LIM Linear Speed Numerical',
    tamil: 'LIM-இன் நேர்க்கோட்டு வேகத்தை ஒரு நேரடி எடுத்துக்காட்டில் கணக்கிடுவோம்.',
    thanglish: 'LIM linear velocity formula-va oru simple example-la solve pannalam.',
    english: 'Let us calculate the linear synchronous and actual speed of a LIM in a worked example.'
  },

  // Lesson 10: Alternators
  'u5-l10-s2': {
    recallTag: 'From Construction → Load Reaction',
    tamil: 'ஆல்டர்னேட்டர் கட்டமைப்பும் Winding Factor-உம் பார்த்தோம். இப்போது லோடு சேரும்போது மின்னழுத்த ஒழுங்குமுறை (VR) எப்படி மாறுகிறது என்று பார்ப்போம்.',
    thanglish: 'Construction & winding factor paathom; ippo load podumbodhu Voltage Regulation epdi maarudhu?',
    english: 'Now let us examine how alternator armature reaction shifts terminal voltage across unity, lag, and lead loads.'
  },
  'u5-l10-s3': {
    recallTag: 'Power Transfer Angle δ',
    tamil: 'அந்த மின்னழுத்தப் படத்திலிருந்து பவர் கிரிட்டில் மிக முக்கியமான Power-Angle சமன்பாட்டைப் பெறுவோம்.',
    thanglish: 'Andha phasor diagram-la irundhu grid stability-ku mukkiyamaana Power-Angle equation edukkalam.',
    english: 'From the phasor diagram, we derive the power-angle relationship that governs grid stability.'
  },
  'u5-l10-s4': {
    recallTag: 'Connect to the Power Grid',
    tamil: 'ஒரே ஒரு ஆல்டர்னேட்டர் போதாது — பல ஆல்டர்னேட்டர்களை Infinite Bus-இல் இணைத்து P மற்றும் Q-வை எப்படிப் பகிர்வது என்று பார்ப்போம்.',
    thanglish: 'Oru alternator podhaadhu; pala alternators Infinite Bus-oda synchronize panni P & Q share panradhu epdi?',
    english: 'Next, we synchronize multiple alternators onto an infinite bus and control active and reactive power independently.'
  },
  'u5-l10-s5': {
    recallTag: 'Harmonic Elimination Example',
    tamil: '5-வது ஹார்மோனிக்கை நீக்கத் தேவையான Short-Pitch கோணத்தைக் கணக்கிட்டுப் பார்ப்போம்.',
    thanglish: '5th harmonic eliminate panna Short-Pitch angle evlonnu solve pannalam.',
    english: 'Let us compute the exact short-pitch chording angle required to eliminate the 5th harmonic.'
  },

  // Lesson 11: Synchronous Motor, PMSM, BLDC, Stepper
  'u5-l11-s2': {
    recallTag: 'Starting & Stability',
    tamil: 'V-Curve மூலம் Power Factor-ஐக் கட்டுப்படுத்தினோம். இப்போது Synchronous மோட்டார் ஏன் தானே தொடங்குவதில்லை, Damper Winding என்ன செய்கிறது என்று பார்ப்போம்.',
    thanglish: 'V-curve paathom; ippo Sync motor yen self-start aagala & Damper winding enna magic pannudhu?',
    english: 'Beyond power-factor control with V-curves, let us see how damper windings solve both starting and hunting.'
  },
  'u5-l11-s3': {
    recallTag: 'Modern Permanent-Magnet Evolution',
    tamil: 'பழைய DC Rotor-க்குப் பதிலாக நிரந்தரக் காந்தங்களை வைத்தால் — நவீன EV-இல் இயங்கும் PMSM மற்றும் PMBLDC மோட்டார்கள் உருவாகின்றன!',
    thanglish: 'DC field winding-ku badhila Permanent Magnet vachaa — modern EV PMSM & PMBLDC ready!',
    english: 'Replace the wound DC rotor field with permanent magnets and you step into modern EV drives: PMSM and PMBLDC.'
  },
  'u5-l11-s4': {
    recallTag: 'Precision Digital Steps',
    tamil: 'இறுதியாக, தொடர்ச்சியான சுழற்சியிலிருந்து துல்லியமான கோணப் படிகளாகச் சுழலும் Stepper மோட்டார்களைப் பார்ப்போம்.',
    thanglish: 'Last-aa continuous rotation-la irundhu precise angle steps-la move aagura Stepper motors paakalam!',
    english: 'Finally, for precision robotics and CNC positioning, we study Variable-Reluctance, PM, and Hybrid stepper motors.'
  },
  'u5-l11-s5': {
    recallTag: 'Final Worked Example & Wrap-Up',
    tamil: 'Stepper கோணத்தையும் வேகத்தையும் கணக்கிட்டு இந்த முழு Unit V விரிவுரையை வெற்றிகரமாக நிறைவு செய்வோம்!',
    thanglish: 'Final numerical! Stepper angle & speed solve panni indha complete Unit V lecture finish pannalam!',
    english: 'Let us solve the final stepper-angle and shaft-speed problem to conclude our complete Unit V masterclass!'
  }
};

export function getSceneBridge(sceneId, lessonNumber, sceneIdx) {
  if (SCENE_BRIDGES[sceneId]) return SCENE_BRIDGES[sceneId];
  // First scene of lesson 2..11 uses the lesson-to-lesson bridge automatically
  if (sceneIdx === 0 && LESSON_BRIDGES[lessonNumber]) {
    const lb = LESSON_BRIDGES[lessonNumber];
    return {
      recallTag: `From L${lb.fromLesson} → L${lessonNumber}`,
      tamil: lb.tamil,
      thanglish: lb.thanglish,
      english: lb.english
    };
  }
  return null;
}

export function getGlobalSceneIndex(lessons, lessonIdx, sceneIdx) {
  let count = 0;
  for (let i = 0; i < lessonIdx; i++) {
    count += lessons[i].scenes.length;
  }
  return count + sceneIdx;
}
