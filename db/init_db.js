import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDb, initSchema, ROOT_DIR } from '../server/db.js';

const SYLLABUS_PATH = path.join(ROOT_DIR, 'data', 'syllabus.json');
const CONTENT_DIR = path.join(ROOT_DIR, 'data', 'content');
const EXTRACTED_DIR = path.join(ROOT_DIR, 'data', 'extracted');

// Domain keyword matcher mapping every PYQ to 1 primary topic + relevant secondary topics across the 88 official topics
const TOPIC_RULES = [
  // Unit 1
  { slug: 'u1-circuit-elements-kirchhoffs-laws', unit: 1, kw: ['kirchhoff', 'kirchoff', 'kcl', 'kvl', 'lumped', 'node', 'loop', 'branch', 'passive', 'active element', 'dependent source', 'voltage division', 'current division', 'ohm', 'linear resistor', 'bilateral'] },
  { slug: 'u1-mesh-and-nodal-analysis', unit: 1, kw: ['mesh', 'nodal', 'supermesh', 'supernode', 'node voltage', 'loop current', 'planar', 'cut-set', 'tie-set', 'incidence matrix', 'graph theory'] },
  { slug: 'u1-thevenin-norton-theorems', unit: 1, kw: ['thevenin', 'norton', 'source transformation', 'vth', 'rth', 'zth', 'open circuit voltage', 'short circuit current', 'millman', 'reciprocity', 'tellegen', 'compensation theorem'] },
  { slug: 'u1-superposition-max-power-transfer', unit: 1, kw: ['superposition', 'maximum power transfer', 'max power', 'conjugate', 'rl = rth', 'zl =', '50% efficiency'] },
  { slug: 'u1-sinusoidal-steady-state-rl-rc-rlc', unit: 1, kw: ['sinusoidal', 'phasor', 'impedance', 'admittance', 'susceptance', 'conductance', 'rms', 'form factor', 'peak factor', 'steady state', 'rl circuit', 'rc circuit', 'rlc', 'alternating'] },
  { slug: 'u1-resonant-circuits', unit: 1, kw: ['resonan', 'quality factor', 'q factor', 'q-factor', 'bandwidth', 'selectivity', 'half power', 'half-power', 'tank circuit', 'acceptor', 'rejector', 'dynamic impedance'] },
  { slug: 'u1-natural-forced-transient-response', unit: 1, kw: ['transient', 'natural response', 'forced response', 'time constant', 't = 0', 't=0', 'switch', 'initial condition', 'laplace', 'overdamped', 'underdamped', 'critically damped', 'charging', 'discharging', 'rl transient', 'rc transient'] },
  { slug: 'u1-two-port-networks', unit: 1, kw: ['two-port', 'two port', 'z parameter', 'y parameter', 'h parameter', 'g parameter', 'abcd', 'transmission parameter', 'hybrid parameter', 'ad - bc', 'reciprocal', 'symmetrical network', 'cascade', 'lattice'] },
  { slug: 'u1-three-phase-circuits-star-delta', unit: 1, kw: ['three phase', 'three-phase', '3-phase', '3φ', 'star', 'delta', 'wye', 'phase sequence', 'line voltage', 'line current', 'phase voltage', 'neutral shift', 'unbalanced load'] },
  { slug: 'u1-real-reactive-power-power-factor', unit: 1, kw: ['real power', 'reactive power', 'apparent power', 'complex power', 'power factor', 'two wattmeter', 'two-wattmeter', 'wattmeter method', 'kvar', 'power triangle', 'lagging', 'leading'] },

  // Unit 2
  { slug: 'u2-coulombs-law-electric-field-flux-density', unit: 2, kw: ['coulomb', 'electric field intensity', 'electric flux density', 'permittivity', 'force between two charges', 'point charge force'] },
  { slug: 'u2-gauss-law-and-divergence', unit: 2, kw: ['gauss', 'divergence', 'poisson', 'laplace equation', 'volume charge density', 'closed surface', 'flux leaving'] },
  { slug: 'u2-charge-distributions-field-potential', unit: 2, kw: ['potential', 'line charge', 'plane charge', 'sheet of charge', 'spherical', 'dipole', 'equipotential', 'work done', 'gradient', 'point charge'] },
  { slug: 'u2-dielectric-medium-capacitance', unit: 2, kw: ['dielectric', 'polarization', 'capacitance', 'parallel plate', 'coaxial', 'spherical capacitor', 'boundary condition', 'energy density', 'electrostatic energy', 'breakdown', 'swr'] },
  { slug: 'u2-magnetic-circuits-mmf-reluctance', unit: 2, kw: ['magnetic circuit', 'mmf', 'magnetomotive', 'magneto motive', 'reluctance', 'permeance', 'b-h', 'hysteresis loop', 'air gap', 'fringing', 'retentivity', 'coercivity', 'ferromagnetic'] },
  { slug: 'u2-faradays-lenz-laws', unit: 2, kw: ['faraday', 'lenz', 'induced emf', 'flux linkage', 'eddy current', 'motional emf', 'statically induced', 'dynamically induced'] },
  { slug: 'u2-biot-savart-amperes-law', unit: 2, kw: ['biot', 'savart', 'ampere', 'solenoid', 'toroid', 'displacement current', 'magnetic field intensity', 'curl', 'straight conductor', 'circular loop'] },
  { slug: 'u2-flemings-rules-lorentz-force', unit: 2, kw: ['fleming', 'lorentz', 'right hand rule', 'left hand rule', 'parallel conductors', 'force on a conductor', 'moving charge', 'magnetic force'] },
  { slug: 'u2-inductance-self-mutual', unit: 2, kw: ['self inductance', 'self-inductance', 'mutual inductance', 'coefficient of coupling', 'magnetic energy', 'coupled coils', 'inductance of'] },
  { slug: 'u2-dot-convention-coupled-circuits', unit: 2, kw: ['dot convention', 'series aiding', 'series opposing', 'parallel aiding', 'coupled circuit', 't-equivalent', 'reflected impedance', 'polarity of induced'] },

  // Unit 3
  { slug: 'u3-units-standards-characteristics-errors', unit: 3, kw: ['unit', 'standard', 'static characteristic', 'dynamic characteristic', 'accuracy', 'precision', 'sensitivity', 'resolution', 'linearity', 'hysteresis', 'limiting error', 'probable error', 'standard deviation', 'gaussian', 'gross error', 'systematic error', 'random error', 'instrumental error'] },
  { slug: 'u3-indicating-instruments-v-i-p-pf-e', unit: 3, kw: ['pmmc', 'd\'arsonval', 'moving iron', 'electrodynamometer', 'electrostatic', 'wattmeter', 'energy meter', 'creeping', 'power factor meter', 'shunt', 'multiplier', 'swamping', 'damping', 'controlling torque', 'deflecting torque', 'indicating', 'ammeter', 'voltmeter', 'thermocouple instrument', 'efficiency of the instrument'] },
  { slug: 'u3-measurement-rlcf-bridges', unit: 3, kw: ['bridge', 'wheatstone', 'kelvin', 'megger', 'maxwell', 'hay', 'anderson', 'owen', 'schering', 'wien', 'de sauty', 'loss of charge', 'dissipation factor', 'null detector', 'sliding balance', 'measurement of resistance', 'high resistance', 'low resistance'] },
  { slug: 'u3-instrument-transformers', unit: 3, kw: ['instrument transformer', 'current transformer', 'potential transformer', 'ratio error', 'phase angle error', 'burden', 'turns compensation', 'ct secondary'] },
  { slug: 'u3-electronic-measuring-instruments', unit: 3, kw: ['multimeter', 'dmm', 'true rms', 'spectrum analyzer', 'power quality', 'thd', 'crest factor', 'digital voltmeter', 'dvm', '3 1/2', 'electronic measuring'] },
  { slug: 'u3-recorders-oscilloscopes-displays', unit: 3, kw: ['recorder', 'x-y', 'magnetic recorder', 'digital data recorder', 'oscilloscope', 'cro', 'dso', 'lissajous', 'led display', 'lcd', 'cathode ray', 'sweep'] },
  { slug: 'u3-transducers-non-electrical-quantities', unit: 3, kw: ['transducer', 'thermocouple', 'rtd', 'thermistor', 'strain gauge', 'gauge factor', 'lvdt', 'piezoelectric', 'accelerometer', 'flowmeter', 'flow-rate', 'pressure', 'displacement', 'noise level', 'bourdon', 'tachogenerator', 'active transducer', 'passive transducer'] },
  { slug: 'u3-das-adc-dac-data-transmission', unit: 3, kw: ['data acquisition', 'das', 'sample and hold', 'a/d', 'd/a', 'adc', 'dac', 'flash adc', 'successive approximation', 'sar', 'dual slope', 'dual-slope', 'ramp', 'r-2r', 'weighted resistor', '4-20 ma', 'data transmission', 'telemetry', 'quantization'] },
  { slug: 'u3-plc-and-smart-meters', unit: 3, kw: ['plc', 'programmable logic controller', 'ladder', 'scan cycle', 'smart meter', 'ami', 'net metering'] },

  // Unit 4
  { slug: 'u4-modelling-transfer-function', unit: 4, kw: ['transfer function', 'mathematical model', 'force-voltage', 'force-current', 'analogy', 'servomotor', 'impulse response', 'laplace', 'poles and zeros', 'characteristic equation'] },
  { slug: 'u4-block-diagrams-sfg-masons-rule', unit: 4, kw: ['block diagram', 'signal flow graph', 'mason', 'forward path', 'non-touching', 'feedback loop', 'summing point', 'takeoff'] },
  { slug: 'u4-time-domain-analysis-steady-state-errors', unit: 4, kw: ['time domain', 'second order', 'second-order', 'damping ratio', 'natural frequency', 'overshoot', 'settling time', 'peak time', 'rise time', 'steady state error', 'steady-state error', 'type 0', 'type 1', 'type 2', 'kp', 'kv', 'ka', 'ramp', 'parabolic', 'step response'] },
  { slug: 'u4-stability-routh-hurwitz', unit: 4, kw: ['routh', 'hurwitz', 'bibo', 'marginal stability', 'auxiliary polynomial', 'sign changes', 'left half', 'rhp'] },
  { slug: 'u4-root-locus', unit: 4, kw: ['root locus', 'breakaway', 'asymptote', 'centroid', 'angle of departure', 'angle of arrival', 'angle condition'] },
  { slug: 'u4-frequency-domain-nyquist-bode-margins', unit: 4, kw: ['bode', 'nyquist', 'polar plot', 'gain margin', 'phase margin', 'crossover frequency', 'resonant peak', 'corner frequency', 'decibel', 'encirclement', 'minimum phase', 'transport lag'] },
  { slug: 'u4-compensators-pi-pd-pid', unit: 4, kw: ['compensator', 'phase lead', 'phase lag', 'lead-lag', 'pi controller', 'pd controller', 'pid controller', 'integral control', 'derivative control', 'proportional'] },
  { slug: 'u4-state-space-analysis', unit: 4, kw: ['state space', 'state-space', 'state variable', 'state transition matrix', 'stm', 'eigen', 'controllability', 'observability', 'kalman', 'free response', 'forced response', 'matrix'] },

  // Unit 5
  { slug: 'u5-dc-machines-construction-excitation-emf', unit: 5, kw: ['commutation', 'interpole', 'commutating pole', 'compensating winding', 'armature reaction', 'lap', 'wave', 'equalizer', 'dummy coil', 'yoke', 'dc machine', 'induced emf in a dc'] },
  { slug: 'u5-dc-generators-motors-characteristics', unit: 5, kw: ['dc generator', 'dc motor', 'dc shunt', 'dc series', 'compound generator', 'level compound', 'critical resistance', 'residual magnetism', 'back emf', 'armature torque', 'parallel operation of dc', 'maximum power output of a dc'] },
  { slug: 'u5-dc-motors-starting-speed-braking-testing', unit: 5, kw: ['3-point', '4-point', 'starter', 'ward leonard', 'ward-leonard', 'field control', 'plugging', 'dynamic braking', 'swinburne', 'hopkinson', 'retardation', 'brake test', 'core lamination', 'eddy current loss'] },
  { slug: 'u5-transformers-construction-testing-equivalent', unit: 5, kw: ['transformer', 'open circuit test', 'short circuit test', 'sumpner', 'equivalent circuit', 'core-type', 'shell-type', 'conservator', 'breather', 'buchholz', 'turns ratio', 'emf induced in secondary', 'silica gel'] },
  { slug: 'u5-transformers-losses-efficiency-regulation-parallel', unit: 5, kw: ['all day efficiency', 'all-day efficiency', 'maximum efficiency', 'voltage regulation', 'parallel operation', 'iron loss', 'copper loss', 'core loss', 'zero voltage regulation'] },
  { slug: 'u5-three-phase-and-auto-transformers', unit: 5, kw: ['three phase transformer', '3-phase transformer', 'auto transformer', 'autotransformer', 'scott', 'open delta', 'open-delta', 'v-v', 'vector group', 'tertiary', 'yd1', 'yd11'] },
  { slug: 'u5-induction-machines-rmf-equivalent-tests', unit: 5, kw: ['induction motor', 'induction machine', 'rotating magnetic field', 'rmf', 'slip', 'squirrel cage', 'slip ring', 'blocked rotor', 'no-load test', 'circle diagram', 'crawling', 'cogging', 'rotor copper loss', 'air gap power', 'maximum torque'] },
  { slug: 'u5-induction-machines-starting-speed-braking', unit: 5, kw: ['star-delta starter', 'star delta starter', 'dol starter', 'autotransformer starter', 'kramer', 'scherbius', 'pole changing', 'slip power recovery', 'induction generator', 'starting torque'] },
  { slug: 'u5-single-phase-and-special-induction-motors', unit: 5, kw: ['single-phase induction', 'single phase induction', 'double revolving', 'shaded pole', 'shaded-pole', 'split phase', 'capacitor start', 'linear induction', 'hysteresis', 'reluctance motor', 'universal motor', 'centrifugal switch'] },
  { slug: 'u5-synchronous-machines-regulation-parallel', unit: 5, kw: ['synchronous generator', 'alternator', 'synchronous reactance', 'pitch factor', 'distribution factor', 'winding factor', 'potier', 'zpf', 'mmf method', 'emf method', 'short circuit ratio', 'scr', 'salient pole', 'cylindrical rotor', 'two reaction', 'synchronizing', 'synchroscope', 'synchronous machine'] },
  { slug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', unit: 5, kw: ['v curve', 'v-curve', 'inverted v', 'synchronous motor', 'synchronous condenser', 'damper winding', 'hunting', 'pmsm', 'permanent magnet synchronous', 'bldc', 'brushless dc', 'stepper motor', 'step angle', 'holding torque', 'detent torque'] },

  // Unit 6
  { slug: 'u6-sld-and-per-unit-quantities', unit: 6, kw: ['single line diagram', 'per unit', 'per-unit', 'p.u.', 'base impedance', 'base mva', 'change of base', 'reactance diagram'] },
  { slug: 'u6-power-generation-stations-economic-factors', unit: 6, kw: ['hydro', 'thermal', 'nuclear', 'pumped storage', 'co-generation', 'cogeneration', 'economizer', 'superheater', 'surge tank', 'moderator', 'control rod', 'load factor', 'diversity factor', 'demand factor', 'plant capacity', 'economic dispatch', 'incremental fuel', 'penalty factor', 'spinning reserve', 'base load', 'peak load'] },
  { slug: 'u6-transmission-lines-cables-hvdc', unit: 6, kw: ['transmission line', 'short line', 'medium line', 'long line', 'ferranti', 'skin effect', 'proximity effect', 'corona', 'surge impedance', 'sil', 'bundled conductor', 'gmr', 'gmd', 'underground cable', 'grading', 'intersheath', 'hvdc', 'charging current', 'insulation resistance of cable'] },
  { slug: 'u6-mechanical-design-sag-insulators', unit: 6, kw: ['sag', 'tension', 'span', 'wind and ice', 'insulator', 'pin type', 'suspension', 'strain insulator', 'string efficiency', 'guard ring', 'flashover', 'arcing horn'] },
  { slug: 'u6-zbus-ybus-load-flow-compensation', unit: 6, kw: ['ybus', 'y-bus', 'zbus', 'z-bus', 'load flow', 'power flow', 'gauss-seidel', 'gauss seidel', 'newton-raphson', 'newton raphson', 'fast decoupled', 'slack bus', 'swing bus', 'pv bus', 'pq bus', 'jacobian', 'shunt compensation', 'series compensation', 'shunt reactor', 'facts', 'statcom', 'svc'] },
  { slug: 'u6-symmetrical-unsymmetrical-faults', unit: 6, kw: ['symmetrical fault', 'unsymmetrical fault', 'short circuit mva', 'subtransient', 'symmetrical component', 'positive sequence', 'negative sequence', 'zero sequence', 'l-g', 'l-l', 'l-l-g', 'double line to ground', 'single line to ground', 'current limiting reactor', 'fault level'] },
  { slug: 'u6-power-system-stability-equal-area', unit: 6, kw: ['stability', 'equal area criterion', 'swing equation', 'inertia constant', 'critical clearing', 'steady-state stability', 'steady state stability', 'transient stability', 'power angle', 'synchronism'] },
  { slug: 'u6-voltage-frequency-control-transients', unit: 6, kw: ['alfc', 'lfc', 'avr', 'area control error', 'droop', 'travelling wave', 'traveling wave', 'lightning', 'switching surge', 'surge arrester', 'reflection coefficient', 'refraction', 'bil', 'insulation coordination'] },
  { slug: 'u6-circuit-breakers-and-relays', unit: 6, kw: ['circuit breaker', 'arc extinction', 'restriking', 'rrrv', 'making capacity', 'breaking capacity', 'current chopping', 'resistance switching', 'sf6', 'vacuum cb', 'air blast', 'oil cb', 'relay', 'idmt', 'plug setting', 'overcurrent', 'distance relay', 'mho', 'reactance relay', 'impedance relay', 'carrier'] },
  { slug: 'u6-equipment-protection', unit: 6, kw: ['buchholz', 'merz-price', 'differential protection', 'differential relay', 'restricted earth fault', 'inrush', '2nd harmonic', 'reverse power', 'busbar protection', 'zone 1', 'zone 2', 'generator protection', 'transformer protection', 'motor protection'] },
  { slug: 'u6-distribution-deregulation-energy-audit', unit: 6, kw: ['distribution', 'radial', 'ring main', 'ring-main', 'interconnected', 'distributor', 'feeder', 'kelvin', 'deregulation', 'unbundling', 'open access', 'wheeling', 'abt', 'energy conservation', 'energy audit', 'payback'] },

  // Unit 7
  { slug: 'u7-semiconductor-devices-pn-bjt-fet-zener-photo', unit: 7, kw: ['pn junction', 'diode', 'zener', 'photodiode', 'photo diode', 'led', 'varactor', 'tunnel diode', 'bjt', 'transistor', 'fet', 'jfet', 'mosfet', 'early effect', 'pinch-off', 'alpha', 'beta', 'common emitter', 'common base', 'common collector', 'emitter follower', 'depletion'] },
  { slug: 'u7-rectifiers-regulators-multipliers', unit: 7, kw: ['half wave rectifier', 'full wave rectifier', 'full-waverectifier', 'bridge rectifier', 'ripple factor', 'piv', 'peak inverse voltage', 'voltage regulator', 'zener regulator', 'voltage multiplier', 'doubler', 'tuf', 'capacitor filter'] },
  { slug: 'u7-biasing-small-signal-multistage-amplifiers', unit: 7, kw: ['biasing', 'bias', 'q-point', 'stability factor', 'thermal runaway', 'small signal', 'hybrid-pi', 'rc coupled', 'transformer coupled', 'direct coupled', 'multistage', 'miller', 'cascode', 'bypass capacitor', 'frequency response', 'gain bandwidth'] },
  { slug: 'u7-large-signal-push-pull-feedback-oscillators', unit: 7, kw: ['class a', 'class b', 'class ab', 'class c', 'push-pull', 'push pull', 'crossover distortion', 'negative feedback', 'positive feedback', 'barkhausen', 'oscillator', 'wien bridge oscillator', 'phase shift oscillator', 'hartley', 'colpitts', 'crystal oscillator'] },
  { slug: 'u7-opamp-applications-precision-vco-555', unit: 7, kw: ['op-amp', 'op amp', 'operational amplifier', 'cmrr', 'slew rate', 'virtual ground', 'inverting', 'non-inverting', 'integrator', 'differentiator', 'precision rectifier', 'multivibrator', 'astable', 'monostable', 'bistable', 'vco', 'voltage controlled oscillator', '555', 'timer'] },
  { slug: 'u7-digital-logic-families-gates-simplification', unit: 7, kw: ['logic family', 'logic families', 'dtl', 'ttl', 'ecl', 'cmos', 'mos', 'i2l', 'fan out', 'fan-out', 'noise margin', 'propagation delay', 'universal gate', 'nand', 'nor', 'xor', 'boolean', 'de morgan', 'k-map', 'karnaugh', 'minterm', 'majority'] },
  { slug: 'u7-combinational-circuits-mux-demux', unit: 7, kw: ['combinational', 'half adder', 'full adder', 'subtractor', 'comparator', 'encoder', 'decoder', 'gray code', 'bcd', 'multiplexer', 'demultiplexer', 'mux', 'demux'] },
  { slug: 'u7-sequential-circuits-counters-registers-schmitt', unit: 7, kw: ['sequential', 'latch', 'flip-flop', 'flipflop', 'flip flop', 'sr ', 'jk ', 'd flip', 't flip', 'race around', 'master slave', 'counter', 'ripple counter', 'ring counter', 'johnson counter', 'mod-', 'shift register', 'register', 'schmitt trigger', 'hysteresis'] },
  { slug: 'u7-memories-rom-pla-fpga', unit: 7, kw: ['rom', 'prom', 'eprom', 'eeprom', 'ram', 'sram', 'dram', 'pla', 'pal', 'fpga', 'cpld', 'look-up table', 'lut', 'memory'] },

  // Unit 8
  { slug: 'u8-power-semiconductor-devices', unit: 8, kw: ['power diode', 'diac', 'scr', 'thyristor', 'triac', 'gto', 'igct', 'power mosfet', 'igbt', 'latching current', 'holding current', 'snubber', 'dv/dt', 'di/dt', 'delay time', 'gate commutation', 'forced commutation', 'turn-off', 'ideal switch'] },
  { slug: 'u8-ac-to-dc-converters-rectifiers', unit: 8, kw: ['semi-converter', 'semiconverter', 'full-converter', 'full converter', 'dual-converter', 'dual converter', 'controlled rectifier', 'uncontrolled rectifier', 'firing angle', 'freewheeling diode', 'overlap', 'one-quadrant', 'quadrant'] },
  { slug: 'u8-ac-to-ac-converters', unit: 8, kw: ['ac voltage controller', 'ac regulator', 'ac-to-ac', 'ac to ac', 'cycloconverter', 'integral cycle', 'phase angle control'] },
  { slug: 'u8-smps-dc-dc-converters-switching-losses', unit: 8, kw: ['smps', 'switched mode', 'chopper', 'buck', 'boost', 'buck-boost', 'flyback', 'forward converter', 'duty cycle', 'critical inductance', 'switching loss', 'dcm', 'ccm'] },
  { slug: 'u8-inverters-pwm-harmonics-ups', unit: 8, kw: ['inverter', 'vsi', 'csi', 'pwm', 'pulse width modulation', 'single-pulse', 'spwm', 'harmonic elimination', '180 degree', '120 degree', 'load commutation', 'ups', 'uninterrupted power', 'uninterruptible'] },
  { slug: 'u8-electrical-drives-dynamics-dc-drives', unit: 8, kw: ['electrical drive', 'motor load', 'load torque', 'four quadrant', 'chopper fed', 'converter fed', 'regenerative braking', 'separately excited dc', 'dc drive'] },
  { slug: 'u8-ac-drives-induction-synchronous', unit: 8, kw: ['ac drive', 'v/f', 'stator voltage control', 'field weakening', 'self control', 'self-control', 'margin angle', 'load commutated', 'lci', 'vector control', 'induction motor drive', 'synchronous motor drive'] },

  // Unit 9
  { slug: 'u9-8085-8086-8051-architecture-alp', unit: 9, kw: ['8085', '8086', '8051', 'microprocessor', 'microcontroller', 'accumulator', 'flag', 'trap', 'intr', 'rst ', 'vectored interrupt', 'address bus', 'instruction', 'assembly', 'rrc', 'djnz', 'segment', 'biu', 'stack pointer', 'operating frequency'] },
  { slug: 'u9-interfacing-8255-8253-8279-8257', unit: 9, kw: ['8255', 'ppi', '8253', '8254', '8279', '8257', 'dma', 'control word', 'bsr', 'port a', 'port b', 'port c', 'arm', 'pic', 'embedded processor', 'hold', 'hlda'] },
  { slug: 'u9-signals-systems-dft-fft', unit: 9, kw: ['energy signal', 'power signal', 'periodic', 'dft', 'discrete fourier', 'fft', 'twiddle', 'parseval', 'convolution', 'causal', 'time invariant', 'impulse'] },
  { slug: 'u9-fir-iir-butterworth-chebyshev', unit: 9, kw: ['fir', 'iir', 'butterworth', 'chebyshev', 'bilinear', 'impulse invariance', 'window', 'hamming', 'linear phase', 'digital filter'] },
  { slug: 'u9-digital-comm-pcm-adm-fdm-tdm', unit: 9, kw: ['pcm', 'pulse code modulation', 'delta modulation', 'adaptive delta', 'adm', 'fdm', 'tdm', 'multiplexing', 'nyquist', 'sampling', 'quantization', 'slope overload', 'granular', 'baud rate', 'speech coding'] },
  { slug: 'u9-network-topologies-osi-iot', unit: 9, kw: ['topology', 'mesh', 'star', 'bus', 'ring', 'osi', '7-layer', 'seven layer', 'tcp', 'udp', 'ip', 'mac', 'router', 'iot', 'internet of things', 'perception layer', 'mqtt'] },

  // Unit 10
  { slug: 'u10-renewable-sources-solar-radiation', unit: 10, kw: ['renewable', 'solar radiation', 'solar spectrum', 'pyranometer', 'pyrheliometer', 'air mass', 'solar constant', 'irradiance', 'insolation', 'sunshine recorder', 'biomass', 'geothermal', 'tidal'] },
  { slug: 'u10-solar-pv-cell-mppt', unit: 10, kw: ['photovoltaic', 'pv cell', 'solar cell', 'fill factor', 'mppt', 'maximum power point', 'perturb and observe', 'incremental conductance', 'monocrystalline', 'polycrystalline', 'thin film', 'bypass diode', 'blocking diode', 'voc', 'isc'] },
  { slug: 'u10-microhydel-power', unit: 10, kw: ['microhydel', 'micro-hydel', 'micro hydel', 'microhydro', 'crossflow', 'pelton', 'electronic load controller', 'elc', 'run-of-river', 'penstock', 'forebay'] },
  { slug: 'u10-wind-energy-turbines-mppt-generators', unit: 10, kw: ['wind', 'betz', 'power coefficient', 'tip speed', 'tip-speed', 'hawt', 'vawt', 'darrieus', 'savonius', 'yaw', 'pitch control', 'dfig', 'scig', 'pmsg', 'site selection', 'weibull'] },
  { slug: 'u10-smart-grid-electric-vehicles-v2g-g2v', unit: 10, kw: ['smart grid', 'electric vehicle', 'ev', 'v2g', 'g2v', 'vehicle to grid', 'grid to vehicle', 'hybrid', 'hev', 'phev', 'bev', 'pmu', 'synchrophasor', 'microgrid', 'self-healing'] },
  { slug: 'u10-fuel-cells', unit: 10, kw: ['fuel cell', 'sofc', 'pemfc', 'pafc', 'mcfc', 'afc', 'electro-chemical', 'electrochemical', 'hydrogen', '2nd law of thermo', 'carnot'] },
  { slug: 'u10-batteries-and-supercapacitors', unit: 10, kw: ['battery', 'batteries', 'supercapacitor', 'super capacitor', 'ultracapacitor', 'edlc', 'lead acid', 'lead-acid', 'lithium', 'li-ion', 'nimh', 'nicd', 'flow battery', 'ah', 'ampere-hour', 'c-rate', 'power density', 'energy density', 'soc', 'dod'] }
];

function scoreMatch(text, hint, keywords) {
  let score = 0;
  for (const k of keywords) {
    if (hint.includes(k)) score += 6;
    if (text.includes(k)) score += 3;
  }
  return score;
}

function main() {
  const db = initSchema(getDb());
  const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_PATH, 'utf8'));

  // Clear content & mapping tables safely while preserving user progress/attempts/bookmarks
  db.exec(`
    PRAGMA foreign_keys = OFF;
    DELETE FROM question_topic_mapping;
    DELETE FROM pyq_options;
    DELETE FROM pyq_sources;
    DELETE FROM pyq_questions;
    DELETE FROM practice_questions;
    DELETE FROM formulas;
    DELETE FROM topic_explanations;
    DELETE FROM subtopics;
    DELETE FROM topics;
    DELETE FROM units;
    PRAGMA foreign_keys = ON;
  `);

  const insertUnit = db.prepare(`
    INSERT INTO units (id, unit_number, roman_numeral, title, question_weightage, official_syllabus_text, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertTopic = db.prepare(`
    INSERT INTO topics (unit_id, slug, order_index, title, official_phrase, summary, high_yield_weight)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSubtopic = db.prepare(`
    INSERT INTO subtopics (topic_id, order_index, title, official_phrase)
    VALUES (?, ?, ?, ?)
  `);

  const topicMapBySlug = new Map(); // slug -> { id, unitId, unitNumber, subtopics: [...] }
  const topicsByUnit = new Map(); // unitNumber -> [topicObjs]

  for (const u of syllabus) {
    insertUnit.run(
      u.unitNumber,
      u.unitNumber,
      u.romanNumeral,
      u.title,
      u.questionWeightage,
      u.officialSyllabusText,
      `TNPSC / TNEB AE (Code 400) — Unit ${u.romanNumeral}: ${u.title} (${u.questionWeightage} Questions)`
    );
    const uTopics = [];
    u.topics.forEach((t, tIdx) => {
      const info = insertTopic.run(
        u.unitNumber,
        t.slug,
        tIdx + 1,
        t.title,
        t.officialPhrase,
        t.subtopics.map(s => s.title).join(' • '),
        2
      );
      const topicId = Number(info.lastInsertRowid);
      const subs = [];
      t.subtopics.forEach((st, sIdx) => {
        const sInfo = insertSubtopic.run(topicId, sIdx + 1, st.title, st.officialPhrase);
        subs.push({ id: Number(sInfo.lastInsertRowid), title: st.title, phrase: st.officialPhrase });
      });
      const obj = { id: topicId, slug: t.slug, unitId: u.unitNumber, unitNumber: u.unitNumber, title: t.title, subtopics: subs };
      topicMapBySlug.set(t.slug, obj);
      uTopics.push(obj);
    });
    topicsByUnit.set(u.unitNumber, uTopics);
  }

  // Import study content (explanations, formulas, generated practice questions)
  const insertExp = db.prepare(`
    INSERT INTO topic_explanations (
      topic_id, concept_overview, fundamentals_to_ae, tamil_explanation,
      working_principles, applications, comparisons_json, diagrams_json,
      solved_examples_json, exam_points_json, common_mistakes_json, quick_revision_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertFormula = db.prepare(`
    INSERT INTO formulas (topic_id, order_index, title, formula_latex, symbols_json, units_note, shortcut_tip, is_high_yield)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPractice = db.prepare(`
    INSERT INTO practice_questions (
      unit_id, topic_id, subtopic_id, question_text,
      option_a, option_b, option_c, option_d, correct_option, explanation, difficulty, source_label
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'generated')
  `);

  let expCount = 0;
  let formulaCount = 0;
  let practiceCount = 0;

  for (let uNum = 1; uNum <= 10; uNum++) {
    const filePath = path.join(CONTENT_DIR, `unit${uNum}.json`);
    if (!fs.existsSync(filePath)) {
      console.warn(`Warning: Missing content file ${filePath}`);
      continue;
    }
    const contentData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const [slug, body] of Object.entries(contentData.topics || {})) {
      const tMeta = topicMapBySlug.get(slug);
      if (!tMeta) {
        console.warn(`Unknown topic slug in unit${uNum}.json: ${slug}`);
        continue;
      }
      insertExp.run(
        tMeta.id,
        body.conceptOverview || '',
        body.fundamentalsToAe || '',
        body.tamilExplanation || '',
        body.workingPrinciples || '',
        body.applications || '',
        JSON.stringify(body.comparisons || []),
        JSON.stringify(body.diagrams || []),
        JSON.stringify(body.solvedExamples || []),
        JSON.stringify(body.examPoints || []),
        JSON.stringify(body.commonMistakes || []),
        body.quickRevisionNotes || ''
      );
      expCount++;

      (body.formulas || []).forEach((f, idx) => {
        insertFormula.run(
          tMeta.id,
          idx + 1,
          f.title,
          f.formulaLatex,
          JSON.stringify(f.symbols || []),
          f.unitsNote || '',
          f.shortcutTip || '',
          f.isHighYield ? 1 : 0
        );
        formulaCount++;
      });

      (body.practiceQuestions || []).forEach(pq => {
        insertPractice.run(
          tMeta.unitId,
          tMeta.id,
          tMeta.subtopics[0]?.id || null,
          pq.questionText,
          pq.optionA,
          pq.optionB,
          pq.optionC,
          pq.optionD,
          pq.correctOption,
          pq.explanation,
          pq.difficulty || 'medium'
        );
        practiceCount++;
      });
    }
  }

  // Import extracted PYQs across 2024, 2025, 2026
  const diagManifestPath = path.join(EXTRACTED_DIR, 'diagram_manifest.json');
  const diagManifest = fs.existsSync(diagManifestPath) ? JSON.parse(fs.readFileSync(diagManifestPath, 'utf8')) : {};

  const pyqFiles = fs.readdirSync(EXTRACTED_DIR)
    .filter(f => /^pyq_\d{4}_.*\.json$/.test(f))
    .sort();

  const insertPyq = db.prepare(`
    INSERT INTO pyq_questions (
      canonical_key, question_text, has_diagram, diagram_description, diagram_image_path,
      verified_answer, verification_status, verification_note, explanation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOpt = db.prepare(`
    INSERT OR IGNORE INTO pyq_options (pyq_id, option_key, option_text) VALUES (?, ?, ?)
  `);
  const insertSource = db.prepare(`
    INSERT INTO pyq_sources (pyq_id, exam_year, paper_code, question_number, pdf_page, continued_on_page, pdf_tick, source_pdf)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMap = db.prepare(`
    INSERT OR IGNORE INTO question_topic_mapping (pyq_id, unit_id, topic_id, subtopic_id, is_primary)
    VALUES (?, ?, ?, ?, ?)
  `);

  const seenCanonical = new Map();
  let uniquePyqs = 0;
  let sourceCount = 0;
  let mappingCount = 0;

  for (const fname of pyqFiles) {
    const arr = JSON.parse(fs.readFileSync(path.join(EXTRACTED_DIR, fname), 'utf8'));
    for (const q of arr) {
      const normText = q.questionText.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const normOpts = ['A', 'B', 'C', 'D'].map(k => (q.options?.[k] || '').toLowerCase().replace(/[^a-z0-9]+/g, '').trim()).join('|');
      const canonicalKey = crypto.createHash('sha1').update(`${normText}||${normOpts}`).digest('hex');

      let pyqId = seenCanonical.get(canonicalKey);
      if (!pyqId) {
        const diagKey = `${q.year}_${q.questionNumber}`;
        const diagPath = q.hasDiagram ? (diagManifest[diagKey] || '') : '';
        const res = insertPyq.run(
          canonicalKey,
          q.questionText,
          q.hasDiagram ? 1 : 0,
          q.diagramDescription || '',
          diagPath,
          q.verifiedAnswer || null,
          q.verificationStatus || 'unverified',
          q.verificationNote || '',
          q.explanation || ''
        );
        pyqId = Number(res.lastInsertRowid);
        seenCanonical.set(canonicalKey, pyqId);
        uniquePyqs++;

        for (const optKey of ['A', 'B', 'C', 'D', 'E']) {
          if (q.options?.[optKey]) {
            insertOpt.run(pyqId, optKey, q.options[optKey]);
          }
        }
      }

      insertSource.run(
        pyqId,
        q.year,
        q.paperCode || '400',
        q.questionNumber,
        q.pdfPage,
        q.continuedOnPage || null,
        q.pdfTick || null,
        `sub 400 ${q.year}.pdf`
      );
      sourceCount++;

      // Score against all 88 topics
      const fullText = `${q.questionText} ${q.options?.A || ''} ${q.options?.B || ''} ${q.options?.C || ''} ${q.options?.D || ''}`.toLowerCase();
      const hint = (q.topicHint || '').toLowerCase();
      const rawUnit = Number(q.unitNumber || 1);

      const scored = TOPIC_RULES.map(rule => {
        let s = scoreMatch(fullText, hint, rule.kw);
        if (rule.unit === rawUnit) s += 4; // strong unit prior from visual extractor
        return { ...rule, score: s };
      }).sort((a, b) => b.score - a.score);

      // Primary topic: highest score inside rawUnit (if tie/close) or overall highest
      const unitMatches = scored.filter(r => r.unit === rawUnit);
      let primary = unitMatches[0] && unitMatches[0].score >= 4 ? unitMatches[0] : scored[0];
      if (!primary) {
        const fallbackTopic = topicsByUnit.get(rawUnit)?.[0];
        primary = { slug: fallbackTopic.slug, unit: rawUnit, score: 1 };
      }

      const pickSubtopicId = (topicMeta) => {
        if (!topicMeta?.subtopics?.length) return null;
        let bestSub = topicMeta.subtopics[0];
        let bestScore = -1;
        for (const st of topicMeta.subtopics) {
          const tokens = st.title.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
          const sc = tokens.reduce((acc, w) => acc + (fullText.includes(w) || hint.includes(w) ? 1 : 0), 0);
          if (sc > bestScore) {
            bestScore = sc;
            bestSub = st;
          }
        }
        return bestSub.id;
      };

      const pMeta = topicMapBySlug.get(primary.slug);
      insertMap.run(pyqId, pMeta.unitId, pMeta.id, pickSubtopicId(pMeta), 1);
      mappingCount++;

      // Add up to 2 secondary cross-topic/cross-unit mappings if strongly matched
      const secondaries = scored
        .filter(r => r.slug !== primary.slug && r.score >= 9)
        .slice(0, 2);
      for (const sec of secondaries) {
        const sMeta = topicMapBySlug.get(sec.slug);
        if (sMeta) {
          insertMap.run(pyqId, sMeta.unitId, sMeta.id, pickSubtopicId(sMeta), 0);
          mappingCount++;
        }
      }
    }
  }

  // Verification Report
  const unmappedCount = db.prepare(`
    SELECT COUNT(*) AS cnt FROM pyq_questions pq
    WHERE NOT EXISTS (SELECT 1 FROM question_topic_mapping m WHERE m.pyq_id = pq.id)
  `).get().cnt;

  const missingExpCount = db.prepare(`
    SELECT COUNT(*) AS cnt FROM topics t
    WHERE NOT EXISTS (SELECT 1 FROM topic_explanations te WHERE te.topic_id = t.id)
  `).get().cnt;

  console.log('=== Database Import Summary ===');
  console.log(`Units: ${syllabus.length}`);
  console.log(`Topics: ${topicMapBySlug.size} (missing explanations: ${missingExpCount})`);
  console.log(`Topic Explanations: ${expCount}`);
  console.log(`Formulas: ${formulaCount}`);
  console.log(`Generated Practice Questions: ${practiceCount}`);
  console.log(`Unique PYQs: ${uniquePyqs} (Total paper occurrences: ${sourceCount})`);
  console.log(`Many-to-Many Topic Mappings: ${mappingCount} (Unmapped PYQs: ${unmappedCount})`);

  const unitCounts = db.prepare(`
    SELECT u.roman_numeral, u.title, COUNT(DISTINCT m.pyq_id) AS pyq_cnt
    FROM units u LEFT JOIN question_topic_mapping m ON m.unit_id = u.id AND m.is_primary = 1
    GROUP BY u.id ORDER BY u.unit_number
  `).all();
  for (const uc of unitCounts) {
    console.log(`  Unit ${uc.roman_numeral} (${uc.title}): ${uc.pyq_cnt} primary PYQs`);
  }
}

main();
