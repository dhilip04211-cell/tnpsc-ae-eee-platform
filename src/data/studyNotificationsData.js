/**
 * Real TNPSC / TNEB AE (Code 400 - EEE) notification pools:
 *  - 5 daily Mini-Quiz nudges (> 4/day)
 *  - 25 daily PYQs split into 5 × 5-PYQ batches
 *  - Exam Tips & Trap warnings
 *  - Bite-sized Exam Notes & formula recalls
 */

export const DAILY_PYQ_BATCHES = [
  {
    id: 'pyq_1',
    time: '07:15',
    timeLabel: '7:15 AM',
    title: 'PYQ Batch 1/5 (Q1–Q5 of 25)',
    shortTitle: 'Batch 1 · Q1–Q5',
    windowLabel: 'Morning Warm-up',
    count: 5,
    route: '/pyq-bank?status=unattempted',
    body: 'Start strong! Solve 5 verified TNPSC PYQs (1–5 of 25) before getting ready for office.'
  },
  {
    id: 'pyq_2',
    time: '13:15',
    timeLabel: '1:15 PM',
    title: 'PYQ Batch 2/5 (Q6–Q10 of 25)',
    shortTitle: 'Batch 2 · Q6–Q10',
    windowLabel: 'Lunch Break',
    count: 5,
    route: '/pyq-bank?tab=drive&paper=int-400-2026',
    body: 'Quick lunch target: solve 5 Code 400 (2026) Drive PYQs (6–10 of 25) on your phone to stay on pace.'
  },
  {
    id: 'pyq_3',
    time: '18:15',
    timeLabel: '6:15 PM',
    title: 'PYQ Batch 3/5 (Q11–Q15 of 25)',
    shortTitle: 'Batch 3 · Q11–Q15',
    windowLabel: 'After Office',
    count: 5,
    route: '/pyq-bank?tab=drive&paper=ceee-2024',
    body: 'Office done! Clear 5 CEEE 2024 PYQs (11–15 of 25) while unwinding to lock in momentum.'
  },
  {
    id: 'pyq_4',
    time: '19:30',
    timeLabel: '7:30 PM',
    title: 'PYQ Batch 4/5 (Q16–Q20 of 25)',
    shortTitle: 'Batch 4 · Q16–Q20',
    windowLabel: 'Evening Sprint',
    count: 5,
    route: '/pyq-bank?status=incorrect',
    body: 'Push to 20/25! Review 5 tricky or incorrect PYQs (16–20 of 25) and check every explanation.'
  },
  {
    id: 'pyq_5',
    time: '21:00',
    timeLabel: '9:00 PM',
    title: 'PYQ Batch 5/5 (Q21–Q25 of 25)',
    shortTitle: 'Batch 5 · Q21–Q25',
    windowLabel: 'Night Wrap-up',
    count: 5,
    route: '/pyq-bank?tab=drive&paper=int-400-2024',
    body: 'Finish strong! Complete your final 5 Drive PYQs (21–25 of 25) and protect your daily streak.'
  }
];

