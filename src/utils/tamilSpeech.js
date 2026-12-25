// Shared Tamil + Electrical Engineering Pronunciation Normalizer
// Converts raw math symbols, Greek letters, phase symbols, arrows, and
// acronyms into crisp, natural spoken Tamil/English words before TTS.

const TAMIL_SYMBOL_MAP = [
  // Phase & delta/star connections
  [/Δ\s*[–-]\s*Y|Delta\s*[–-]\s*Star/gi, 'டெல்டா ஸ்டார்'],
  [/Y\s*[–-]\s*Δ|Star\s*[–-]\s*Delta/gi, 'ஸ்டார் டெல்டா'],
  [/Δ\s*[–-]\s*Δ|Delta\s*[–-]\s*Delta/gi, 'டெல்டா டெல்டா'],
  [/Y\s*[–-]\s*Y|Star\s*[–-]\s*Star/gi, 'ஸ்டார் ஸ்டார்'],
  [/V\s*[–-]\s*V/g, 'வி வி'],
  [/T\s*[–-]\s*T/g, 'டி டி'],
  [/3\s*φ|3\s*-?\s*phase/gi, 'த்ரீ பேஸ்'],
  [/2\s*φ|2\s*-?\s*phase/gi, 'டூ பேஸ்'],
  [/1\s*φ|1\s*-?\s*phase/gi, 'சிங்கிள் பேஸ்'],

  // Trig & electrical symbols
  [/cos\s*φ|cos\s*phi/gi, 'காஸ் ஃபை'],
  [/sin\s*2\s*δ/gi, 'சைன் 2 டெல்டா'],
  [/sin\s*δ|sin\s*delta/gi, 'சைன் டெல்டா'],
  [/tan\s*φ|tan\s*phi/gi, 'டான் ஃபை'],
  [/Φm|φm/g, 'ஃப்ளக்ஸ் மேக்ஸ்'],
  [/Φ/g, 'ஃப்ளக்ஸ்'],
  [/φ/g, 'ஃபை'],
  [/η/g, 'செயல்திறன் ஈட்டா'],
  [/Ω/g, 'ஓம்'],
  [/√3/g, 'ரூட் 3'],
  [/√/g, 'ரூட் '],
  [/N·m|N\.m/g, 'நியூட்டன் மீட்டர்'],
  [/I²R|Ia²Ra|Ia²·Ra|Ia0²Ra|Ia0²·Ra/g, match => match.replace(/²/g, ' ஸ்கொயர் ').replace(/·/g, ' ')],
  [/x²/g, 'x ஸ்கொயர்'],
  [/K²/g, 'K ஸ்கொயர்'],
  [/V²/g, 'V ஸ்கொயர்'],
  [/²/g, ' ஸ்கொயர்'],
  [/³/g, ' க்யூப்'],
  [/α/g, 'ஆல்ஃபா'],
  [/β/g, 'பீட்டா'],
  [/δ/g, 'டெல்டா'],
  [/τ/g, 'டவ்'],
  [/ω/g, 'ஒமேகா'],
  [/μ/g, 'மைக்ரோ'],
  [/Δ/g, 'டெல்டா'],
  [/°/g, ' டிகிரி'],
  [/×/g, ' பெருக்கல் '],
  [/÷/g, ' வகுத்தல் '],
  [/∝/g, ' நேர்விகிதத்தில் '],
  [/≈/g, ' தோராயமாக '],
  [/≠/g, ' சமமல்ல '],
  [/≤/g, ' குறைவாக அல்லது சமமாக '],
  [/≥/g, ' அதிகமாக அல்லது சமமாக '],
  [/↔|→|⇒/g, ', அதிலிருந்து '],
  [/←/g, ' '],
  [/−/g, ' மைனஸ் '],
  [/±/g, ' பிளஸ் அல்லது மைனஸ் '],

  // Units & common abbreviations
  [/\bmWb\b/g, 'மில்லி வெபர்'],
  [/\bWb\b/g, 'வெபர்'],
  [/\bMVAR\b/g, 'எம்.வி.ஏ.ஆர்.'],
  [/\bkVAR\b/g, 'கே.வி.ஏ.ஆர்.'],
  [/\bkWh\b/g, 'கிலோவாட் ஹவர்'],
  [/\bkVA\b/g, 'கே.வி.ஏ.'],
  [/\bMVA\b/g, 'எம்.வி.ஏ.'],
  [/\bMW\b/g, 'மெகாவாட்'],
  [/\bkW\b/g, 'கிலோவாட்'],
  [/\bHP\b/g, 'ஹெச்.பி.'],
  [/\bHz\b/g, 'ஹெர்ட்ஸ்'],
  [/\brpm\b/gi, 'ஆர்.பி.எம்.'],
  [/\brps\b/gi, 'ஆர்.பி.எஸ்.'],
  [/\bmm\b/g, 'மில்லிமீட்டர்'],
  [/\bcm\b/g, 'சென்டிமீட்டர்'],
  [/\bkm\/h\b/gi, 'கிலோமீட்டர் பர் ஹவர்'],
  [/\bm\/s\b/gi, 'மீட்டர் பர் செகண்ட்'],
  [/\bV\/f\b/g, 'V பை f'],
  [/\bPF\b/g, 'பவர் ஃபேக்டர்'],
  [/\bVR\b/g, 'வோல்டேஜ் ரெகுலேஷன்'],
  [/\bEMF\b/g, 'இ.எம்.எஃப்.'],
  [/\bMMF\b/g, 'எம்.எம்.எஃப்.'],
  [/\bRMF\b/g, 'ஆர்.எம்.எஃப்.'],
  [/\bMNA\b/g, 'எம்.என்.ஏ.'],
  [/\bNVC\b/g, 'என்.வி.சி.'],
  [/\bOCC\b/g, 'ஓ.சி.சி.'],
  [/\bSCC\b/g, 'எஸ்.சி.சி.'],
  [/\bOC\b/g, 'ஓ.சி.'],
  [/\bSC\b/g, 'எஸ்.சி.'],
  [/\bLV\b/g, 'எல்.வி.'],
  [/\bHV\b/g, 'ஹெச்.வி.'],
  [/\bEHV\b/g, 'இ.ஹெச்.வி.'],
  [/\bDOL\b/g, 'டி.ஓ.எல்.'],
  [/\bVFD\b/g, 'வி.எஃப்.டி.'],
  [/\bZPF\b/g, 'இசட்.பி.எஃப்.'],
  [/\bCRGO\b/g, 'சி.ஆர்.ஜி.ஓ.'],
  [/\bPSC\b/g, 'பி.எஸ்.சி.'],
  [/\bLIM\b/g, 'எல்.ஐ.எம்.'],
  [/\bPMSM\b/g, 'பி.எம்.எஸ்.எம்.'],
  [/\bPMBLDC\b/g, 'பி.எம்.பி.எல்.டி.சி.'],
  [/\bBLDC\b/g, 'பி.எல்.டி.சி.'],
  [/\bFOC\b/g, 'எஃப்.ஓ.சி.'],
  [/\bCNC\b/g, 'சி.என்.சி.'],
  [/\bPLC\b/g, 'பி.எல்.சி.'],
  [/\bATM\b/g, 'ஏ.டி.எம்.'],
  [/\bEV\b/g, 'இ.வி.'],
  [/\bTNPSC\b/g, 'டி.என்.பி.எஸ்.சி.'],
  [/\bTNEB\b/g, 'டி.என்.இ.பி.'],
  [/\bDC\b/g, 'டி.சி.'],
  [/\bAC\b/g, 'ஏ.சி.'],
  [/\bIM\b/g, 'இண்டக்ஷன் மோட்டார்'],
  [/\bAR\b/g, 'ஆர்மேச்சர் ரியாக்ஷன்'],
  [/\bDyn11\b/g, 'டெல்டா ஸ்டார் 11'],
  [/\bDyn1\b/g, 'டெல்டா ஸ்டார் 1'],
  [/\bAE\b/g, 'ஏ.இ.']
];

