/**
 * Utilidades para leer y renderizar documentos PDF en el navegador.
 *
 * Usa pd.js (pdfjs-dist) 100% en el cliente. Cada página se convierte a una
 * imagen PNG que luego se puede colocar en el lienzo del editor para
 * anotarla, combinarla con textos/imágenes y exportarla.
 *
 * El worker se carga desde el propio bundle (mismo origen), compatible con la
 * política de seguridad de contenido (CSP) del sitio.
 */

// Tipado laxo para evitar problemas de tipos entre versiones de pdfjs.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfjs: any = null;

async function getPdfjs() {
  if (pdfjs) return pdfjs;
  const lib = await import('pdfjs-dist');
  try {
    lib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  } catch {
    // Fallback: worker servido desde /public si el bundler no resuelve la URL.
    lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  }
  pdfjs = lib;
  return lib;
}

export interface PdfPageImage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Devuelve el número de páginas de un PDF.
 */
export async function getPdfPageCount(file: File | ArrayBuffer): Promise<number> {
  const lib = await getPdfjs();
  const data = file instanceof File ? await file.arrayBuffer() : file;
  const pdf = await lib.getDocument({ data }).promise;
  const count = pdf.numPages;
  await pdf.destroy();
  return count;
}

/**
 * Renderiza todas (o las primeras N) páginas de un PDF como imágenes PNG.
 * @param scale Escala de render (mayor = más nítido, más pesado).
 */
export async function renderPdfToImages(
  file: File | ArrayBuffer,
  opts: { scale?: number; maxPages?: number; onProgress?: (done: number, total: number) => void } = {}
): Promise<PdfPageImage[]> {
  const lib = await getPdfjs();
  const data = file instanceof File ? await file.arrayBuffer() : file;
  const pdf = await lib.getDocument({ data }).promise;

  const scale = opts.scale ?? 1.5;
  const total = Math.min(pdf.numPages, opts.maxPages ?? pdf.numPages);
  const pages: PdfPageImage[] = [];

  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      pages.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
      });
    }
    page.cleanup();
    opts.onProgress?.(i, total);
  }

  await pdf.destroy();
  return pages;
}

/**
 * Renderiza una única página del PDF a alta resolución (para colocar en el lienzo).
 */
export async function renderPdfPage(
  file: File | ArrayBuffer,
  pageNumber: number,
  scale = 2.5
): Promise<PdfPageImage | null> {
  const lib = await getPdfjs();
  const data = file instanceof File ? await file.arrayBuffer() : file;
  const pdf = await lib.getDocument({ data }).promise;
  if (pageNumber < 1 || pageNumber > pdf.numPages) {
    await pdf.destroy();
    return null;
  }
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d');
  let result: PdfPageImage | null = null;
  if (ctx) {
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    result = {
      pageNumber,
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
    };
  }
  page.cleanup();
  await pdf.destroy();
  return result;
}
