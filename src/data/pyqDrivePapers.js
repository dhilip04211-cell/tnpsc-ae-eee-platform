/**
 * Complete catalog of official TNPSC EEE PYQ PDFs in the user's Google Drive folder:
 * https://drive.google.com/drive/folders/1o-G7Ai2RoFdm5ZjnrIqBbJ8fKEAwU4Bh
 *
 * Strictly allowlisted on the server proxy (/api/pyq/page, /api/pyq/crop).
 */

export const PYQ_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1o-G7Ai2RoFdm5ZjnrIqBbJ8fKEAwU4Bh';

export const PYQ_DRIVE_PAPERS = [
  // ---- Existing 3 papers already extracted into the main 600-Q bank ----
  {
    slug: 'sub-400-2024',
    title: 'SUB Code 400 — Non-Interview (2024)',
    shortLabel: '2024 Code 400',
    sourcePdf: 'sub 400 2024.pdf',
    driveFileId: '1QlWEjNtREwg9X2PkiHIOw9z8Tva03z1y',
    category: 'SUB Code 400 Non-Interview',
    year: 2024,
    paperCode: '400',
    isNew: false,
    sizeLabel: '963 KB',
    defaultPages: 62,
    layout: 'single-en',
    extractedIntoMainBank: true
  },
  {
    slug: 'sub-400-2025',
    title: 'SUB Code 400 — Non-Interview (2025)',
    shortLabel: '2025 Code 400',
    sourcePdf: 'sub 400 2025.pdf',
    driveFileId: '10rSQDBQxlO0swEwEPv_awWGdaX3PHZbM',
    category: 'SUB Code 400 Non-Interview',
    year: 2025,
    paperCode: '400',
    isNew: false,
    sizeLabel: '8.2 MB',
    defaultPages: 62,
    layout: 'single-en',
    extractedIntoMainBank: true
  },
  {
    slug: 'sub-400-2026',
    title: 'SUB Code 400 — Non-Interview (2026)',
    shortLabel: '2026 Code 400',
    sourcePdf: 'sub 400 2026.pdf',
    driveFileId: '16fZQNCv_qgoy-oHBSrc4CeV_LTaHtZY_',
    category: 'SUB Code 400 Non-Interview',
    year: 2026,
    paperCode: '400',
    isNew: false,
    sizeLabel: '7.3 MB',
    defaultPages: 64,
    layout: 'single-en',
    extractedIntoMainBank: true
  },

  // ---- 7 NEW official TNPSC PYQ PDFs ----
  {
    slug: 'int-400-2024',
    title: 'SUB Code 400 — Interview Post (12/2024)',
    shortLabel: '2024 Interview 400',
    sourcePdf: 'interview 12_2024_EEE _400.pdf',
    driveFileId: '1Yxct-cfOaF-_0BBixoFHleCSB5TK-q1H',
    category: 'SUB Code 400 Interview',
    year: 2024,
    paperCode: '400',
    isNew: true,
    sizeLabel: '955 KB',
    defaultPages: 59,
    layout: 'single-en',
    notes: '100% TNPSC Code 400 EEE syllabus (~200 Qs, 4 Qs/page with official ✓ tick answer).'
  },
  {
    slug: 'int-400-2026',
    title: 'SUB Code 400 — Interview Post (2026)',
    shortLabel: '2026 Interview 400',
    sourcePdf: 'sub code 400 interview post 2026.pdf',
    driveFileId: '1BQU5-bREpAxV4K6PSXdrIG1wb53jb0Jc',
    category: 'SUB Code 400 Interview',
    year: 2026,
    paperCode: '400',
    isNew: true,
    sizeLabel: '87.6 MB',
    defaultPages: 59,
    layout: 'single-en',
    notes: 'Extracted into Syllabus Matched/Unmatched bank with exact inline crop & full-page viewer.'
  },
  {
    slug: 'ceee-2024',
    title: 'Combined Engineering — CEEE (23/2023 · 2024)',
    shortLabel: 'CEEE 2024',
    sourcePdf: 'combined engineering 23_2023_CEEE_2024.pdf',
    driveFileId: '15fiCiDMkE2gMC2GpNfXiFkVnqsZNQKEs',
    category: 'Combined Engineering',
    year: 2024,
    paperCode: 'CEEE',
    isNew: true,
    sizeLabel: '6.3 MB',
    defaultPages: 56,
    layout: 'single-en',
    notes: 'Combined Technical Services EEE booklet (~5 Qs/page with official ✓ tick answer).'
  },
  {
    slug: 'ceee-2022',
    title: 'Combined Engineering — CEEE (2022)',
    shortLabel: 'CEEE 2022',
    sourcePdf: 'combined engineering CEEE-2022.pdf',
    driveFileId: '1sSLeVcYTTWoVAN5jWX9w-036BAAdGShI',
    category: 'Combined Engineering',
    year: 2022,
    paperCode: 'CEEE',
    isNew: true,
    sizeLabel: '2.2 MB',
    defaultPages: 64,
    layout: 'single-en',
    notes: 'Combined Technical Services EEE booklet (~5 Qs/page with official ✓ tick answer).'
  },
  {
    slug: 'dip-336-2024',
    title: 'Diploma EEE — Code 336 (11/2024)',
    shortLabel: 'Diploma 336 (2024)',
    sourcePdf: 'diploma 11_2024_EEE_336.pdf',
    driveFileId: '1yBGxIE_AWlglOoF9e99Xg7QZlYNgfMyZ',
    category: 'Diploma EEE',
    year: 2024,
    paperCode: '336',
    isNew: true,
    sizeLabel: '1.3 MB',
    defaultPages: 82,
    layout: 'single-bi',
    notes: 'Bilingual English + Tamil booklet (2 Qs/page with official ✓ tick answer).'
  },
  {
    slug: 'dip-446-2025',
    title: 'Diploma EEE — Code 446 (10/2025)',
    shortLabel: 'Diploma 446 (2025)',
    sourcePdf: 'diploma 10_2025_EEE_446.pdf',
    driveFileId: '15UpT1kSt_aZnVyow6W6X6JlmMp3NxI39',
    category: 'Diploma EEE',
    year: 2025,
    paperCode: '446',
    isNew: true,
    sizeLabel: '14 MB',
    defaultPages: 87,
    layout: 'single-bi',
    notes: 'Diploma EEE scanned booklet (Code 446). Extracted with inline crop & full-page viewer.'
  },
  {
    slug: 'dip-447-2026',
    title: 'Diploma EEE/ECE — Code 447 (06/2026)',
    shortLabel: 'Diploma 447 (2026)',
    sourcePdf: 'diploma 06_2026_EEE_ECE_447.pdf',
    driveFileId: '1RbkD7IF8bUOfhoipZWEinM8DB2S8r4IN',
    category: 'Diploma EEE',
    year: 2026,
    paperCode: '447',
    isNew: true,
    sizeLabel: '56 MB',
    defaultPages: 71,
    layout: 'single-bi',
    notes: 'Combined EEE/ECE Diploma booklet (56 MB). EEE matched & ECE unmatched extracted cleanly.'
  }
];

