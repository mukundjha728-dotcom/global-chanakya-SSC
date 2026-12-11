import type { DailyArticleRecord, QuestionRecord } from "@/lib/data/types";

function escapePdfText(input: string): string {
  // Strip non-ASCII glyphs for Helvetica Type1 PDF compatibility while preserving readable ASCII
  const ascii = input
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return ascii
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars = 86): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface PdfLine {
  text: string;
  size: number;
  bold?: boolean;
}

/**
 * Compiles a lightweight, valid PDF 1.4 document containing monthly Current Affairs,
 * Static GK links, MCQs, and Answer Keys with subtle GlobalChhanakya headers/footers.
 */
export function buildMonthlyRevisionPdf(params: {
  monthLabel: string;
  articles: DailyArticleRecord[];
  questions: QuestionRecord[];
}): Uint8Array {
  const lines: PdfLine[] = [];

  lines.push({
    text: `GlobalChhanakya - Monthly SSC Current Affairs & MCQ Digest (${params.monthLabel})`,
    size: 14,
    bold: true,
  });
  lines.push({
    text: "Free Open-Access Revision PDF | CGL, CHSL, MTS, CPO, Stenographer, GD",
    size: 9,
  });
  lines.push({ text: " ", size: 10 });

  lines.push({ text: "PART 1: CURRENT AFFAIRS & STATIC GK NOTES", size: 12, bold: true });
  lines.push({ text: " ", size: 8 });

  params.articles.forEach((art, idx) => {
    for (const row of wrapLine(
      `${idx + 1}. [${art.category}] ${art.headline_en} (${art.publish_date})`,
      80
    )) {
      lines.push({ text: row, size: 10, bold: true });
    }
    art.bullets_json.en.forEach((bullet) => {
      for (const row of wrapLine(`  - ${bullet}`, 86)) {
        lines.push({ text: row, size: 9 });
      }
    });
    for (const row of wrapLine(
      `  Static GK (${art.static_gk_json.topic}): ${art.static_gk_json.facts_en.join(" | ")}`,
      86
    )) {
      lines.push({ text: row, size: 9 });
    }
    lines.push({ text: `  Source: ${art.source_name}`, size: 8 });
    lines.push({ text: " ", size: 7 });
  });

  lines.push({ text: "PART 2: PRACTICE MCQs", size: 12, bold: true });
  lines.push({ text: " ", size: 8 });

  params.questions.forEach((q, idx) => {
    for (const row of wrapLine(`Q${idx + 1}. [${q.subject}] ${q.question_en}`, 84)) {
      lines.push({ text: row, size: 10, bold: true });
    }
    q.options_json.en.forEach((opt, optIdx) => {
      const letter = String.fromCharCode(65 + optIdx);
      lines.push({ text: `   ${letter}) ${opt}`, size: 9 });
    });
    lines.push({ text: " ", size: 6 });
  });

  lines.push({ text: "PART 3: ANSWER KEY & EXPLANATIONS", size: 12, bold: true });
  lines.push({ text: " ", size: 8 });

  params.questions.forEach((q, idx) => {
    const letter = String.fromCharCode(65 + q.correct_index);
    for (const row of wrapLine(
      `Q${idx + 1}: ${letter} - ${q.explanation_en}`,
      86
    )) {
      lines.push({ text: row, size: 9 });
    }
  });

  // Paginate lines (Letter: 612 x 792 pt)
  const pages: PdfLine[][] = [];
  let currentPage: PdfLine[] = [];
  let y = 735;
  for (const line of lines) {
    const step = line.size + 4;
    if (y - step < 55) {
      pages.push(currentPage);
      currentPage = [];
      y = 735;
    }
    currentPage.push(line);
    y -= step;
  }
  if (currentPage.length > 0) pages.push(currentPage);
  if (pages.length === 0) pages.push([{ text: "No items available.", size: 11 }]);

  // Assemble PDF objects
  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: Regular Font, 4: Bold Font
  const pageCount = pages.length;
  const pageObjNums: number[] = [];

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const kidsPlaceholders: string[] = [];
  for (let p = 0; p < pageCount; p++) {
    const pageObj = 5 + p * 2;
    pageObjNums.push(pageObj);
    kidsPlaceholders.push(`${pageObj} 0 R`);
  }
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${kidsPlaceholders.join(" ")}] /Count ${pageCount} >>\nendobj\n`
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
  );

  pages.forEach((pageLines, idx) => {
    const pageObjNum = pageObjNums[idx];
    const contentObjNum = pageObjNum + 1;
    const ops: string[] = [];

    // Subtle header
    ops.push("BT /F1 8 Tf 44 765 Td (GlobalChhanakya | Free Monthly SSC Revision PDF) Tj ET");

    let cursorY = 735;
    for (const line of pageLines) {
      const font = line.bold ? "/F2" : "/F1";
      ops.push(
        `BT ${font} ${line.size} Tf 44 ${cursorY} Td (${escapePdfText(line.text)}) Tj ET`
      );
      cursorY -= line.size + 4;
    }

    // Subtle footer
    ops.push(
      `BT /F1 8 Tf 44 30 Td (GlobalChhanakya.com | Page ${idx + 1} of ${pageCount} | Share freely with fellow aspirants) Tj ET`
    );

    const streamStr = ops.join("\n");
    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${Buffer.byteLength(streamStr, "utf8")} >>\nstream\n${streamStr}\nendstream\nendobj\n`
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
