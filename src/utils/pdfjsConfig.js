import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export function configurePdfJs(pdfjsLib) {
  if (pdfjsLib?.GlobalWorkerOptions && pdfjsLib.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  }
}

export function getPdfDocumentOptions(options = {}) {
  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  return {
    wasmUrl: `${origin}/pdfjs/wasm/`,
    iccUrl: `${origin}/pdfjs/iccs/`,
    cMapUrl: `${origin}/pdfjs/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${origin}/pdfjs/standard_fonts/`,
    ...options
  };
}
