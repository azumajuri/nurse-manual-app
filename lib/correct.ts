import Anthropic from "@anthropic-ai/sdk";
import { NURSING_CORRECTION_SYSTEM_PROMPT } from "./nursing-rules";

export async function correctText(text: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY が設定されていません。");
  }

  const anthropic = new Anthropic({ apiKey });
  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 8192,
    system: NURSING_CORRECTION_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `以下の看護マニュアル本文を、前述のルールに従って校正し、修正後の本文のみを出力してください。\n\n---\n\n${text}`,
      },
    ],
  });

  const block = message.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text.trim() : "";
}

export async function correctFromImages(
  pagePngImages: Buffer[],
  originalFilename?: string
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY が設定されていません。");
  }
  if (pagePngImages.length === 0) {
    throw new Error("画像がありません。");
  }

  const anthropic = new Anthropic({ apiKey });
  const content: Anthropic.Messages.MessageParam["content"] = [
    {
      type: "text",
      text:
        "以下は看護マニュアルのPDFをページ画像化したものです。まず画像内の文章を正確に読み取り（OCR相当）、その全文を元に、与えられたルールで校正・整形してください。出力は『修正後の本文』のみ。読み取り結果（生テキスト）や説明は出力しないでください。" +
        (originalFilename ? `\n\nファイル名: ${originalFilename}` : ""),
    },
    ...pagePngImages.map((buf) => ({
      type: "image" as const,
      source: {
        type: "base64" as const,
        media_type: "image/png" as const,
        // Anthropic SDK 側の型は string を要求するため、ここでは base64 文字列に変換
        data: Buffer.from(
          buf.buffer,
          buf.byteOffset,
          buf.byteLength
        ).toString("base64"),
      },
    })),
  ];

  const message = await anthropic.messages.create({
    // Claude 3.7 Sonnet（マルチモーダル）
    model: "claude-3-7-sonnet-20250219",
    max_tokens: 8192,
    system: NURSING_CORRECTION_SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });

  const block = message.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text.trim() : "";
}
