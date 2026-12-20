import os
import re
import json
import glob
import io
import fitz
import pytesseract
from PIL import Image

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

PDFS = {
    2024: r"Source\PYQ\TNEB AE\sub 400 2024.pdf",
    2025: r"Source\PYQ\TNEB AE\sub 400 2025.pdf",
    2026: r"Source\PYQ\TNEB AE\sub 400 2026.pdf",
}

OUT_DIR = r"public\diagrams"
os.makedirs(OUT_DIR, exist_ok=True)

def locate_question_crop(img, qnum, next_qnum=None):
    w, h = img.size
    data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DICT)
    top_y = None
    bottom_y = None
    opt_a_y = None

    n = len(data["text"])
    for i in range(n):
        txt = (data["text"][i] or "").strip()
        if not txt:
            continue
        x = data["left"][i]
        y = data["top"][i]
        # Question number usually appears near left margin (x < w * 0.22)
        if x < w * 0.25:
            m = re.match(r"^(\d{1,3})[\.\)]?$", txt)
            if m:
                val = int(m.group(1))
                if val == qnum and top_y is None and y > h * 0.04 and y < h * 0.88:
                    top_y = y
                elif top_y is not None and (val == qnum + 1 or (next_qnum and val == next_qnum)) and y > top_y + 40:
                    bottom_y = y
                    break
        if top_y is not None and opt_a_y is None and y > top_y + 20:
            if re.match(r"^[\(\[]?[Aa][\)\]]?$", txt) and x < w * 0.35:
                opt_a_y = y

    if top_y is None:
        # Fallback: crop middle band
        top_y = int(h * 0.08)
    else:
        top_y = max(int(h * 0.05), top_y - 12)

    if opt_a_y is not None and opt_a_y > top_y + 70:
        # Stop right above option (A) so PDF ticks on options are never leaked in exam mode!
        end_y = opt_a_y - 10
    elif bottom_y is not None:
        end_y = max(top_y + 120, bottom_y - 14)
    else:
        end_y = min(int(h * 0.91), top_y + int(h * 0.35))

    # Trim left/right slightly to remove scanner border specks
    crop = img.crop((int(w * 0.06), top_y, int(w * 0.94), end_y))
    return crop

manifest = {}
docs = {y: fitz.open(p) for y, p in PDFS.items()}

for yr in [2024, 2025, 2026]:
    items = []
    for p in sorted(glob.glob(rf"data\extracted\pyq_{yr}_*.json")):
        items.extend(json.load(open(p, encoding="utf-8")))
    for q in items:
        if not q.get("hasDiagram"):
            continue
        qnum = q["questionNumber"]
        pno = q["pdfPage"]
        doc = docs[yr]
        pix = doc[pno - 1].get_pixmap(dpi=180)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        cropped = locate_question_crop(img, qnum)
        fname = f"{yr}_q{qnum}.png"
        out_path = os.path.join(OUT_DIR, fname)
        cropped.save(out_path, optimize=True)
        manifest[f"{yr}_{qnum}"] = f"/diagrams/{fname}"

for d in docs.values():
    d.close()

with open(r"data\extracted\diagram_manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print(f"Cropped {len(manifest)} diagram images into {OUT_DIR}")