const ENGLISH_SYMBOL_MAP = [
  [/Δ\s*[–-]\s*Y/g, 'Delta to Star'],
  [/Y\s*[–-]\s*Δ/g, 'Star to Delta'],
  [/Δ\s*[–-]\s*Δ/g, 'Delta to Delta'],
  [/Y\s*[–-]\s*Y/g, 'Star to Star'],
  [/3\s*φ/g, 'three phase'],
  [/2\s*φ/g, 'two phase'],
  [/1\s*φ/g, 'single phase'],
  [/Φm|φm/g, 'phi max'],
  [/Φ/g, 'flux phi'],
  [/φ/g, 'phi'],
  [/η/g, 'efficiency eta'],
  [/Ω/g, 'ohm'],
  [/√3/g, 'root 3'],
  [/√/g, 'square root of '],
  [/N·m|N\.m/g, 'newton meter'],
  [/²/g, ' squared '],
  [/³/g, ' cubed '],
  [/α/g, 'alpha'],
  [/β/g, 'beta'],
  [/δ/g, 'delta'],
  [/τ/g, 'tau'],
  [/ω/g, 'omega'],
  [/°/g, ' degrees'],
  [/×/g, ' times '],
  [/÷/g, ' divided by '],
  [/∝/g, ' is proportional to '],
  [/≈/g, ' approximately '],
  [/≠/g, ' not equal to '],
  [/≤/g, ' less than or equal to '],
  [/≥/g, ' greater than or equal to '],
  [/↔|→|⇒/g, ', which gives '],
  [/−/g, ' minus '],
  [/±/g, ' plus or minus '],
  [/=/g, ' equals ']
];

export function normalizeTextForSpeech(text, language = 'tamil') {
  let out = String(text || '');
  if (!out) return '';

  // Clean stray markdown bullets/pipes before symbol normalization
  out = out
    .replace(/[•▪◦]/g, ', ')
    .replace(/·/g, ' ')
    .replace(/\|/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (language === 'tamil') {
    for (const [pattern, replacement] of TAMIL_SYMBOL_MAP) {
      out = out.replace(pattern, replacement);
    }
    out = out
      .replace(/=/g, ' சமம் ')
      .replace(/&/g, ' மற்றும் ')
      .replace(/:/g, ', ')
      .replace(/;/g, '. ');
  } else {
    for (const [pattern, replacement] of ENGLISH_SYMBOL_MAP) {
      out = out.replace(pattern, replacement);
    }
  }

  return out
    .replace(/[—–]/g, ', ')
    .replace(/,\s*,+/g, ', ')
    .replace(/\.\s*\.+/g, '. ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
