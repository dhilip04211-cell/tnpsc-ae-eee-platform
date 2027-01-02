import { getDb, initSchema } from '../server/db.js';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// Helper: build crisp solved example object
const ex = (problem, solution, answer) => ({ problem, solution, answer });

// 2 textbook-verified AE Code 400 solved numerical examples for every single topic (IDs 1..88)
const SOLVED_BY_TOPIC_ID = {
  // === UNIT 1: ELECTRICAL CIRCUITS (1–10) ===
  1: [
    ex('Three resistors of $6\\,\\Omega$, $12\\,\\Omega$, and $4\\,\\Omega$ are connected in parallel across a $24\\,\\text{V}$ DC supply. Find the total current and power dissipated.', 'Equivalent resistance: $\\frac{1}{R_{eq}} = \\frac{1}{6} + \\frac{1}{12} + \\frac{1}{4} = \\frac{2+1+3}{12} = \\frac{1}{2} \\Rightarrow R_{eq} = 2\\,\\Omega$.\nTotal current: $I = \\frac{V}{R_{eq}} = \\frac{24}{2} = 12\\,\\text{A}$.\nPower dissipated: $P = V I = 24 \\times 12 = 288\\,\\text{W}$.', '$I = 12\\,\\text{A},\\; P = 288\\,\\text{W}$'),
    ex('At a node, currents $I_1 = 5\\,\\text{A}$ and $I_2 = 3\\,\\text{A}$ enter, while $I_3 = 2\\,\\text{A}$ and $I_4$ leave. Find $I_4$ and the energy absorbed by a $10\\,\\Omega$ resistor carrying $I_4$ for $5\\,\\text{s}$.', 'By KCL: $I_1 + I_2 = I_3 + I_4 \\Rightarrow 5 + 3 = 2 + I_4 \\Rightarrow I_4 = 6\\,\\text{A}$.\nEnergy: $W = I_4^2 R t = 6^2 \\times 10 \\times 5 = 1800\\,\\text{J}$.', '$I_4 = 6\\,\\text{A},\\; W = 1800\\,\\text{J}$')
  ],
  2: [
    ex('A circuit has node voltage $V_1$ connected to a $20\\,\\text{V}$ source via $4\\,\\Omega$, to ground via $6\\,\\Omega$, and to a $2\\,\\text{A}$ current source entering the node. Find $V_1$ using nodal analysis.', 'KCL at node 1: $\\frac{V_1 - 20}{4} + \\frac{V_1}{6} = 2$.\nMultiply by $12$: $3(V_1 - 20) + 2V_1 = 24 \\Rightarrow 5V_1 = 84 \\Rightarrow V_1 = 16.8\\,\\text{V}$.', '$V_1 = 16.8\\,\\text{V}$'),
    ex('In a two-mesh circuit, mesh 1 has $24\\,\\text{V}$ with $R_1 = 4\\,\\Omega$, shared resistor $R_s = 6\\,\\Omega$, and mesh 2 has $R_2 = 2\\,\\Omega$ (no source). Find mesh currents $I_1$ and $I_2$.', 'Mesh 1: $10I_1 - 6I_2 = 24$. Mesh 2: $-6I_1 + 8I_2 = 0 \\Rightarrow I_2 = 0.75 I_1$.\nSubstitute: $10I_1 - 4.5I_1 = 24 \\Rightarrow I_1 = \\frac{24}{5.5} = 4.36\\,\\text{A}$, $I_2 = 3.27\\,\\text{A}$.', '$I_1 = 4.36\\,\\text{A},\\; I_2 = 3.27\\,\\text{A}$')
  ],
  3: [
    ex('A linear DC network has open-circuit voltage $V_{th} = 18\\,\\text{V}$ and short-circuit current $I_N = 3\\,\\text{A}$. Find the current through a $3\\,\\Omega$ load.', 'Thevenin resistance: $R_{th} = \\frac{V_{th}}{I_N} = \\frac{18}{3} = 6\\,\\Omega$.\nLoad current: $I_L = \\frac{V_{th}}{R_{th} + R_L} = \\frac{18}{6 + 3} = 2\\,\\text{A}$.', '$R_{th} = 6\\,\\Omega,\\; I_L = 2\\,\\text{A}$'),
    ex('An AC network gives $V_{th} = 100\\angle 0^\\circ\\,\\text{V}$ and $Z_{th} = (6 + j8)\\,\\Omega$. Find the load impedance $Z_L$ for maximum power transfer and $P_{max}$.', 'For maximum power transfer: $Z_L = Z_{th}^* = (6 - j8)\\,\\Omega$.\n$P_{max} = \\frac{|V_{th}|^2}{4 R_{th}} = \\frac{100^2}{4 \\times 6} = 416.67\\,\\text{W}$.', '$Z_L = (6 - j8)\\,\\Omega,\\; P_{max} = 416.67\\,\\text{W}$')
  ],
  4: [
    ex('In a DC network, source 1 alone produces $4\\,\\text{A}$ and source 2 alone produces $-1.5\\,\\text{A}$ in a $5\\,\\Omega$ resistor. Find the total current and power in the resistor.', 'By superposition: $I = I_1 + I_2 = 4 - 1.5 = 2.5\\,\\text{A}$.\nPower (cannot superpose powers directly!): $P = I^2 R = (2.5)^2 \\times 5 = 31.25\\,\\text{W}$.', '$I = 2.5\\,\\text{A},\\; P = 31.25\\,\\text{W}$'),
    ex('A $12\\,\\text{V}$ DC battery with internal resistance $r = 1.5\\,\\Omega$ feeds a variable resistor $R_L$. Determine $R_L$ for maximum power transfer and its value.', 'Condition: $R_L = r = 1.5\\,\\Omega$.\n$P_{max} = \\frac{V^2}{4r} = \\frac{12^2}{4 \\times 1.5} = \\frac{144}{6} = 24\\,\\text{W}$.', '$R_L = 1.5\\,\\Omega,\\; P_{max} = 24\\,\\text{W}$')
  ],
  5: [
    ex('A series RL circuit has $R = 30\\,\\Omega$, $X_L = 40\\,\\Omega$ across $200\\,\\text{V}$, $50\\,\\text{Hz}$. Find impedance, current, and power factor.', '$Z = \\sqrt{R^2 + X_L^2} = \\sqrt{30^2 + 40^2} = 50\\,\\Omega$.\n$I = \\frac{V}{Z} = \\frac{200}{50} = 4\\,\\text{A}$.\n$\\cos\\phi = \\frac{R}{Z} = \\frac{30}{50} = 0.6\\text{ lagging}$.', '$Z = 50\\,\\Omega,\\; I = 4\\,\\text{A},\\; \\text{PF} = 0.6\\text{ lag}$'),
    ex('A series RLC circuit has $R = 10\\,\\Omega$, $X_L = 50\\,\\Omega$, and $X_C = 30\\,\\Omega$ across $100\\angle 0^\\circ\\,\\text{V}$. Find the current phasor.', '$Z = 10 + j(50 - 30) = 10 + j20\\,\\Omega = 22.36\\angle 63.43^\\circ\\,\\Omega$.\n$I = \\frac{100\\angle 0^\\circ}{22.36\\angle 63.43^\\circ} = 4.47\\angle -63.43^\\circ\\,\\text{A}$.', '$I = 4.47\\angle -63.43^\\circ\\,\\text{A}$')
  ],
  6: [
    ex('A series RLC circuit has $R = 10\\,\\Omega$, $L = 0.1\\,\\text{H}$, and $C = 10\\,\\mu\\text{F}$. Find resonant frequency $f_0$, quality factor $Q$, and bandwidth $BW$.', '$\\omega_0 = \\frac{1}{\\sqrt{LC}} = \\frac{1}{\\sqrt{0.1 \\times 10^{-5}}} = 1000\\,\\text{rad/s} \\Rightarrow f_0 = \\frac{1000}{2\\pi} = 159.15\\,\\text{Hz}$.\n$Q = \\frac{\\omega_0 L}{R} = \\frac{100}{10} = 10$.\n$BW = \\frac{f_0}{Q} = 15.92\\,\\text{Hz}$.', '$f_0 = 159.15\\,\\text{Hz},\\; Q = 10,\\; BW = 15.92\\,\\text{Hz}$'),
    ex('If a series RLC circuit has $Q = 25$ and supply voltage $V = 20\\,\\text{V}$ at resonance, find the voltage across the capacitor $V_C$.', 'At series resonance: $V_C = Q \\cdot V = 25 \\times 20 = 500\\,\\text{V}$.', '$V_C = 500\\,\\text{V}$')
  ],
  7: [
    ex('A series RC circuit ($R = 2\\,\\text{k}\\Omega$, $C = 50\\,\\mu\\text{F}$) is connected to a $100\\,\\text{V}$ DC step at $t=0$ with zero initial charge. Find the time constant and capacitor voltage at $t = 0.1\\,\\text{s}$.', '$\\tau = RC = 2000 \\times 50 \\times 10^{-6} = 0.1\\,\\text{s}$.\n$v_C(t) = V(1 - e^{-t/\\tau}) = 100(1 - e^{-1}) = 100(0.632) = 63.2\\,\\text{V}$.', '$\\tau = 0.1\\,\\text{s},\\; v_C(0.1) = 63.2\\,\\text{V}$'),
    ex('A series RL circuit has $R = 5\\,\\Omega$, $L = 2\\,\\text{H}$, and $V = 20\\,\\text{V}$ DC applied at $t = 0$. Find the initial rate of rise of current and steady-state current.', 'At $t = 0^+$: $\\left.\\frac{di}{dt}\\right|_{0^+} = \\frac{V}{L} = \\frac{20}{2} = 10\\,\\text{A/s}$.\nSteady-state: $I_{ss} = \\frac{V}{R} = \\frac{20}{5} = 4\\,\\text{A}$.', '$10\\,\\text{A/s},\\; I_{ss} = 4\\,\\text{A}$')
  ],
  8: [
    ex('A T-network has series arms $Z_1 = 4\\,\\Omega$, $Z_2 = 6\\,\\Omega$, and shunt arm $Z_3 = 10\\,\\Omega$. Find its Z-parameters.', '$Z_{11} = Z_1 + Z_3 = 14\\,\\Omega$, $Z_{22} = Z_2 + Z_3 = 16\\,\\Omega$, $Z_{12} = Z_{21} = Z_3 = 10\\,\\Omega$.', '$[Z] = \\begin{bmatrix}14 & 10\\\\10 & 16\\end{bmatrix}\\,\\Omega$'),
    ex('A two-port network has $A = 2$, $B = 5\\,\\Omega$, and $C = 0.5\\,\\text{S}$. If it is reciprocal, find parameter $D$.', 'For a reciprocal two-port network: $AD - BC = 1$.\n$2D - (5)(0.5) = 1 \\Rightarrow 2D = 3.5 \\Rightarrow D = 1.75$.', '$D = 1.75$')
  ],
  9: [
    ex('Three equal $12\\,\\Omega$ resistors are connected in delta. Convert to an equivalent star network and find line current on a $400\\,\\text{V}$ 3-phase supply.', '$R_Y = \\frac{R_\\Delta}{3} = \\frac{12}{3} = 4\\,\\Omega$.\nPhase voltage: $V_{ph} = \\frac{400}{\\sqrt{3}} = 230.94\\,\\text{V}$.\nLine current: $I_L = \\frac{V_{ph}}{R_Y} = \\frac{230.94}{4} = 57.74\\,\\text{A}$.', '$R_Y = 4\\,\\Omega,\\; I_L = 57.74\\,\\text{A}$'),
    ex('A balanced 3-phase load takes $10\\,\\text{kW}$ at $415\\,\\text{V}$ line voltage and $0.8$ lagging power factor. Find the line current.', '$P = \\sqrt{3} V_L I_L \\cos\\phi \\Rightarrow I_L = \\frac{10000}{\\sqrt{3} \\times 415 \\times 0.8} = 17.39\\,\\text{A}$.', '$I_L = 17.39\\,\\text{A}$')
  ],
  10: [
    ex('A single-phase load draws $40\\,\\text{kW}$ at $0.8$ lagging power factor. Find its apparent power $S$, reactive power $Q$, and power factor angle.', '$S = \\frac{P}{\\cos\\phi} = \\frac{40}{0.8} = 50\\,\\text{kVA}$.\n$Q = \\sqrt{S^2 - P^2} = \\sqrt{50^2 - 40^2} = 30\\,\\text{kVAR}$.\n$\\phi = \\cos^{-1}(0.8) = 36.87^\\circ$.', '$S = 50\\,\\text{kVA},\\; Q = 30\\,\\text{kVAR},\\; \\phi = 36.87^\\circ$'),
    ex('Using two-wattmeter method on a balanced 3-phase load, $W_1 = 8\\,\\text{kW}$ and $W_2 = 4\\,\\text{kW}$. Find total power and power factor.', '$P = W_1 + W_2 = 12\\,\\text{kW}$.\n$\\tan\\phi = \\sqrt{3}\\frac{W_1 - W_2}{W_1 + W_2} = \\sqrt{3}\\frac{4}{12} = 0.5774 \\Rightarrow \\phi = 30^\\circ$.\n$\\cos\\phi = \\cos 30^\\circ = 0.866$.', '$P = 12\\,\\text{kW},\\; \\text{PF} = 0.866$')
  ],

  // === UNIT 2: ELECTRIC & MAGNETIC FIELDS (11–20) ===
  11: [
    ex('Two point charges $Q_1 = 2\\,\\mu\\text{C}$ and $Q_2 = 8\\,\\mu\\text{C}$ are separated by $0.2\\,\\text{m}$ in free space. Find the electrostatic force between them.', '$F = \\frac{Q_1 Q_2}{4\\pi\\varepsilon_0 r^2} = \\frac{9 \\times 10^9 \\times 2\\times 10^{-6} \\times 8\\times 10^{-6}}{(0.2)^2} = \\frac{0.144}{0.04} = 3.6\\,\\text{N}$.', '$F = 3.6\\,\\text{N}$'),
    ex('Find the electric flux density $D$ at $r = 0.5\\,\\text{m}$ from a point charge $Q = 4\\pi\\,\\mu\\text{C}$ in free space.', '$D = \\frac{Q}{4\\pi r^2} = \\frac{4\\pi \\times 10^{-6}}{4\\pi (0.5)^2} = 4\\,\\mu\\text{C/m}^2$.', '$D = 4\\,\\mu\\text{C/m}^2$')
  ],
  12: [
    ex('Find the divergence of vector field $\\vec{D} = 2x\\hat{a}_x + 3y^2\\hat{a}_y + 4z\\hat{a}_z$ at $(1, 2, 3)$.', '$\\nabla\\cdot\\vec{D} = \\frac{\\partial(2x)}{\\partial x} + \\frac{\\partial(3y^2)}{\\partial y} + \\frac{\\partial(4z)}{\\partial z} = 2 + 6y + 4$.\nAt $y = 2$: $\\rho_v = 2 + 12 + 4 = 18\\,\\text{C/m}^3$.', '$18\\,\\text{C/m}^3$'),
    ex('A closed Gaussian sphere encloses charges $+5\\,\\text{nC}$, $-2\\,\\text{nC}$, and $+7\\,\\text{nC}$. Find the total electric flux leaving the surface.', 'By Gauss\'s law: $\\Psi = Q_{enc} = 5 - 2 + 7 = 10\\,\\text{nC}$.', '$\\Psi = 10\\,\\text{nC}$')
  ],
  13: [
    ex('An infinite line charge has density $\\rho_L = 10\\,\\text{nC/m}$ in free space. Find the electric field intensity at radial distance $\\rho = 2\\,\\text{m}$.', '$E = \\frac{\\rho_L}{2\\pi\\varepsilon_0\\rho} = \\frac{18\\times 10^9 \\times 10\\times 10^{-9}}{2} = 90\\,\\text{V/m}$.', '$E = 90\\,\\text{V/m}$'),
    ex('Find the electric potential at $r = 3\\,\\text{m}$ from a point charge $Q = 6\\,\\text{nC}$ in free space.', '$V = \\frac{Q}{4\\pi\\varepsilon_0 r} = \\frac{9\\times 10^9 \\times 6\\times 10^{-9}}{3} = 18\\,\\text{V}$.', '$V = 18\\,\\text{V}$')
  ],
  14: [
    ex('A parallel-plate capacitor has plate area $0.04\\,\\text{m}^2$, plate spacing $1\\,\\text{mm}$, and dielectric $\\varepsilon_r = 5$. Find its capacitance.', '$C = \\frac{\\varepsilon_0\\varepsilon_r A}{d} = \\frac{8.854\\times 10^{-12} \\times 5 \\times 0.04}{10^{-3}} = 1.77\\,\\text{nF}$.', '$C = 1.77\\,\\text{nF}$'),
    ex('Find the energy stored in a $100\\,\\mu\\text{F}$ capacitor charged to $200\\,\\text{V}$.', '$W = \\frac{1}{2}CV^2 = \\frac{1}{2} \\times 100\\times 10^{-6} \\times 200^2 = 2\\,\\text{J}$.', '$W = 2\\,\\text{J}$')
  ],
  15: [
    ex('An iron ring of mean length $0.5\\,\\text{m}$, cross-section $4\\,\\text{cm}^2$, and $\\mu_r = 1000$ has a coil of $500$ turns carrying $2\\,\\text{A}$. Find the MMF and reluctance.', '$\\text{MMF} = NI = 500 \\times 2 = 1000\\,\\text{AT}$.\n$\\mathcal{R} = \\frac{l}{\\mu_0\\mu_r A} = \\frac{0.5}{4\\pi\\times 10^{-7} \\times 1000 \\times 4\\times 10^{-4}} \\approx 9.95\\times 10^5\\,\\text{AT/Wb}$.', '$\\text{MMF} = 1000\\,\\text{AT},\\; \\mathcal{R} = 9.95\\times 10^5\\,\\text{AT/Wb}$'),
    ex('In the magnetic circuit above, estimate the magnetic flux $\\Phi$ produced in the ring.', '$\\Phi = \\frac{\\text{MMF}}{\\mathcal{R}} = \\frac{1000}{9.95\\times 10^5} = 1.005\\,\\text{mWb}$.', '$\\Phi = 1.005\\,\\text{mWb}$')
  ],
  16: [
    ex('A $200$-turn coil experiences a flux change from $0.02\\,\\text{Wb}$ to $0.06\\,\\text{Wb}$ in $0.04\\,\\text{s}$. Find the magnitude of induced EMF.', '$e = N\\frac{\\Delta\\Phi}{\\Delta t} = 200 \\times \\frac{0.06 - 0.02}{0.04} = 200\\,\\text{V}$.', '$e = 200\\,\\text{V}$'),
    ex('A conductor of length $0.5\\,\\text{m}$ moves at $20\\,\\text{m/s}$ perpendicular to a uniform magnetic field $B = 0.8\\,\\text{T}$. Find the motional EMF.', '$e = B l v = 0.8 \\times 0.5 \\times 20 = 8\\,\\text{V}$.', '$e = 8\\,\\text{V}$')
  ],
  17: [
    ex('A long straight conductor carries $I = 10\\,\\text{A}$ in air. Find magnetic field intensity $H$ and flux density $B$ at $\\rho = 0.1\\,\\text{m}$.', '$H = \\frac{I}{2\\pi\\rho} = \\frac{10}{2\\pi(0.1)} = 15.92\\,\\text{A/m}$.\n$B = \\mu_0 H = 4\\pi\\times 10^{-7} \\times 15.92 = 20\\,\\mu\\text{T}$.', '$H = 15.92\\,\\text{A/m},\\; B = 20\\,\\mu\\text{T}$'),
    ex('Find the magnetic field intensity $H$ at the center of a circular loop of radius $0.2\\,\\text{m}$ carrying $4\\,\\text{A}$.', '$H = \\frac{I}{2R} = \\frac{4}{2 \\times 0.2} = 10\\,\\text{A/m}$.', '$H = 10\\,\\text{A/m}$')
  ],
  18: [
    ex('A $0.4\\,\\text{m}$ conductor carrying $5\\,\\text{A}$ lies perpendicular to a $1.2\\,\\text{T}$ magnetic field. Find the force acting on it.', '$F = B I l \\sin 90^\\circ = 1.2 \\times 5 \\times 0.4 = 2.4\\,\\text{N}$.', '$F = 2.4\\,\\text{N}$'),
    ex('A charge $q = 2\\,\\mu\\text{C}$ moves at $10^4\\,\\text{m/s}$ perpendicular to $B = 0.5\\,\\text{T}$ (with $E = 0$). Find the Lorentz force.', '$F = q v B = 2\\times 10^{-6} \\times 10^4 \\times 0.5 = 0.01\\,\\text{N}$.', '$F = 0.01\\,\\text{N}$')
  ],
  19: [
    ex('Two coils have self-inductances $L_1 = 4\\,\\text{H}$, $L_2 = 9\\,\\text{H}$, and coupling coefficient $k = 0.5$. Find mutual inductance $M$.', '$M = k\\sqrt{L_1 L_2} = 0.5 \\sqrt{4 \\times 9} = 0.5 \\times 6 = 3\\,\\text{H}$.', '$M = 3\\,\\text{H}$'),
    ex('An inductor of $100\\,\\text{mH}$ carries $4\\,\\text{A}$. Find the magnetic energy stored in it.', '$W = \\frac{1}{2}LI^2 = \\frac{1}{2} \\times 0.1 \\times 4^2 = 0.8\\,\\text{J}$.', '$W = 0.8\\,\\text{J}$')
  ],
  20: [
    ex('Two coupled coils ($L_1 = 6\\,\\text{H}$, $L_2 = 4\\,\\text{H}$, $M = 2\\,\\text{H}$) are connected in series-aiding and series-opposing. Find both equivalent inductances.', 'Series aiding: $L_{eq} = L_1 + L_2 + 2M = 6 + 4 + 4 = 14\\,\\text{H}$.\nSeries opposing: $L_{eq} = L_1 + L_2 - 2M = 6 + 4 - 4 = 6\\,\\text{H}$.', '$14\\,\\text{H}$ (aiding), $6\\,\\text{H}$ (opposing)') ,
    ex('Two identical coils connected in series give $16\\,\\text{H}$ aiding and $8\\,\\text{H}$ opposing. Find mutual inductance $M$.', '$M = \\frac{L_{aid} - L_{opp}}{4} = \\frac{16 - 8}{4} = 2\\,\\text{H}$.', '$M = 2\\,\\text{H}$')
  ],

  // === UNIT 3: MEASUREMENTS & INSTRUMENTATION (21–29) ===
  21: [
    ex('A voltmeter reads $196\\,\\text{V}$ when the true voltage is $200\\,\\text{V}$. Find the absolute error and percentage relative error.', 'Absolute error: $e = A_m - A_t = 196 - 200 = -4\\,\\text{V}$.\nPercentage error: $\\%\\varepsilon = \\frac{-4}{200} \\times 100 = -2\\%$.', '$-4\\,\\text{V},\\; -2\\%$'),
    ex('A $0\\text{–}300\\,\\text{V}$ voltmeter has a guaranteed accuracy of $\\pm 2\\%$ of full-scale deflection. Find the limiting error when reading $100\\,\\text{V}$.', 'Error magnitude: $0.02 \\times 300 = \\pm 6\\,\\text{V}$.\nLimiting error at $100\\,\\text{V}$: $\\pm\\frac{6}{100} \\times 100 = \\pm 6\\%$.', '$\\pm 6\\%$')
  ],
  22: [
    ex('A PMMC ammeter has coil resistance $R_m = 5\\,\\Omega$ and full-scale current $I_m = 10\\,\\text{mA}$. Find the shunt resistance to extend its range to $1\\,\\text{A}$.', 'Multiplying factor: $m = \\frac{I}{I_m} = \\frac{1}{0.01} = 100$.\n$R_{sh} = \\frac{R_m}{m - 1} = \\frac{5}{99} = 0.0505\\,\\Omega$.', '$R_{sh} = 0.0505\\,\\Omega$'),
    ex('Find the series multiplier resistance needed to convert the same $5\\,\\Omega$, $10\\,\\text{mA}$ meter into a $0\\text{–}100\\,\\text{V}$ voltmeter.', '$R_{se} = \\frac{V}{I_m} - R_m = \\frac{100}{0.01} - 5 = 9995\\,\\Omega$.', '$R_{se} = 9995\\,\\Omega$')
  ],
  23: [
    ex('In a balanced Wheatstone bridge, $R_1 = 100\\,\\Omega$, $R_2 = 1000\\,\\Omega$, and $R_3 = 450\\,\\Omega$. Find the unknown resistance $R_x$.', 'Balance condition: $R_x = \\frac{R_2}{R_1} R_3 = \\frac{1000}{100} \\times 450 = 4500\\,\\Omega = 4.5\\,\\text{k}\\Omega$.', '$R_x = 4.5\\,\\text{k}\\Omega$'),
    ex('A Maxwell bridge measures inductance with $R_2 = 1\\,\\text{k}\\Omega$, $R_3 = 2\\,\\text{k}\\Omega$, and $C_4 = 0.5\\,\\mu\\text{F}$. Find $L_1$.', '$L_1 = R_2 R_3 C_4 = 1000 \\times 2000 \\times 0.5\\times 10^{-6} = 1\\,\\text{H}$.', '$L_1 = 1\\,\\text{H}$')
  ],
  24: [
    ex('A $1000/5\\,\\text{A}$ CT has a single primary turn. Find the number of secondary turns and secondary burden power at rated current for $Z_b = 0.6\\,\\Omega$.', 'Turns: $N_s = \\frac{1000}{5} \\times 1 = 200\\text{ turns}$.\nBurden VA: $S = I_s^2 Z_b = 5^2 \\times 0.6 = 15\\,\\text{VA}$.', '$N_s = 200,\\; S = 15\\,\\text{VA}$'),
    ex('A PT has ratio $11\\,\\text{kV}/110\\,\\text{V}$ and feeds a voltmeter reading $105\\,\\text{V}$. Find the actual line voltage.', 'Ratio $K = \\frac{11000}{110} = 100$.\nActual voltage: $V = 100 \\times 105 = 10.5\\,\\text{kV}$.', '$10.5\\,\\text{kV}$')
  ],
  25: [
    ex('A True RMS meter measures a square wave oscillating between $+10\\,\\text{V}$ and $-10\\,\\text{V}$. Find its reading and crest factor.', 'For a symmetric square wave: $V_{rms} = V_{peak} = 10\\,\\text{V}$.\nCrest factor: $CF = \\frac{V_{peak}}{V_{rms}} = \\frac{10}{10} = 1$.', '$V_{rms} = 10\\,\\text{V},\\; CF = 1$'),
    ex('A $3\\frac{1}{2}$-digit DMM has a full-scale count of $1999$. Find its resolution on the $2\\,\\text{V}$ range.', 'Resolution $= \\frac{2\\,\\text{V}}{2000} = 1\\,\\text{mV}$.', '$1\\,\\text{mV}$')
  ],
  26: [
    ex('A CRO shows a Lissajous pattern with $3$ horizontal tangencies and $2$ vertical tangencies. If $f_x = 150\\,\\text{Hz}$, find $f_y$.', '$\\frac{f_y}{f_x} = \\frac{\\text{horizontal tangencies}}{\\text{vertical tangencies}} = \\frac{3}{2} \\Rightarrow f_y = 1.5 \\times 150 = 225\\,\\text{Hz}$.', '$f_y = 225\\,\\text{Hz}$'),
    ex('On a CRO with time-base set to $2\\,\\text{ms/div}$, one full cycle spans $5$ divisions. Find the signal frequency.', '$T = 5 \\times 2\\,\\text{ms} = 10\\,\\text{ms} = 0.01\\,\\text{s} \\Rightarrow f = \\frac{1}{T} = 100\\,\\text{Hz}$.', '$f = 100\\,\\text{Hz}$')
  ],
  27: [
    ex('A strain gauge has gauge factor $G = 2$ and unstrained resistance $R = 120\\,\\Omega$. If strain is $1000\\,\\mu\\text{strain}$, find $\\Delta R$.', '$\\frac{\\Delta R}{R} = G\\varepsilon \\Rightarrow \\Delta R = 2 \\times 1000\\times 10^{-6} \\times 120 = 0.24\\,\\Omega$.', '$\\Delta R = 0.24\\,\\Omega$'),
    ex('An LVDT produces $4\\,\\text{V}$ RMS for a core displacement of $2\\,\\text{mm}$. Find its sensitivity in $\\text{V/mm}$.', '$S = \\frac{\\Delta V}{\\Delta x} = \\frac{4}{2} = 2\\,\\text{V/mm}$.', '$2\\,\\text{V/mm}$')
  ],
  28: [
    ex('An $8$-bit DAC has reference voltage $V_{ref} = 5\\,\\text{V}$. Find its step size (resolution) and maximum analog output.', 'Number of steps $= 2^8 - 1 = 255$ (step size $= \\frac{V_{ref}}{2^8} = \\frac{5}{256} = 19.53\\,\\text{mV}$).\nMax output $= \\frac{255}{256} \\times 5 = 4.98\\,\\text{V}$.', '$19.53\\,\\text{mV},\\; 4.98\\,\\text{V}$'),
    ex('A $10$-bit successive-approximation ADC runs on a $1\\,\\text{MHz}$ clock. Find its conversion time.', '$t_c = n \\cdot T_{clk} = 10 \\times 1\\,\\mu\\text{s} = 10\\,\\mu\\text{s}$.', '$10\\,\\mu\\text{s}$')
  ],
  29: [
    ex('A PLC scan cycle takes $1.5\\,\\text{ms}$ input scan, $4.5\\,\\text{ms}$ program execution, and $1.0\\,\\text{ms}$ output scan. Find the total scan time and scan frequency.', '$T_{scan} = 1.5 + 4.5 + 1.0 = 7.0\\,\\text{ms}$.\n$f_{scan} = \\frac{1}{0.007} = 142.86\\,\\text{scans/s}$.', '$7.0\\,\\text{ms},\\; 142.9\\,\\text{Hz}$'),
    ex('A smart meter records $240\\,\\text{kWh}$ over a $30$-day billing month. Find the average power consumption.', '$P_{avg} = \\frac{240\\,\\text{kWh}}{30 \\times 24\\,\\text{h}} = \\frac{240}{720} = 0.333\\,\\text{kW} = 333.3\\,\\text{W}$.', '$333.3\\,\\text{W}$')
  ],

  // === UNIT 4: CONTROL SYSTEMS (30–37) ===
  30: [
    ex('A mass-spring-damper has $M = 2\\,\\text{kg}$, $B = 6\\,\\text{N}\\cdot\\text{s/m}$, and $K = 8\\,\\text{N/m}$. Find the transfer function $X(s)/F(s)$.', '$Ms^2 X(s) + Bs X(s) + K X(s) = F(s) \\Rightarrow \\frac{X(s)}{F(s)} = \\frac{1}{2s^2 + 6s + 8}$.', '$\\frac{1}{2s^2 + 6s + 8}$'),
    ex('For a unity feedback system with open-loop $G(s) = \\frac{10}{s + 2}$, find the closed-loop transfer function and DC gain.', '$T(s) = \\frac{G(s)}{1 + G(s)} = \\frac{10}{s + 12}$.\nDC gain $= T(0) = \\frac{10}{12} = 0.833$.', '$\\frac{10}{s+12},\\; \\text{DC gain} = 0.833$')
  ],
  31: [
    ex('An SFG has two forward paths $P_1 = G_1 G_2$, $P_2 = G_3$ and one non-touching loop $L_1 = -G_2 H_1$ touching $P_1$ only. Find $T$ by Mason\'s gain formula.', '$\\Delta = 1 - L_1 = 1 + G_2 H_1$. $\\Delta_1 = 1$, $\\Delta_2 = 1 + G_2 H_1$.\n$T = \\frac{P_1\\Delta_1 + P_2\\Delta_2}{\\Delta} = \\frac{G_1 G_2 + G_3(1 + G_2 H_1)}{1 + G_2 H_1}$.', '$\\frac{G_1 G_2 + G_3(1 + G_2 H_1)}{1 + G_2 H_1}$'),
    ex('Two blocks $G_1 = 5$ and $G_2 = 4$ are in cascade with negative unity feedback. Find the overall gain.', 'Forward gain $= G_1 G_2 = 20$. Overall gain $= \\frac{20}{1 + 20} = \\frac{20}{21} \\approx 0.952$.', '$0.952$')
  ],
  32: [
    ex('A unity feedback system has $G(s) = \\frac{16}{s(s + 4)}$. Find $\\omega_n$, $\\zeta$, and $2\\%$ settling time.', 'Characteristic eq: $s^2 + 4s + 16 = 0 \\Rightarrow \\omega_n = 4\\,\\text{rad/s}$, $2\\zeta\\omega_n = 4 \\Rightarrow \\zeta = 0.5$.\n$t_s = \\frac{4}{\\zeta\\omega_n} = \\frac{4}{2} = 2\\,\\text{s}$.', '$\\omega_n = 4\\,\\text{rad/s},\\; \\zeta = 0.5,\\; t_s = 2\\,\\text{s}$'),
    ex('For a Type-1 system $G(s) = \\frac{20}{s(s+5)}$, find the velocity error constant $K_v$ and steady-state error for a unit ramp input.', '$K_v = \\lim_{s\\to 0} sG(s) = \\frac{20}{5} = 4$.\n$e_{ss} = \\frac{1}{K_v} = \\frac{1}{4} = 0.25$.', '$K_v = 4,\\; e_{ss} = 0.25$')
  ],
  33: [
    ex('Determine stability of $s^3 + 3s^2 + 2s + K = 0$ using Routh-Hurwitz criterion and find the range of $K$ for stability.', 'Routh row $s^1$: $\\frac{3\\times 2 - K}{3} > 0 \\Rightarrow K < 6$. Row $s^0$: $K > 0$.\nStable for $0 < K < 6$.', '$0 < K < 6$'),
    ex('At $K = 6$ in the equation above, find the frequency of sustained oscillation.', 'Auxiliary eq from row $s^2$: $3s^2 + 6 = 0 \\Rightarrow s^2 = -2 \\Rightarrow \\omega = \\sqrt{2} = 1.414\\,\\text{rad/s}$.', '$\\omega = 1.414\\,\\text{rad/s}$')
  ],
  34: [
    ex('An open-loop transfer function has poles at $0, -2, -4$ and no zeros. Find the centroid and angles of asymptotes of the root locus.', '$P - Z = 3$. Centroid: $\\sigma_a = \\frac{0 - 2 - 4}{3} = -2$.\nAngles: $\\theta_a = \\frac{(2q+1)180^\\circ}{3} = 60^\\circ, 180^\\circ, 300^\\circ$.', '$\\sigma_a = -2,\\; \\theta_a = 60^\\circ, 180^\\circ, 300^\\circ$'),
    ex('For $G(s) = \\frac{K}{s(s+4)}$, find the breakaway point on the real axis.', '$K = -(s^2 + 4s) \\Rightarrow \\frac{dK}{ds} = -(2s + 4) = 0 \\Rightarrow s = -2$.', '$s = -2$')
  ],
  35: [
    ex('A system has gain margin $\\text{GM} = 2$ (linear) and phase margin $\\text{PM} = 45^\\circ$. Express GM in decibels and state stability.', '$\\text{GM}_{dB} = 20\\log_{10}(2) = 6.02\\,\\text{dB}$. Since both GM and PM are positive, the closed-loop system is stable.', '$\\text{GM} = 6.02\\,\\text{dB}$ (Stable)'),
    ex('Find the corner frequency of the factor $(1 + 0.05s)$ on a Bode plot.', '$\\omega_c = \\frac{1}{T} = \\frac{1}{0.05} = 20\\,\\text{rad/s}$.', '$\\omega_c = 20\\,\\text{rad/s}$')
  ],
  36: [
    ex('A phase-lead compensator has transfer function $G_c(s) = \\frac{1 + 0.1s}{1 + 0.01s}$. Find the frequency $\\omega_m$ of maximum phase lead.', '$\\tau = 0.1$, $\\alpha = 0.1$. $\\omega_m = \\frac{1}{\\tau\\sqrt{\\alpha}} = \\frac{1}{0.1\\sqrt{0.1}} \\approx 31.62\\,\\text{rad/s}$.', '$\\omega_m = 31.62\\,\\text{rad/s}$'),
    ex('For the same compensator ($\\alpha = 0.1$), find the maximum phase lead $\\phi_m$.', '$\\sin\\phi_m = \\frac{1 - \\alpha}{1 + \\alpha} = \\frac{0.9}{1.1} = 0.8182 \\Rightarrow \\phi_m = 54.9^\\circ$.', '$\\phi_m = 54.9^\\circ$')
  ],
  37: [
    ex('For state matrix $A = \\begin{bmatrix}0 & 1\\\\-2 & -3\\end{bmatrix}$, find its eigenvalues.', '$\\det(\\lambda I - A) = \\lambda(\\lambda + 3) + 2 = \\lambda^2 + 3\\lambda + 2 = (\\lambda+1)(\\lambda+2) = 0$.\nEigenvalues: $\\lambda = -1, -2$.', '$\\lambda = -1, -2$'),
    ex('Check controllability of $A = \\begin{bmatrix}0 & 1\\\\-2 & -3\\end{bmatrix}$, $B = \\begin{bmatrix}0\\\\1\\end{bmatrix}$.', '$AB = \\begin{bmatrix}1\\\\-3\\end{bmatrix}$. $Q_c = [B\\;\\;AB] = \\begin{bmatrix}0 & 1\\\\1 & -3\\end{bmatrix}$.\n$\\det(Q_c) = -1 \\neq 0 \\Rightarrow$ Completely controllable.', 'Controllable ($\\det Q_c = -1$)')
  ],

  // === UNIT 5: ELECTRICAL MACHINES (38–48) ===
  38: [
    ex('A $4$-pole, wave-wound DC generator has $600$ conductors, flux/pole $\\Phi = 0.02\\,\\text{Wb}$, and speed $N = 1000\\,\\text{rpm}$. Find the generated EMF.', 'Wave winding: $A = 2$. $E = \\frac{\\Phi Z N P}{60 A} = \\frac{0.02 \\times 600 \\times 1000 \\times 4}{60 \\times 2} = 400\\,\\text{V}$.', '$E = 400\\,\\text{V}$'),
    ex('If the same machine is rewound as lap-wound ($A = P = 4$), find the new EMF.', '$E = \\frac{0.02 \\times 600 \\times 1000 \\times 4}{60 \\times 4} = 200\\,\\text{V}$.', '$E = 200\\,\\text{V}$')
  ],
  39: [
    ex('A $220\\,\\text{V}$ DC shunt motor has $R_a = 0.5\\,\\Omega$ and draws $I_a = 40\\,\\text{A}$. Find the back EMF $E_b$ and gross mechanical power $P_m$.', '$E_b = V - I_a R_a = 220 - (40 \\times 0.5) = 200\\,\\text{V}$.\n$P_m = E_b I_a = 200 \\times 40 = 8000\\,\\text{W} = 8\\,\\text{kW}$.', '$E_b = 200\\,\\text{V},\\; P_m = 8\\,\\text{kW}$'),
    ex('A DC shunt motor draws $20\\,\\text{A}$ at $1000\\,\\text{rpm}$ ($E_b = 210\\,\\text{V}$). Find the gross torque developed.', '$T = \\frac{E_b I_a}{2\\pi N/60} = \\frac{210 \\times 20}{104.72} = 40.11\\,\\text{N}\\cdot\\text{m}$.', '$T = 40.11\\,\\text{N}\\cdot\\text{m}$')
  ],
  40: [
    ex('A DC motor has constant losses $W_c = 500\\,\\text{W}$ and armature resistance $R_a = 0.5\\,\\Omega$. Find armature current $I_a$ for maximum efficiency.', 'Condition: $I_a^2 R_a = W_c \\Rightarrow I_a = \\sqrt{\\frac{500}{0.5}} = \\sqrt{1000} = 31.62\\,\\text{A}$.', '$I_a = 31.62\\,\\text{A}$'),
    ex('A $220\\,\\text{V}$ DC motor has $R_a = 0.4\\,\\Omega$. Find the external starting resistance needed to limit starting current to $50\\,\\text{A}$.', '$R_{total} = \\frac{V}{I_{st}} = \\frac{220}{50} = 4.4\\,\\Omega \\Rightarrow R_{ext} = 4.4 - 0.4 = 4.0\\,\\Omega$.', '$R_{ext} = 4.0\\,\\Omega$')
  ],
  41: [
    ex('A single-phase $50\\,\\text{Hz}$ transformer has $N_1 = 400$ turns and core area $A = 0.02\\,\\text{m}^2$ with $B_m = 1.2\\,\\text{T}$. Find primary induced EMF.', '$E_1 = 4.44 f N_1 B_m A = 4.44 \\times 50 \\times 400 \\times 1.2 \\times 0.02 = 2131.2\\,\\text{V}$.', '$E_1 = 2131.2\\,\\text{V}$'),
    ex('A $1000/200\\,\\text{V}$ transformer has secondary impedance $Z_2 = 0.5\\,\\Omega$. Find its value referred to primary.', '$K = \\frac{N_1}{N_2} = 5$. $Z_2\' = K^2 Z_2 = 25 \\times 0.5 = 12.5\\,\\Omega$.', '$Z_2\' = 12.5\\,\\Omega$')
  ],
  42: [
    ex('A $100\\,\\text{kVA}$ transformer has iron loss $P_i = 1\\,\\text{kW}$ and full-load copper loss $P_{cu} = 2.25\\,\\text{kW}$. Find the kVA load for maximum efficiency.', '$S_{max\\eta} = S_{FL}\\sqrt{\\frac{P_i}{P_{cu}}} = 100\\sqrt{\\frac{1}{2.25}} = \\frac{100}{1.5} = 66.67\\,\\text{kVA}$.', '$66.67\\,\\text{kVA}$'),
    ex('For the transformer above at full load and $0.8$ lagging PF, find efficiency.', '$\\eta = \\frac{100 \\times 0.8}{80 + 1 + 2.25} \\times 100 = \\frac{80}{83.25} \\times 100 = 96.1\\%$.', '$\\eta = 96.1\\%$')
  ],
  43: [
    ex('A $10\\,\\text{kVA}$ two-winding transformer ($200/100\\,\\text{V}$) is reconnected as a $300/200\\,\\text{V}$ autotransformer. Find its new kVA rating and saving in copper.', '$K = \\frac{200}{300} = 0.667$. $\\text{kVA}_{auto} = \\frac{\\text{kVA}_{2w}}{1 - K} = \\frac{10}{1/3} = 30\\,\\text{kVA}$.\nCopper saved $= K \\times 100\\% = 66.7\\%$.', '$30\\,\\text{kVA},\\; 66.7\\%$ saved'),
    ex('A star-delta 3-phase transformer has line voltage ratio $11\\,\\text{kV}/400\\,\\text{V}$. Find the per-phase turns ratio.', '$V_{1ph} = \\frac{11000}{\\sqrt{3}} = 6351\\,\\text{V}$, $V_{2ph} = 400\\,\\text{V}$. Turns ratio $= \\frac{6351}{400} = 15.88 : 1$.', '$15.88 : 1$')
  ],
  44: [
    ex('A $4$-pole, $50\\,\\text{Hz}$, 3-phase induction motor runs at $1440\\,\\text{rpm}$. Find synchronous speed, slip, and rotor current frequency.', '$N_s = \\frac{120 f}{P} = \\frac{120 \\times 50}{4} = 1500\\,\\text{rpm}$.\n$s = \\frac{1500 - 1440}{1500} = 0.04 = 4\\%$.\n$f_r = s f = 0.04 \\times 50 = 2\\,\\text{Hz}$.', '$N_s = 1500\\,\\text{rpm},\\; s = 4\\%,\\; f_r = 2\\,\\text{Hz}$'),
    ex('If air-gap power of an IM is $20\\,\\text{kW}$ at slip $s = 0.05$, find rotor copper loss and gross mechanical power.', '$P_{cu,r} = s P_g = 0.05 \\times 20 = 1\\,\\text{kW}$.\n$P_m = (1 - s)P_g = 19\\,\\text{kW}$.', '$P_{cu,r} = 1\\,\\text{kW},\\; P_m = 19\\,\\text{kW}$')
  ],
  45: [
    ex('An IM has $I_{st}/I_{FL} = 5$ and full-load slip $s_{FL} = 0.04$. Find $T_{st}/T_{FL}$ with DOL and star-delta starters.', 'DOL: $\\frac{T_{st}}{T_{FL}} = (5)^2 \\times 0.04 = 1.0$.\nStar-delta: $\\frac{1}{3} \\times 1.0 = 0.333$.', 'DOL: $1.0$, Star-Delta: $0.333$'),
    ex('An autotransformer starter uses $60\\%$ tapping ($x = 0.6$). Find the reduction factor of starting torque and line starting current.', 'Both line starting current and starting torque scale by $x^2 = (0.6)^2 = 0.36$ ($36\\%$ of DOL value).', '$36\\%$ of DOL value')
  ],
  46: [
    ex('A linear induction motor has pole pitch $\\tau_p = 0.25\\,\\text{m}$ supplied at $50\\,\\text{Hz}$. Find its synchronous linear velocity.', '$v_s = 2 \\tau_p f = 2 \\times 0.25 \\times 50 = 25\\,\\text{m/s}$.', '$v_s = 25\\,\\text{m/s}$'),
    ex('A $4$-pole single-phase IM runs at $1425\\,\\text{rpm}$ on $50\\,\\text{Hz}$. Find forward and backward slips.', '$N_s = 1500\\,\\text{rpm}$. $s_f = \\frac{1500 - 1425}{1500} = 0.05$.\n$s_b = 2 - s_f = 1.95$.', '$s_f = 0.05,\\; s_b = 1.95$')
  ],
  47: [
    ex('Find the pitch factor $K_p$ to completely eliminate the $5^{th}$ harmonic in an alternator winding.', '$\\cos\\left(\\frac{5\\alpha}{2}\\right) = 0 \\Rightarrow \\alpha = \\frac{180^\\circ}{5} = 36^\\circ$.\nFundamental pitch factor: $K_p = \\cos(18^\\circ) = 0.951$.', '$\\alpha = 36^\\circ,\\; K_p = 0.951$'),
    ex('An alternator has $E_0 = 2300\\,\\text{V}$ and terminal voltage $V = 2000\\,\\text{V}$ at full load. Find percentage voltage regulation.', '$\\%\\text{VR} = \\frac{E_0 - V}{V} \\times 100 = \\frac{2300 - 2000}{2000} \\times 100 = 15\\%$.', '$15\\%$')
  ],
  48: [
    ex('A variable-reluctance stepper motor has $N_s = 12$ stator teeth and $N_r = 8$ rotor teeth. Find the step angle and steps per revolution.', '$\\theta_s = \\frac{|N_s - N_r|}{N_s N_r} \\times 360^\\circ = \\frac{4}{96} \\times 360^\\circ = 15^\\circ$.\nSteps/rev $= \\frac{360^\\circ}{15^\\circ} = 24$.', '$\\theta_s = 15^\\circ,\\; 24\\text{ steps/rev}$'),
    ex('A $3$-phase stepper motor has $1.8^\\circ$ step angle and receives pulses at $400\\,\\text{Hz}$. Find its speed in rpm.', 'Steps/rev $= \\frac{360}{1.8} = 200$.\n$N = \\frac{400 \\times 60}{200} = 120\\,\\text{rpm}$.', '$120\\,\\text{rpm}$')
  ],

  // === UNIT 6: POWER SYSTEMS (49–59) ===
  49: [
    ex('Find the base impedance for a $100\\,\\text{MVA}$, $11\\,\\text{kV}$ 3-phase system.', '$Z_{base} = \\frac{\\text{kV}_b^2}{\\text{MVA}_b} = \\frac{11^2}{100} = 1.21\\,\\Omega$.', '$Z_{base} = 1.21\\,\\Omega$'),
    ex('A generator reactance is $0.2\\,\\text{pu}$ on $50\\,\\text{MVA}$, $11\\,\\text{kV}$. Convert it to a $100\\,\\text{MVA}$, $11\\,\\text{kV}$ base.', '$X_{new} = 0.2 \\times \\frac{100}{50} \\times \\left(\\frac{11}{11}\\right)^2 = 0.4\\,\\text{pu}$.', '$X_{new} = 0.4\\,\\text{pu}$')
  ],
  50: [
    ex('A power plant has maximum demand $80\\,\\text{MW}$, average load $48\\,\\text{MW}$, and installed capacity $100\\,\\text{MW}$. Find load factor and plant capacity factor.', '$\\text{LF} = \\frac{48}{80} = 0.60 = 60\\%$.\n$\\text{PCF} = \\frac{48}{100} = 0.48 = 48\\%$.', '$\\text{LF} = 60\\%,\\; \\text{PCF} = 48\\%$'),
    ex('A hydro plant operates under head $100\\,\\text{m}$, discharge $20\\,\\text{m}^3/\\text{s}$, and overall efficiency $85\\%$. Find output power.', '$P = 9.81 Q H \\eta = 9.81 \\times 20 \\times 100 \\times 0.85 = 16677\\,\\text{kW} = 16.68\\,\\text{MW}$.', '$16.68\\,\\text{MW}$')
  ],
  51: [
    ex('A lossless transmission line has $L = 1\\,\\text{mH/km}$ and $C = 0.01\\,\\mu\\text{F/km}$. Find its surge impedance $Z_c$ and SIL at $400\\,\\text{kV}$.', '$Z_c = \\sqrt{\\frac{L}{C}} = \\sqrt{\\frac{10^{-3}}{10^{-8}}} = 316.2\\,\\Omega$.\n$\\text{SIL} = \\frac{400^2}{316.2} = 506\\,\\text{MW}$.', '$Z_c = 316.2\\,\\Omega,\\; \\text{SIL} = 506\\,\\text{MW}$'),
    ex('Find the GMR of a solid round conductor of radius $r = 1\\,\\text{cm}$.', '$r\' = 0.7788 r = 0.7788\\,\\text{cm}$.', '$0.7788\\,\\text{cm}$')
  ],
  52: [
    ex('A transmission span of $200\\,\\text{m}$ has conductor weight $0.8\\,\\text{kg/m}$ and tension $1600\\,\\text{kg}$. Find the maximum sag.', '$S = \\frac{w l^2}{8 T} = \\frac{0.8 \\times 200^2}{8 \\times 1600} = 2.5\\,\\text{m}$.', '$S = 2.5\\,\\text{m}$'),
    ex('A $3$-disc suspension insulator string has voltage across bottom disc $V_3 = 16\\,\\text{kV}$ and total line-to-earth voltage $38.4\\,\\text{kV}$. Find string efficiency.', '$\\eta = \\frac{V}{n V_3} \\times 100 = \\frac{38.4}{3 \\times 16} \\times 100 = 80\\%$.', '$\\eta = 80\\%$')
  ],
  53: [
    ex('A $10$-bus power system has $3$ PV (generator) buses and $1$ slack bus. Find the dimension of the Newton-Raphson Jacobian matrix.', 'PQ buses $= 10 - 3 - 1 = 6$. Size $= (2N - 2 - M) = 20 - 2 - 3 = 15 \\Rightarrow 15 \\times 15$.', '$15 \\times 15$'),
    ex('Line $1\\text{–}2$ has impedance $j0.25\\,\\text{pu}$. Find its contribution to $Y_{12}$ and $Y_{11}$ in $Y_{bus}$.', '$y_{12} = \\frac{1}{j0.25} = -j4\\,\\text{pu}$. So $Y_{12} = -y_{12} = +j4\\,\\text{pu}$ and $Y_{11}$ gains $-j4\\,\\text{pu}$.', '$Y_{12} = +j4\\,\\text{pu},\\; \\Delta Y_{11} = -j4\\,\\text{pu}$')
  ],
  54: [
    ex('A generator has $E = 1.0\\,\\text{pu}$, $X_1 = X_2 = 0.2\\,\\text{pu}$, and $X_0 = 0.1\\,\\text{pu}$. Find the fault current for a solidly grounded LG fault.', '$I_{LG} = \\frac{3E}{X_1 + X_2 + X_0} = \\frac{3}{0.5} = 6\\,\\text{pu}$.', '$I_{LG} = 6\\,\\text{pu}$'),
    ex('For the same generator, compare the symmetrical 3-phase fault current $I_{3\\phi}$.', '$I_{3\\phi} = \\frac{E}{X_1} = \\frac{1}{0.2} = 5\\,\\text{pu}$ (here LG fault exceeds 3-phase fault because $X_0 < X_1$).', '$I_{3\\phi} = 5\\,\\text{pu}$')
  ],
  55: [
    ex('A $50\\,\\text{Hz}$, $100\\,\\text{MVA}$ generator has inertia constant $H = 5\\,\\text{MJ/MVA}$. Find the kinetic energy stored at synchronous speed.', '$KE = G \\cdot H = 100 \\times 5 = 500\\,\\text{MJ}$.', '$500\\,\\text{MJ}$'),
    ex('If a generator transmits $P_m = 1.0\\,\\text{pu}$ with maximum power limit $P_{max} = 2.0\\,\\text{pu}$, find the operating power angle $\\delta_0$.', '$\\sin\\delta_0 = \\frac{P_m}{P_{max}} = \\frac{1}{2} \\Rightarrow \\delta_0 = 30^\\circ$.', '$\\delta_0 = 30^\\circ$')
  ],
  56: [
    ex('A surge of $100\\,\\text{kV}$ travels along an overhead line ($Z_1 = 400\\,\\Omega$) into an underground cable ($Z_2 = 50\\,\\Omega$). Find the transmitted voltage into the cable.', '$V_t = \\frac{2 Z_2}{Z_1 + Z_2} V_i = \\frac{100}{450} \\times 100 = 22.22\\,\\text{kV}$.', '$V_t = 22.22\\,\\text{kV}$'),
    ex('Find the reflection coefficient $\\rho_v$ at the same line-to-cable junction.', '$\\rho_v = \\frac{Z_2 - Z_1}{Z_1 + Z_2} = \\frac{50 - 400}{450} = -0.778$.', '$\\rho_v = -0.778$')
  ],
  57: [
    ex('A $3$-phase circuit breaker has symmetrical breaking current $10\\,\\text{kA}$ at $33\\,\\text{kV}$. Find its breaking capacity in MVA and making current.', '$\\text{MVA} = \\sqrt{3} \\times 33 \\times 10 = 571.6\\,\\text{MVA}$.\n$I_{making} = 2.55 \\times 10 = 25.5\\,\\text{kA}$.', '$571.6\\,\\text{MVA},\\; 25.5\\,\\text{kA}$'),
    ex('An overcurrent relay with plug setting $100\\%$ on a $5\\,\\text{A}$ CT sees a secondary fault current of $25\\,\\text{A}$. Find the Plug Setting Multiplier (PSM).', '$\\text{PSM} = \\frac{25}{1.0 \\times 5} = 5$.', '$\\text{PSM} = 5$')
  ],
  58: [
    ex('A differential relay protects a transformer. Under normal external load, $I_1 = 10\\,\\text{A}$ and $I_2 = 9.8\\,\\text{A}$ (after ratio matching). Find operating and restraining currents.', '$I_{op} = |I_1 - I_2| = 0.2\\,\\text{A}$.\n$I_{res} = \\frac{I_1 + I_2}{2} = 9.9\\,\\text{A}$.', '$I_{op} = 0.2\\,\\text{A},\\; I_{res} = 9.9\\,\\text{A}$'),
    ex('With a slope setting $k = 0.2$ ($20\\%$), determine whether the relay trips for the currents above.', 'Trip threshold $= k \\cdot I_{res} = 0.2 \\times 9.9 = 1.98\\,\\text{A}$. Since $I_{op} = 0.2\\,\\text{A} < 1.98\\,\\text{A}$, relay stays stable (does not trip).', 'No trip (Stable)')
  ],
  59: [
    ex('A $200\\,\\text{m}$ DC 2-wire distributor fed at one end carries uniform load of $1\\,\\text{A/m}$. If loop resistance is $0.001\\,\\Omega/\\text{m}$, find voltage drop at the far end.', '$I = i L = 200\\,\\text{A}$, $R = r L = 0.2\\,\\Omega$.\n$\\Delta V = \\frac{1}{2} I R = \\frac{1}{2} \\times 200 \\times 0.2 = 20\\,\\text{V}$.', '$\\Delta V = 20\\,\\text{V}$'),
    ex('Replacing a $10\\,\\text{kW}$ old motor ($80\\%$ eff.) with a high-efficiency motor ($90\\%$ eff.) running $4000\\,\\text{h/year}$ saves how many kWh/year?', 'Savings $= 10\\left(\\frac{1}{0.8} - \\frac{1}{0.9}\\right) \\times 4000 = 10(0.1389) \\times 4000 = 5556\\,\\text{kWh/year}$.', '$5556\\,\\text{kWh/year}$')
  ],

  // === UNIT 7: ANALOG & DIGITAL ELECTRONICS (60–68) ===
  60: [
    ex('A BJT has $\\alpha = 0.98$ and $I_E = 5\\,\\text{mA}$. Find $\\beta$, $I_C$, and $I_B$.', '$\\beta = \\frac{\\alpha}{1 - \\alpha} = \\frac{0.98}{0.02} = 49$.\n$I_C = \\alpha I_E = 4.9\\,\\text{mA}$, $I_B = I_E - I_C = 0.1\\,\\text{mA}$.', '$\\beta = 49,\\; I_C = 4.9\\,\\text{mA},\\; I_B = 0.1\\,\\text{mA}$'),
    ex('An n-channel JFET has $I_{DSS} = 8\\,\\text{mA}$ and $V_P = -4\\,\\text{V}$. Find drain current at $V_{GS} = -2\\,\\text{V}$.', '$I_D = I_{DSS}\\left(1 - \\frac{V_{GS}}{V_P}\\right)^2 = 8\\left(1 - \\frac{2}{4}\\right)^2 = 8 \\times 0.25 = 2\\,\\text{mA}$.', '$I_D = 2\\,\\text{mA}$')
  ],
  61: [
    ex('A full-wave bridge rectifier is fed with $V_s = 20\\,\\text{V}$ RMS sinusoidal input. Find peak voltage $V_m$ and average DC output (ideal diodes).', '$V_m = 20\\sqrt{2} = 28.28\\,\\text{V}$.\n$V_{dc} = \\frac{2 V_m}{\\pi} = \\frac{2 \\times 28.28}{\\pi} = 18.0\\,\\text{V}$.', '$V_m = 28.28\\,\\text{V},\\; V_{dc} = 18.0\\,\\text{V}$'),
    ex('A Zener regulator ($V_Z = 10\\,\\text{V}$) has $V_{in} = 16\\,\\text{V}$, series $R_s = 200\\,\\Omega$, and load $I_L = 10\\,\\text{mA}$. Find Zener current $I_Z$.', '$I_s = \\frac{16 - 10}{200} = 30\\,\\text{mA}$.\n$I_Z = I_s - I_L = 30 - 10 = 20\\,\\text{mA}$.', '$I_Z = 20\\,\\text{mA}$')
  ],
  62: [
    ex('A BJT biased at $I_{CQ} = 2.6\\,\\text{mA}$ ($V_T = 26\\,\\text{mV}$, $\\beta = 100$) has collector load $R_C = 2\\,\\text{k}\\Omega$. Find $g_m$, $r_\\pi$, and voltage gain magnitude $|A_v|$.', '$g_m = \\frac{I_{CQ}}{V_T} = \\frac{2.6}{26} = 0.1\\,\\text{S}$.\n$r_\\pi = \\frac{\\beta}{g_m} = 1\\,\\text{k}\\Omega$. $|A_v| = g_m R_C = 200$.', '$g_m = 0.1\\,\\text{S},\\; r_\\pi = 1\\,\\text{k}\\Omega,\\; |A_v| = 200$'),
    ex('Two identical RC-coupled amplifier stages each have midband gain $20$. Find total gain in dB.', '$A_{tot} = 20 \\times 20 = 400 \\Rightarrow A_{dB} = 20\\log_{10}(400) = 52.04\\,\\text{dB}$.', '$52.04\\,\\text{dB}$')
  ],
  63: [
    ex('An amplifier has open-loop gain $A = 1000$, bandwidth $BW = 10\\,\\text{kHz}$, and negative feedback $\\beta = 0.009$. Find closed-loop gain and bandwidth.', '$1 + A\\beta = 1 + 9 = 10$.\n$A_f = \\frac{1000}{10} = 100$, $BW_f = 10 \\times 10\\,\\text{kHz} = 100\\,\\text{kHz}$.', '$A_f = 100,\\; BW_f = 100\\,\\text{kHz}$'),
    ex('A Hartley oscillator has $L_1 = 1\\,\\text{mH}$, $L_2 = 1\\,\\text{mH}$, $M = 0$, and $C = 0.5\\,\\mu\\text{F}$. Find oscillation frequency.', '$L_{eq} = 2\\,\\text{mH}$. $f_0 = \\frac{1}{2\\pi\\sqrt{2\\times 10^{-3} \\times 0.5\\times 10^{-6}}} = \\frac{10^4}{2\\pi\\sqrt{0.1}} \\approx 5.03\\,\\text{kHz}$.', '$f_0 = 5.03\\,\\text{kHz}$')
  ],
  64: [
    ex('An inverting op-amp has $R_{in} = 10\\,\\text{k}\\Omega$, $R_f = 100\\,\\text{k}\\Omega$, and $V_{in} = 0.5\\,\\text{V}$. Find $V_o$.', '$V_o = -\\frac{R_f}{R_{in}} V_{in} = -\\frac{100}{10}(0.5) = -5\\,\\text{V}$.', '$V_o = -5\\,\\text{V}$'),
    ex('An op-amp has slew rate $\\text{SR} = 1\\,\\text{V}/\\mu\\text{s}$ and peak output $V_p = 5\\,\\text{V}$. Find the full-power bandwidth $f_{max}$.', '$f_{max} = \\frac{\\text{SR}}{2\\pi V_p} = \\frac{10^6}{2\\pi \\times 5} = 31.83\\,\\text{kHz}$.', '$31.83\\,\\text{kHz}$')
  ],
  65: [
    ex('For a TTL gate with $V_{OH} = 2.4\\,\\text{V}$, $V_{IH} = 2.0\\,\\text{V}$, $V_{IL} = 0.8\\,\\text{V}$, and $V_{OL} = 0.4\\,\\text{V}$, find noise margins $NM_H$ and $NM_L$.', '$NM_H = V_{OH} - V_{IH} = 0.4\\,\\text{V}$.\n$NM_L = V_{IL} - V_{OL} = 0.4\\,\\text{V}$.', '$NM_H = NM_L = 0.4\\,\\text{V}$'),
    ex('Simplify $Y = AB\'C + ABC + A\'BC$.', '$Y = AC(B\' + B) + A\'BC = AC + A\'BC = C(A + A\'B) = C(A + B)$.', '$Y = C(A + B)$')
  ],
  66: [
    ex('How many $2:1$ multiplexers are needed to build an $8:1$ multiplexer?', 'Number of $2:1$ MUXes $= 4 + 2 + 1 = 7$. (General rule: $N - 1 = 8 - 1 = 7$.)', '$7$ MUXes'),
    ex('For a full adder with inputs $A = 1$, $B = 1$, $C_{in} = 0$, find Sum and Carry-out.', '$S = A \\oplus B \\oplus C_{in} = 1 \\oplus 1 \\oplus 0 = 0$.\n$C_{out} = AB + C_{in}(A \\oplus B) = 1 + 0 = 1$.', '$S = 0,\\; C_{out} = 1$')
  ],
  67: [
    ex('How many flip-flops are required to build a MOD-$12$ counter? Find the number of unused states.', '$N = \\lceil \\log_2 12 \\rceil = 4$ flip-flops.\nUnused states $= 2^4 - 12 = 16 - 12 = 4$.', '$4$ FFs, $4$ unused states'),
    ex('A $4$-bit ripple counter uses JK flip-flops each with propagation delay $t_{pd} = 25\\,\\text{ns}$. Find the maximum clock frequency.', '$T_{min} = 4 \\times 25 = 100\\,\\text{ns} \\Rightarrow f_{max} = \\frac{1}{100\\,\\text{ns}} = 10\\,\\text{MHz}$.', '$f_{max} = 10\\,\\text{MHz}$')
  ],
  68: [
    ex('How many address lines and data lines are required for a $16\\text{K} \\times 8$ memory chip?', '$16\\text{K} = 2^4 \\times 2^{10} = 2^{14} \\Rightarrow 14$ address lines and $8$ data lines.', '$14$ address, $8$ data'),
    ex('How many $2\\text{K} \\times 4$ RAM chips are needed to construct a $8\\text{K} \\times 8$ memory?', 'Depth ratio $= 8\\text{K}/2\\text{K} = 4$. Width ratio $= 8/4 = 2$. Total $= 4 \\times 2 = 8$ chips.', '$8$ chips')
  ],

  // === UNIT 8: POWER ELECTRONICS & DRIVES (69–75) ===
  69: [
    ex('An SCR has latching current $I_L = 40\\,\\text{mA}$ and feeds a purely inductive load $L = 0.2\\,\\text{H}$ from $V_{dc} = 100\\,\\text{V}$. Find minimum gate pulse width.', '$t_{min} = \\frac{L \\cdot I_L}{V_{dc}} = \\frac{0.2 \\times 0.04}{100} = 80\\,\\mu\\text{s}$.', '$80\\,\\mu\\text{s}$'),
    ex('A thyristor has rated average current $I_T = 200\\,\\text{A}$ and safety factor $2$. If four devices are connected in parallel with $20\\%$ derating, find max usable current per device.', 'Effective rating $= 200 / 2 = 100\\,\\text{A}$. With $20\\%$ derating: $0.8 \\times 100 = 80\\,\\text{A}$.', '$80\\,\\text{A}$')
  ],
  70: [
    ex('A $1$-phase full-bridge controlled rectifier is fed from $230\\,\\text{V}$, $50\\,\\text{Hz}$ AC with firing angle $\\alpha = 60^\\circ$. Find average DC output voltage.', '$V_m = 230\\sqrt{2} = 325.27\\,\\text{V}$.\n$V_o = \\frac{2 V_m}{\\pi}\\cos 60^\\circ = \\frac{2 \\times 325.27}{\\pi}(0.5) = 103.54\\,\\text{V}$.', '$V_o = 103.54\\,\\text{V}$'),
    ex('A $3$-phase fully controlled bridge rectifier is fed from $400\\,\\text{V}$ line voltage at $\\alpha = 0^\\circ$. Find average DC output voltage.', '$V_{ml} = 400\\sqrt{2} = 565.69\\,\\text{V}$. $V_o = \\frac{3 V_{ml}}{\\pi} = \\frac{3 \\times 565.69}{\\pi} = 540.2\\,\\text{V}$.', '$V_o = 540.2\\,\\text{V}$')
  ],
  71: [
    ex('A $1$-phase AC voltage controller feeds a resistive load $R = 10\\,\\Omega$ from $230\\,\\text{V}$, $50\\,\\text{Hz}$. Find RMS output voltage at $\\alpha = 0^\\circ$ and $\\alpha = 90^\\circ$.', 'At $\\alpha = 0^\\circ$: $V_o = 230\\,\\text{V}$.\nAt $\\alpha = 90^\\circ$: $V_o = 230\\sqrt{\\frac{1}{\\pi}\\left(\\frac{\\pi}{2} + 0\\right)} = \\frac{230}{\\sqrt{2}} = 162.63\\,\\text{V}$.', '$230\\,\\text{V},\\; 162.63\\,\\text{V}$'),
    ex('A single-phase cycloconverter converts $50\\,\\text{Hz}$ input to $10\\,\\text{Hz}$ output. Find the ratio of input-to-output frequency.', 'Ratio $= \\frac{50}{10} = 5$ ($5$ input cycles per output cycle).', '$5 : 1$')
  ],
  72: [
    ex('A DC buck converter has input $V_s = 220\\,\\text{V}$ and delivers $V_o = 88\\,\\text{V}$ at $f = 1\\,\\text{kHz}$. Find duty cycle $D$ and ON-time $T_{on}$.', '$D = \\frac{V_o}{V_s} = \\frac{88}{220} = 0.4$.\n$T = 1\\,\\text{ms} \\Rightarrow T_{on} = 0.4 \\times 1\\,\\text{ms} = 0.4\\,\\text{ms}$.', '$D = 0.4,\\; T_{on} = 0.4\\,\\text{ms}$'),
    ex('A DC boost converter operates with $V_s = 12\\,\\text{V}$ and duty cycle $D = 0.6$. Find ideal output voltage $V_o$.', '$V_o = \\frac{V_s}{1 - D} = \\frac{12}{1 - 0.6} = 30\\,\\text{V}$.', '$V_o = 30\\,\\text{V}$')
  ],
  73: [
    ex('A single-phase full-bridge inverter operates from $V_s = 200\\,\\text{V}$ DC. Find the RMS output voltage and fundamental RMS voltage $V_{1,rms}$.', 'Square-wave RMS: $V_{rms} = V_s = 200\\,\\text{V}$.\nFundamental RMS: $V_{1,rms} = \\frac{2\\sqrt{2} V_s}{\\pi} = 0.9003 \\times 200 = 180.06\\,\\text{V}$.', '$200\\,\\text{V},\\; V_{1,rms} = 180.06\\,\\text{V}$'),
    ex('In a $1$-phase half-bridge inverter with $V_s = 100\\,\\text{V}$, find the RMS fundamental output voltage across $R = 5\\,\\Omega$.', '$V_{1,rms} = \\frac{\\sqrt{2} V_s}{\\pi} = 0.45 \\times 100 = 45\\,\\text{V}$.', '$45\\,\\text{V}$')
  ],
  74: [
    ex('A drive has motor torque $T_m = 40\\,\\text{N}\\cdot\\text{m}$, load torque $T_L = 25\\,\\text{N}\\cdot\\text{m}$, and inertia $J = 3\\,\\text{kg}\\cdot\\text{m}^2$. Find angular acceleration $\\alpha$.', '$T_m - T_L = J\\frac{d\\omega}{dt} \\Rightarrow \\alpha = \\frac{40 - 25}{3} = 5\\,\\text{rad/s}^2$.', '$5\\,\\text{rad/s}^2$'),
    ex('A DC separately excited motor runs at $1000\\,\\text{rpm}$ on $200\\,\\text{V}$ ($I_a R_a = 10\\,\\text{V}$). If armature voltage drops to $105\\,\\text{V}$ with same torque, find new speed.', '$E_{b1} = 190\\,\\text{V}$, $E_{b2} = 95\\,\\text{V}$. Since $\\Phi$ is constant, $N_2 = 1000 \\times \\frac{95}{190} = 500\\,\\text{rpm}$.', '$500\\,\\text{rpm}$')
  ],
  75: [
    ex('A $4$-pole induction motor rated $400\\,\\text{V}$, $50\\,\\text{Hz}$ runs under constant $V/f$ control at $25\\,\\text{Hz}$. Find the applied voltage and synchronous speed.', '$V/f = \\frac{400}{50} = 8\\,\\text{V/Hz} \\Rightarrow V = 8 \\times 25 = 200\\,\\text{V}$.\n$N_s = \\frac{120 \\times 25}{4} = 750\\,\\text{rpm}$.', '$V = 200\\,\\text{V},\\; N_s = 750\\,\\text{rpm}$'),
    ex('A $50\\,\\text{Hz}$ induction motor runs at slip $s = 0.04$ with $20\\,\\text{kW}$ air-gap power. In slip-power recovery, how much power is recovered (neglecting losses)?', '$P_{slip} = s P_g = 0.04 \\times 20 = 0.8\\,\\text{kW} = 800\\,\\text{W}$.', '$800\\,\\text{W}$')
  ],

  // === UNIT 9: DIGITAL PROCESSORS & COMMUNICATION (76–81) ===
  76: [
    ex('How many address lines are required to interface an $8\\text{ KB}$ memory chip with an $8085$ microprocessor?', '$8\\text{K} = 8 \\times 1024 = 8192 = 2^{13} \\Rightarrow 13$ address lines ($A_0\\text{–}A_{12}$).', '$13$ address lines'),
    ex('In an $8085$ microprocessor running at $3\\,\\text{MHz}$ clock, find the execution time of a memory read machine cycle ($3$ T-states).', '$T = \\frac{1}{3\\,\\text{MHz}} = 0.333\\,\\mu\\text{s}$. Execution time $= 3 \\times 0.333 = 1.0\\,\\mu\\text{s}$.', '$1.0\\,\\mu\\text{s}$')
  ],
  77: [
    ex('An $8253$ timer is clocked at $2\\,\\text{MHz}$. Find the count value to load for a $1\\,\\text{ms}$ delay.', 'Count $= f_{clk} \\times t = 2\\times 10^6 \\times 10^{-3} = 2000$ ($07\\text{D0H}$).', '$2000$ ($07\\text{D0H}$)'),
    ex('Find the $8255$ control word to set Port A = output (Mode 0), Port B = input (Mode 0), Port C = output.', 'CW binary: $D_7=1$ (I/O), $D_6D_5=00$, $D_4=0$ (PA out), $D_3=0$ (PC upper out), $D_2=0$, $D_1=1$ (PB in), $D_0=0$ (PC lower out) $= 10000010_2 = 82\\text{H}$.', '$82\\text{H}$')
  ],
  78: [
    ex('Find the number of complex multiplications needed for a direct $64$-point DFT vs a radix-2 FFT.', 'Direct DFT: $N^2 = 64^2 = 4096$.\nFFT: $\\frac{N}{2}\\log_2 N = 32 \\times 6 = 192$ (over $21\\times$ faster!).', 'DFT: $4096$, FFT: $192$'),
    ex('A $10\\,\\text{kHz}$ analog signal contains frequency components up to $4\\,\\text{kHz}$. Find the minimum Nyquist sampling rate.', '$f_s \\ge 2 f_m = 2 \\times 4 = 8\\,\\text{kHz}$.', '$8\\,\\text{kHz}$')
  ],
  79: [
    ex('Compare the linear-phase property and stability of FIR vs IIR digital filters for a given sharp cutoff.', 'FIR filters are always BIBO stable (all poles at $z=0$) and easily achieve exact linear phase; IIR filters achieve sharper cutoff with much lower filter order.', 'FIR: Always stable & linear phase'),
    ex('A $1^{st}$-order Butterworth low-pass filter has cutoff $\\Omega_c = 1\\,\\text{rad/s}$. Find its magnitude response at $\\Omega = \\Omega_c$.', '$|H(j\\Omega_c)| = \\frac{1}{\\sqrt{1 + 1^2}} = \\frac{1}{\\sqrt{2}} = 0.707 = -3\\,\\text{dB}$.', '$0.707$ ($-3\\,\\text{dB}$) ')
  ],
  80: [
    ex('In a PCM system, the code word length is increased from $6$ bits to $8$ bits. Find the improvement in signal-to-quantization noise ratio (SQNR).', 'Each added bit gives $+6.02\\,\\text{dB}$. For $+2$ bits: $\\Delta\\text{SQNR} = 2 \\times 6.02 = 12.04\\,\\text{dB}$.', '$+12.04\\,\\text{dB}$'),
    ex('A speech signal bandwidth is $4\\,\\text{kHz}$ sampled at Nyquist rate and quantized with $256$ levels ($8$ bits). Find the PCM bit rate.', '$f_s = 2 \\times 4 = 8\\,\\text{kHz}$. $R_b = n f_s = 8 \\times 8000 = 64\\,\\text{kbps}$.', '$64\\,\\text{kbps}$')
  ],
  81: [
    ex('Find the number of duplex links required to connect $8$ nodes in a fully connected mesh topology.', '$N_{links} = \\frac{n(n - 1)}{2} = \\frac{8 \\times 7}{2} = 28\\text{ links}$.', '$28\\text{ links}$'),
    ex('How many ports are needed on each node of the $8$-node mesh network above?', 'Ports per node $= n - 1 = 8 - 1 = 7\\text{ ports}$.', '$7\\text{ ports}$')
  ],

  // === UNIT 10: RENEWABLE ENERGY SOURCES & STORAGE (82–88) ===
  82: [
    ex('Calculate the air mass ratio (AM) when the solar zenith angle is $\\theta_z = 60^\\circ$.', '$AM = \\frac{1}{\\cos\\theta_z} = \\frac{1}{\\cos 60^\\circ} = \\frac{1}{0.5} = 2.0$.', '$AM = 2.0$'),
    ex('At solar noon, find the hour angle $\\omega$ and the angle of tilt for a south-facing fixed panel at latitude $13^\\circ$ N (Chennai).', 'At solar noon: $\\omega = 0^\\circ$. Optimal annual tilt $\\approx \\text{latitude} = 13^\\circ$ facing south.', '$\\omega = 0^\\circ,\\; \\text{tilt} \\approx 13^\\circ$')
  ],
  83: [
    ex('A solar PV cell has $V_{oc} = 0.6\\,\\text{V}$, $I_{sc} = 5\\,\\text{A}$, $V_{mp} = 0.48\\,\\text{V}$, and $I_{mp} = 4.5\\,\\text{A}$. Find the fill factor $FF$ and maximum power.', '$P_{max} = V_{mp} I_{mp} = 0.48 \\times 4.5 = 2.16\\,\\text{W}$.\n$FF = \\frac{2.16}{0.6 \\times 5} = 0.72 = 72\\%$.', '$P_{max} = 2.16\\,\\text{W},\\; FF = 72\\%$'),
    ex('A PV module of area $1.6\\,\\text{m}^2$ receives $1000\\,\\text{W/m}^2$ irradiance and outputs $288\\,\\text{W}$. Find its conversion efficiency.', '$\\eta = \\frac{288}{1.6 \\times 1000} \\times 100 = 18\\%$.', '$\\eta = 18\\%$')
  ],
  84: [
    ex('A micro-hydel scheme has net head $H = 25\\,\\text{m}$, discharge $Q = 0.08\\,\\text{m}^3/\\text{s}$, and overall efficiency $75\\%$. Find the electrical output power.', '$P_{elec} = 9.81 Q H \\eta = 9.81 \\times 0.08 \\times 25 \\times 0.75 = 14.72\\,\\text{kW}$.', '$14.72\\,\\text{kW}$'),
    ex('If a micro-hydel plant generates $10\\,\\text{kW}$ continuously for $24\\,\\text{h}$, find the daily energy produced.', '$E = 10 \\times 24 = 240\\,\\text{kWh/day}$.', '$240\\,\\text{kWh/day}$')
  ],
  85: [
    ex('A wind turbine has rotor swept area $A = 100\\,\\text{m}^2$, air density $\\rho = 1.225\\,\\text{kg/m}^3$, wind speed $v = 10\\,\\text{m/s}$, and $C_p = 0.4$. Find output power.', '$P_t = \\frac{1}{2}\\rho A v^3 C_p = 0.5 \\times 1.225 \\times 100 \\times 1000 \\times 0.4 = 24.5\\,\\text{kW}$.', '$24.5\\,\\text{kW}$'),
    ex('If wind speed doubles from $6\\,\\text{m/s}$ to $12\\,\\text{m/s}$, by what factor does available wind power increase?', 'Since $P \\propto v^3$, ratio $= 2^3 = 8\\times$.', '$8\\times$')
  ],
  86: [
    ex('An electric vehicle has a $40\\,\\text{kWh}$ battery charged at $7.2\\,\\text{kW}$ with $90\\%$ charger efficiency. Find charging time from $20\\%$ to $100\\%$ SOC.', 'Energy required $= 0.8 \\times 40 = 32\\,\\text{kWh}$.\nEffective charging rate $= 7.2 \\times 0.9 = 6.48\\,\\text{kW}$.\n$t = \\frac{32}{6.48} = 4.94\\,\\text{h}$.', '$4.94\\,\\text{h}$'),
    ex('Under V2G, an EV discharges $10\\,\\text{kWh}$ into the grid over $2\\,\\text{h}$ at $95\\%$ inverter efficiency. Find average power injected into the grid.', '$P_{grid} = \\frac{10 \\times 0.95}{2} = 4.75\\,\\text{kW}$.', '$4.75\\,\\text{kW}$')
  ],
  87: [
    ex('A hydrogen-oxygen fuel cell has $\\Delta G = -237.2\\,\\text{kJ/mol}$, $n = 2$, and $F = 96485\\,\\text{C/mol}$. Find its standard EMF $E^0$.', '$E^0 = \\frac{-\\Delta G}{n F} = \\frac{237200}{2 \\times 96485} = 1.229\\,\\text{V}$.', '$E^0 = 1.229\\,\\text{V}$'),
    ex('With $\\Delta H = -285.8\\,\\text{kJ/mol}$, find the ideal maximum thermal efficiency of the $\\text{H}_2\\text{–O}_2$ fuel cell.', '$\\eta_{ideal} = \\frac{\\Delta G}{\\Delta H} \\times 100 = \\frac{237.2}{285.8} \\times 100 = 83\\%$.', '$\\eta_{ideal} = 83\\%$')
  ],
  88: [
    ex('A $12\\,\\text{V}$, $120\\,\\text{Ah}$ battery powers a $240\\,\\text{W}$ load. Find the discharge current and approximate backup duration.', '$I = \\frac{240}{12} = 20\\,\\text{A}$.\nBackup time: $t = \\frac{120\\,\\text{Ah}}{20\\,\\text{A}} = 6\\,\\text{h}$.', '$I = 20\\,\\text{A},\\; t = 6\\,\\text{h}$'),
    ex('Find the energy stored in a $100\\,\\text{F}$ supercapacitor charged to $2.7\\,\\text{V}$.', '$E = \\frac{1}{2}CV^2 = \\frac{1}{2} \\times 100 \\times (2.7)^2 = 364.5\\,\\text{J}$.', '$364.5\\,\\text{J}$')
  ]
};

const db = initSchema(getDb());
const updateStmt = db.prepare('UPDATE topic_explanations SET solved_examples_json = ? WHERE topic_id = ?');

let updatedCount = 0;
for (const [idStr, examples] of Object.entries(SOLVED_BY_TOPIC_ID)) {
  const res = updateStmt.run(JSON.stringify(examples), Number(idStr));
  if (res.changes > 0) updatedCount++;
}

console.log(`Updated solved_examples_json for ${updatedCount} / 88 topics (${updatedCount * 2} worked examples).`);
execFileSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'export_static_bundle.mjs')], { stdio: 'inherit' });
