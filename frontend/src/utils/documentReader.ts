import type { ReadOutput } from './documentCheck';

type TesseractWorker = {
  recognize: (image: HTMLCanvasElement | string) => Promise<{ data: { text: string; confidence: number } }>;
  setParameters: (params: Record<string, string>) => Promise<unknown>;
  terminate: () => Promise<unknown>;
};

const MAX_PDF_PAGES = 3;
const MAX_OCR_PAGES = 2;
const TARGET_SIDE = 2000;
const MAX_IMAGE_SIDE = 3000;

let workerPromise: Promise<TesseractWorker> | null = null;

function getWorker(): Promise<TesseractWorker> {
  if (!workerPromise) {
    workerPromise = import('tesseract.js')
      .then((mod) => {
        const lib = (mod as unknown as { createWorker?: unknown; default?: { createWorker: unknown } });
        const createWorker = (lib.createWorker ?? lib.default?.createWorker) as (lang: string) => Promise<TesseractWorker>;
        return createWorker('eng');
      })
      .then(async (worker) => {
        await worker.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' });
        return worker;
      })
      .catch((err) => {
        workerPromise = null;
        throw err;
      });
  }
  return workerPromise;
}

export async function releaseReader(): Promise<void> {
  const pending = workerPromise;
  workerPromise = null;
  if (pending) {
    try {
      await (await pending).terminate();
    } catch {
      return;
    }
  }
}

export type ReadableKind = 'pdf' | 'image' | 'unsupported';

export function readableKind(mimeType: string | undefined, dataUrl: string, name = ''): ReadableKind {
  const header = dataUrl.slice(0, 64).toLowerCase();
  const mime = (mimeType || '').toLowerCase();
  const lowerName = name.toLowerCase();
  if (mime === 'application/pdf' || header.startsWith('data:application/pdf') || lowerName.endsWith('.pdf')) return 'pdf';
  if (/^image\/(png|jpe?g|webp|bmp|gif|pjpeg)$/.test(mime) || /^data:image\/(png|jpe?g|webp|bmp|gif|pjpeg)/.test(header) || /\.(png|jpe?g|jfif|webp|bmp)$/.test(lowerName)) return 'image';
  return 'unsupported';
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image could not be opened'));
    img.src = src;
  });
}

function prepareCanvas(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const longest = Math.max(width, height);
  const scale = Math.min(3, MAX_IMAGE_SIDE / longest, Math.max(1, TARGET_SIDE / longest));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.filter = 'grayscale(1) contrast(1.3)';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function imageToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  const img = await loadImage(dataUrl);
  return prepareCanvas(img, img.naturalWidth, img.naturalHeight);
}

async function ocrCanvases(canvases: HTMLCanvasElement[]): Promise<ReadOutput> {
  const worker = await getWorker();
  const texts: string[] = [];
  const scores: number[] = [];
  for (const canvas of canvases) {
    const { data } = await worker.recognize(canvas);
    texts.push(data.text || '');
    scores.push(Number(data.confidence) || 0);
  }
  const confidence = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  return { text: texts.join('\n'), method: 'ocr', confidence };
}

async function readPdf(dataUrl: string): Promise<ReadOutput> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const task = pdfjs.getDocument({ data: dataUrlToBytes(dataUrl) });
  const pdf = await task.promise;
  try {
    const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
    const lines: string[] = [];
    for (let n = 1; n <= pageCount; n += 1) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      let line = '';
      for (const item of content.items) {
        if (!('str' in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = '';
        } else if (item.str && !item.str.endsWith(' ')) {
          line += ' ';
        }
      }
      if (line.trim()) lines.push(line);
    }
    const text = lines.join('\n');
    if (text.replace(/[^A-Za-z]/g, '').length >= 40) {
      return { text, method: 'pdf-text', confidence: null };
    }

    const canvases: HTMLCanvasElement[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_OCR_PAGES); n += 1) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: MAX_IMAGE_SIDE / Math.max(base.width, base.height) });
      const rendered = document.createElement('canvas');
      rendered.width = Math.round(viewport.width);
      rendered.height = Math.round(viewport.height);
      await page.render({ canvas: rendered, viewport }).promise;
      canvases.push(prepareCanvas(rendered, rendered.width, rendered.height));
    }
    return ocrCanvases(canvases);
  } finally {
    await task.destroy();
  }
}

export async function readDocument(dataUrl: string, mimeType?: string, name?: string): Promise<ReadOutput> {
  const kind = readableKind(mimeType, dataUrl, name);
  if (kind === 'pdf') return readPdf(dataUrl);
  if (kind === 'image') return ocrCanvases([await imageToCanvas(dataUrl)]);
  return { text: '', method: 'none', confidence: null };
}
