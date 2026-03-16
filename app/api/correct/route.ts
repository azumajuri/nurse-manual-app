import { NextResponse } from "next/server";
import { correctText } from "@/lib/correct";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "本文（text）を送信してください。" },
        { status: 400 }
      );
    }

    const corrected = await correctText(text);
    return NextResponse.json({ corrected });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/correct]", err);
    return NextResponse.json(
      { error: `校正処理に失敗しました: ${message}` },
      { status: 500 }
    );
  }
}
