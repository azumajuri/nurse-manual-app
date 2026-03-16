import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
} from "docx";

/** 校正後のテキストを A4・MS明朝風の Word 文書に変換する */
export function buildDocxFromText(correctedText: string): Document {
  const lines = correctedText.split(/\n/);
  const children = lines.map((line) => {
    return new Paragraph({
      children: [
        new TextRun({
          text: line || " ", // 空行はスペース1つで段落として残す
          font: "MS Mincho",
          size: 21, // 10.5pt
        }),
      ],
      alignment: AlignmentType.START,
      spacing: { line: 240 }, // 1.0行程度
    });
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 992,   // 約35mm (1pt≒0.35mm)
              right: 851, // 約30mm
              bottom: 992,
              left: 851,
            },
          },
        },
        children,
      },
    ],
  });
}