export const QUIZ_NUDGES = [
  {
    id: 'qz1',
    unitNumber: 1,
    question: 'At resonance in a series RLC circuit, what is the power factor and phase angle?',
    answer: 'Unity PF (cos φ = 1), Phase angle φ = 0° (XL = XC, Z = R minimum).',
    route: '/unit/1?tab=cheatsheet'
  },
  {
    id: 'qz2',
    unitNumber: 6,
    question: 'For a 3-phase balanced line, when does LG fault current exceed 3φ fault current?',
    answer: 'When X₀ < X₁ (solidly grounded alternator with low zero-sequence reactance).',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'qz3',
    unitNumber: 4,
    question: 'In a transformer, at what condition is efficiency maximum?',
    answer: 'When Iron Loss (Pi) = Copper Loss (x²·Pcu,fl). Fraction x = √(Pi / Pcu,fl).',
    route: '/unit/4?tab=cheatsheet'
  },
  {
    id: 'qz4',
    unitNumber: 4,
    question: 'Which DC motor has the highest starting torque and must never run at no-load?',
    answer: 'DC Series motor (T ∝ Ia² before saturation; speed N ∝ 1/Φ shoots dangerously high at no-load).',
    route: '/unit/4?tab=cheatsheet'
  },
  {
    id: 'qz5',
    unitNumber: 6,
    question: 'What is the relation between CB Making Current (Im) and Symmetrical Breaking Current (Ib)?',
    answer: 'Im (peak) = 2.55 × Ib (rms) — factor combines √2 peak and 1.8 DC asymmetry.',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'qz6',
    unitNumber: 6,
    question: 'What happens to String Efficiency of suspension insulators when a guard ring is added?',
    answer: 'It INCREASES by equalizing voltage distribution across all discs (reduces shunt capacitance effect).',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'qz7',
    unitNumber: 2,
    question: 'If a charge moves perpendicular to a uniform magnetic field, what is the work done?',
    answer: 'Zero! Magnetic force F = q(v × B) is always perpendicular to velocity v.',
    route: '/unit/2?tab=cheatsheet'
  },
  {
    id: 'qz8',
    unitNumber: 5,
    question: 'Which damping is used in a PMMC instrument?',
    answer: 'Eddy current damping (aluminum former moves inside the permanent magnet field).',
    route: '/unit/5?tab=cheatsheet'
  },
  {
    id: 'qz9',
    unitNumber: 7,
    question: 'What is the stability criterion for all poles of a continuous-time LTI system?',
    answer: 'All closed-loop poles must lie strictly in the LEFT half of the s-plane (Re(s) < 0).',
    route: '/unit/7?tab=cheatsheet'
  },
  {
    id: 'qz10',
    unitNumber: 8,
    question: 'Which logic gates are called Universal Gates?',
    answer: 'NAND and NOR gates — any Boolean function can be built using only NAND or only NOR.',
    route: '/unit/8?tab=cheatsheet'
  },
  {
    id: 'qz11',
    unitNumber: 9,
    question: 'In a single-phase full-bridge inverter, what is the RMS value of the fundamental output voltage?',
    answer: 'V₁,rms = (2√2 / π) · Vdc ≈ 0.9 · Vdc (total square-wave RMS is Vdc).',
    route: '/unit/9?tab=cheatsheet'
  },
  {
    id: 'qz12',
    unitNumber: 6,
    question: 'What is the effect of Ferranti effect on a lightly loaded or open-circuited long line?',
    answer: 'Receiving-end voltage Vr becomes GREATER than sending-end voltage Vs (charging current dominates).',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'qz13',
    unitNumber: 1,
    question: 'In a balanced delta connection, how does Line Current (IL) relate to Phase Current (Iph)?',
    answer: 'IL = √3 · Iph (lags Iph by 30°); Line Voltage VL = Phase Voltage Vph.',
    route: '/unit/1?tab=cheatsheet'
  },
  {
    id: 'qz14',
    unitNumber: 6,
    question: 'Which relay is most commonly used for long EHV transmission line protection?',
    answer: 'Mho (Admittance) relay — least affected by power swings and inherently directional.',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'qz15',
    unitNumber: 10,
    question: 'What is the typical value of Diversity Factor (DF) in a power distribution system?',
    answer: 'Always ≥ 1 (DF = Sum of individual max demands / Group max demand). Higher DF lowers cost/kWh.',
    route: '/unit/6?tab=powerlab'
  }
];

