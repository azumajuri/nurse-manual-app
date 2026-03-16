import { createCanvas } from "@napi-rs/canvas";

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

export type PdfImageOptions = {
  /** 最大ページ数（多いとコスト・時間が増える） */
  maxPages?: number;
  /** 画像化の倍率（大きいほど読みやすいが重い） */
  scale?: number;
};

export async function pdfToPngImages(
  pdfBuffer: Buffer,
  options: PdfImageOptions = {}
): Promise<Buffer[]> {
  const maxPages = options.maxPages ?? 10;
  const scale = options.scale ?? 2;

  const pdfjs: PdfJs = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const loadingTask = pdfjs.getDocument({ data: pdfBuffer });
  const pdf = await loadingTask.promise;

  const total = Math.min(pdf.numPages, maxPages);
  const images: Buffer[] = [];

  for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = createCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height)
    );
    const ctx = canvas.getContext("2d");

    await page.render({
      canvasContext: ctx as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;

    images.push(canvas.toBuffer("image/png"));
  }

  return images;
}

