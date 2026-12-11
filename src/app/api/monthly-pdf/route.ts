import { NextResponse } from "next/server";
import { getMonthlyArticlesAndQuestions } from "@/lib/data/repository";
import { buildMonthlyRevisionPdf } from "@/lib/pdf/monthly-pdf";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const monthParam =
    url.searchParams.get("month") || new Date().toISOString().slice(0, 7);

  if (!/^\d{4}-\d{2}$/.test(monthParam)) {
    return NextResponse.json(
      { error: "Invalid month format. Expected YYYY-MM." },
      { status: 400 }
    );
  }

  const { articles, questions } = await getMonthlyArticlesAndQuestions(monthParam);
  const pdfBytes = buildMonthlyRevisionPdf({
    monthLabel: monthParam,
    articles,
    questions,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="GlobalChhanakya-${monthParam}-Revision.pdf"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
