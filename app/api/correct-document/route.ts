import { NextResponse } from "next/server";
import { correctFromImages, correctText } from "@/lib/correct";
import { buildDocxFromText } from "@/lib/docx-builder";
import { Packer } from "docx";
import { pdfToPngImages } from "@/lib/pdf-to-images";

export const maxDuration = 60;

// 10MB
const MAX_PDF_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "PDFファイルを選択してください。" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "PDFファイルのみ対応しています。" },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_SIZE) {
      return NextResponse.json(
        { error: "PDFは10MBまでです。" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // pdf-parse (v1) は default で関数
    const pdfParse = (await import("pdf-parse")).default;
    const { text } = await pdfParse(buffer);
    const rawText = typeof text === "string" ? text.trim() : "";

    // スキャンPDFなどで、ごくわずかなゴミテキストだけ取れるケースがあるため、
    // 一定文字数未満なら「テキストなし」とみなして画像OCRルートに回す
    const shouldUseOcr = !rawText || rawText.length < 50;

    const corrected = shouldUseOcr
      ? await (async () => {
          // テキストが取れない/極端に少ないPDF（スキャン画像）向け：ページをPNGにしてClaudeへ
          const pageImages = await pdfToPngImages(buffer, {
            maxPages: 10,
            scale: 2,
          });
          return await correctFromImages(pageImages, file.name);
        })()
      : await correctText(rawText);

    if (!corrected) {
      return NextResponse.json(
        {
          error:
            "校正結果が空でした。PDFの品質（解像度/傾き/文字の潰れ）をご確認ください。",
        },
        { status: 400 }
      );
    }

    const doc = buildDocxFromText(corrected);
    const docxBuffer = await Packer.toBuffer(doc);

    const filename =
      file.name.replace(/\.pdf$/i, "") + "_校正済み.docx";

    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Content-Length": String(docxBuffer.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/correct-document]", err);
    return NextResponse.json(
      { error: `処理に失敗しました: ${message}` },
      { status: 500 }
    );
  }
}