export const EXAM_TIPS = [
  {
    id: 'tip1',
    title: 'Per-Unit Trap Alert',
    body: 'Z_pu,new = Z_pu,old × (kV_old / kV_new)² × (MVA_new / MVA_old). Old kV stays on TOP; new MVA stays on TOP!',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'tip2',
    title: 'Speed Rule for Code 400',
    body: 'Solve easy theory Qs in Round 1 (≤25 sec each). Skip lengthy numericals for Round 2 so you never miss free marks.',
    route: '/practice'
  },
  {
    id: 'tip3',
    title: 'Read Units Twice Before Answering',
    body: 'TNPSC often swaps mH/H, kW/MW, RMS/Peak, and phase/line voltage in options. Circle the unit before clicking!',
    route: '/pyq-bank'
  },
  {
    id: 'tip4',
    title: 'Use Your 11 Working Saturdays Wisely',
    body: 'On Working Saturdays (10:00 AM–5:45 PM), aim for 2 light blocks + 25 PYQs. Save full 200-Q mocks for Sun/Holidays!',
    route: '/?attView=holidays#office-planner'
  },
  {
    id: 'tip5',
    title: 'Mistake Notebook > New Material',
    body: 'Revising 10 old mistakes beats reading 50 new lines. Check your Mistake Notebook before sleeping tonight.',
    route: '/revision?tab=mistakes&focus=1'
  },
  {
    id: 'tip6',
    title: 'RMS vs Peak Factor Trap',
    body: 'CB Breaking current is RMS (MVA / √3·kV), while Making current is PEAK (2.55 × Ib). Never mix them up!',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'tip7',
    title: 'Equal Area Criterion Shortcut',
    body: 'Transient stability holds when decelerating area (A₂) ≥ accelerating area (A₁). Critical clearing angle comes from A₁ = A₂.',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'tip8',
    title: 'Statement-Type Questions',
    body: 'In TNPSC "Which statements are correct?" Qs, eliminate ONE clearly false statement first—it cuts choices in half!',
    route: '/pyq-bank'
  },
  {
    id: 'tip9',
    title: 'String Efficiency Denominator',
    body: 'η = V_total / (n × V_bottom). Always use the disc NEAREST to the live conductor in the denominator.',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'tip10',
    title: 'Don’t Break Your Streak',
    body: 'Even on exhausting office days, doing ONE 5-PYQ batch keeps your study habit alive and stops avoidance guilt.',
    route: '/pyq-bank'
  },
  {
    id: 'tip11',
    title: 'High-Weight Focus First',
    body: 'Power Systems (Unit VI) & Electrical Machines (Unit IV) carry massive Code 400 marks—master them to 85%+ accuracy.',
    route: '/unit/6'
  },
  {
    id: 'tip12',
    title: 'Check Polarity & Sign in Control Systems',
    body: 'In Routh-Hurwitz, count sign changes strictly in the FIRST column only. Every sign change = 1 RHP pole!',
    route: '/unit/7?tab=cheatsheet'
  }
];