export const PYQ_PAPER_BY_SLUG = Object.fromEntries(PYQ_DRIVE_PAPERS.map((p) => [p.slug, p]));

export const PYQ_NEW_PAPERS = PYQ_DRIVE_PAPERS.filter((p) => p.isNew);

export function getPyqDriveViewUrl(driveFileId) {
  return driveFileId ? `https://drive.google.com/file/d/${driveFileId}/view` : '';
}

export function getPyqDrivePreviewUrl(driveFileId) {
  return driveFileId ? `https://drive.google.com/file/d/${driveFileId}/preview` : '';
}

function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function resolvePyqPaper(source) {
  if (!source) return PYQ_DRIVE_PAPERS[0];
  if (source.paperSlug && PYQ_PAPER_BY_SLUG[source.paperSlug]) {
    return PYQ_PAPER_BY_SLUG[source.paperSlug];
  }
  if (source.driveFileId) {
    const byId = PYQ_DRIVE_PAPERS.find((p) => p.driveFileId === source.driveFileId);
    if (byId) return byId;
  }
  const srcName = norm(source.source_pdf || source.sourcePdf || '');
  if (srcName) {
    const exact = PYQ_DRIVE_PAPERS.find((p) => norm(p.sourcePdf) === srcName);
    if (exact) return exact;
    const partial = PYQ_DRIVE_PAPERS.find(
      (p) => norm(p.sourcePdf).includes(srcName) || srcName.includes(norm(p.slug))
    );
    if (partial) return partial;
  }
  const year = Number(source.exam_year || source.year || 0);
  const code = String(source.paper_code || source.paperCode || '400').toUpperCase();
  if (year && code) {
    const byYC = PYQ_DRIVE_PAPERS.find(
      (p) => p.year === year && String(p.paperCode).toUpperCase() === code && !p.isNew
    );
    if (byYC) return byYC;
    const byYCAny = PYQ_DRIVE_PAPERS.find(
      (p) => p.year === year && String(p.paperCode).toUpperCase() === code
    );
    if (byYCAny) return byYCAny;
  }
  return PYQ_DRIVE_PAPERS.find((p) => p.year === year) || PYQ_DRIVE_PAPERS[0];
}
