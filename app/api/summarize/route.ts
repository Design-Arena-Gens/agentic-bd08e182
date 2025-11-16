import { NextRequest, NextResponse } from "next/server";
import { summarizeToBullets } from "@/lib/summarize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Missing PDF file in upload." },
        { status: 400 },
      );
    }

    const pdfBuffer = Buffer.from(await file.arrayBuffer());
    const pdfParseModule = await import("pdf-parse");
    const pdfParse =
      ("default" in pdfParseModule
        ? pdfParseModule.default
        : pdfParseModule) as (buffer: Buffer) => Promise<{ text: string }>;
    const parsed = await pdfParse(pdfBuffer);

    if (!parsed.text || parsed.text.trim().length === 0) {
      return NextResponse.json(
        { error: "Could not extract text from the PDF." },
        { status: 422 },
      );
    }

    const notes = summarizeToBullets(parsed.text);

    if (notes.length === 0) {
      return NextResponse.json(
        {
          error:
            "Extraction succeeded but no meaningful notes were generated. Try a PDF with more textual content.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json({ notes });
  } catch (error) {
    console.error("[summarize] failed", error);
    return NextResponse.json(
      { error: "Unexpected error while processing the PDF." },
      { status: 500 },
    );
  }
}
