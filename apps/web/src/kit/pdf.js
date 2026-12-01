// pdf.js, set up once and loaded only when a PDF is shown. Its worker draws pages off the main
// thread, and eval stays off (the app runs under a strict Content-Security-Policy).
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Open a PDF from its bytes (a copy is handed to the worker). */
export function openPdf(bytes) {
  return pdfjs.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
  }).promise;
}