export const EXAM_NOTES = [
  {
    id: 'note1',
    unitNumber: 6,
    title: 'Note: Sag & Tension (Level Supports)',
    body: 'Sag S = wL² / (8T). With wind & ice: resultant w = √((wc + wi)² + ww²). Doubling span quadruples sag!',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'note2',
    unitNumber: 6,
    title: 'Note: Load Factor vs Diversity Factor',
    body: 'LF = Avg / Max (≤1) · DF = ΣIndiv.Max / Group Max (≥1). Avg Load = LF × (ΣIndiv.Max / DF).',
    route: '/unit/6?tab=cheatsheet'
  },
  {
    id: 'note3',
    unitNumber: 6,
    title: 'Note: Travelling Wave Reflection',
    body: 'At open-end line: Voltage doubles (V_ref = +V_inc, I = 0). At short-circuit end: V = 0, Current doubles!',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'note4',
    unitNumber: 6,
    title: 'Note: RRRV & Restriking Voltage',
    body: 'f_n = 1/(2π√LC). Peak restriking voltage = 2·V_m. Adding shunt resistor R_c = 0.5√(L/C) critically damps oscillations.',
    route: '/unit/6?tab=powerlab'
  },
  {
    id: 'note5',
    unitNumber: 4,
    title: 'Note: Induction Motor Rotor Speed & Losses',
    body: 'Rotor Cu loss = s × P_g · Mechanical power = (1−s) × P_g · Slip s = (Ns − N) / Ns.',
    route: '/unit/4?tab=cheatsheet'
  },
  {
    id: 'note6',
    unitNumber: 1,
    title: 'Note: Maximum Power Transfer',
    body: 'DC: R_L = R_th (50% eff). AC: Z_L = Z_th* (complex conjugate). If only |R_L| varies: R_L = |Z_th|.',
    route: '/unit/1?tab=cheatsheet'
  },
  {
    id: 'note7',
    unitNumber: 5,
    title: 'Note: Instrument Error Formulas',
    body: 'Shunt R_sh = R_m / (m − 1) · Multiplier R_se = R_m × (m − 1). Two-wattmeter: tan φ = √3(W₁ − W₂)/(W₁ + W₂).',
    route: '/unit/5?tab=cheatsheet'
  },
  {
    id: 'note8',
    unitNumber: 9,
    title: 'Note: Buck vs Boost Converter Output',
    body: 'Buck: Vo = D·Vs (always ≤ Vs). Boost: Vo = Vs / (1 − D) (always ≥ Vs). Buck-Boost: Vo = −Vs·D/(1 − D).',
    route: '/unit/9?tab=cheatsheet'
  },
  {
    id: 'note9',
    unitNumber: 7,
    title: 'Note: 2nd-Order Peak Overshoot',
    body: '%Mp = 100·exp(−πζ / √(1−ζ²)). Settling time (2%): ts ≈ 4/(ζωn). Higher ζ = lower overshoot.',
    route: '/unit/7?tab=cheatsheet'
  },
  {
    id: 'note10',
    unitNumber: 8,
    title: 'Note: Flip-Flop Characteristic Recap',
    body: 'JK toggles at J=K=1 · T toggles at T=1 · D copies input (Qnext = D). Ring counter of n FFs has n states; Johnson has 2n.',
    route: '/unit/8?tab=cheatsheet'
  }
];

/**
 * Full daily local notification schedule around normal 10:00 AM – 5:45 PM office hours:
 *  - 5 × Mini-Quiz notifications (> 4/day!)
 *  - 5 × 5-PYQ Batch notifications (= 25 PYQs/day split 5+5+5+5+5!)
 *  - 3 × Exam Tip notifications
 *  - 2 × Exam Note / Formula notifications
 *  - 2 × Study Progress Check notifications
 */
export const DAILY_NOTIFICATION_SCHEDULE = [
  { id: 'pyq_1', time: '07:15', kind: 'pyq', batchId: 'pyq_1' },
  { id: 'quiz_1', time: '07:35', kind: 'quiz', slotIdx: 0 },
  { id: 'note_1', time: '08:15', kind: 'note', slotIdx: 0 },
  { id: 'tip_1', time: '09:30', kind: 'tip', slotIdx: 0 },
  { id: 'quiz_2', time: '11:00', kind: 'quiz', slotIdx: 1 },
  { id: 'pyq_2', time: '13:15', kind: 'pyq', batchId: 'pyq_2' },
  { id: 'quiz_3', time: '13:25', kind: 'quiz', slotIdx: 2 },
  { id: 'prog_1', time: '14:30', kind: 'progress', slotIdx: 0 },
  { id: 'tip_2', time: '15:15', kind: 'tip', slotIdx: 1 },
  { id: 'quiz_4', time: '16:15', kind: 'quiz', slotIdx: 3 },
  { id: 'note_2', time: '17:50', kind: 'note', slotIdx: 1 },
  { id: 'pyq_3', time: '18:15', kind: 'pyq', batchId: 'pyq_3' },
  { id: 'pyq_4', time: '19:30', kind: 'pyq', batchId: 'pyq_4' },
  { id: 'quiz_5', time: '19:50', kind: 'quiz', slotIdx: 4 },
  { id: 'tip_3', time: '20:30', kind: 'tip', slotIdx: 2 },
  { id: 'pyq_5', time: '21:00', kind: 'pyq', batchId: 'pyq_5' },
  { id: 'prog_2', time: '21:15', kind: 'progress', slotIdx: 1 }
];
