import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonResources } from "@/db/schema";
import {
  MOCK_COURSES,
  type MockCourse,
  type MockLesson,
  type MockResource,
} from "@/lib/mock-data";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ResolvedDownloadContext {
  courseSlug: string;
  courseTitle: string;
  lessonTitle: string;
  lessonSummary: string;
  isFreePreview: boolean;
  whatYouLearn: string[];
  markdownNotes: string;
  codeSnippet?: { filename: string; code: string };
  resourceTitle: string;
  resourceType: "file" | "link";
}

export async function findResourceContextById(
  resourceId: string
): Promise<ResolvedDownloadContext | null> {
  // 1. Check canonical catalog resources by mock ID (e.g. res_nx_1, res_crs_07_1)
  for (const course of MOCK_COURSES) {
    for (const section of course.sections) {
      for (const lesson of section.lessons) {
        const resource = lesson.resources.find((r) => r.id === resourceId);
        if (resource) {
          return fromMock(course, lesson, resource);
        }
      }
    }
  }

  // 2. Check Postgres lesson_resources by UUID
  if (UUID_REGEX.test(resourceId)) {
    const row = await db.query.lessonResources.findFirst({
      where: eq(lessonResources.id, resourceId),
      with: {
        lesson: {
          with: {
            course: true,
          },
        },
      },
    });

    if (row?.lesson?.course) {
      return {
        courseSlug: row.lesson.course.slug,
        courseTitle: row.lesson.course.title,
        lessonTitle: row.lesson.title,
        lessonSummary: row.lesson.summary ?? "",
        isFreePreview: row.lesson.isFreePreview,
        whatYouLearn: [],
        markdownNotes: row.lesson.markdownContent ?? "",
        resourceTitle: row.title,
        resourceType: row.type,
      };
    }
  }

  return null;
}

function fromMock(
  course: MockCourse,
  lesson: MockLesson,
  resource: MockResource
): ResolvedDownloadContext {
  return {
    courseSlug: course.slug,
    courseTitle: course.title,
    lessonTitle: lesson.title,
    lessonSummary: lesson.summary,
    isFreePreview: lesson.isFreePreview,
    whatYouLearn: lesson.whatYouLearn,
    markdownNotes: lesson.markdownNotes,
    codeSnippet: lesson.codeSnippet,
    resourceTitle: resource.title,
    resourceType: resource.type,
  };
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "");
  return cleaned || "lesson-resource.txt";
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars = 78): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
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
  }
  return lines;
}

/** Builds a valid PDF 1.4 document with proper xref table and trailer. */
function buildSimplePdf(lines: string[]): Buffer {
  const clipped = lines.slice(0, 42);
  const streamCommands = [
    "BT",
    "/F1 11 Tf",
    "50 760 Td",
    "15 TL",
    ...clipped.map((line, i) =>
      i === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`
    ),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamCommands, "utf8")} >>\nstream\n${streamCommands}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let byteOffset = Buffer.byteLength(header, "utf8");

  for (const obj of objects) {
    offsets.push(byteOffset);
    parts.push(obj);
    byteOffset += Buffer.byteLength(obj, "utf8");
  }

  const xrefOffset = byteOffset;
  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets
      .slice(1)
      .map((off) => `${String(off).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  ];

  return Buffer.from(parts.join("") + xrefLines.join(""), "utf8");
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Builds a valid uncompressed (store-mode) ZIP archive. */
function buildStoreZip(entries: { name: string; content: string }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const dataBuf = Buffer.from(entry.content, "utf8");
    const checksum = crc32(dataBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, dataBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function buildLessonMarkdown(ctx: ResolvedDownloadContext): string {
  const parts = [
    `# ${ctx.courseTitle} — ${ctx.lessonTitle}`,
    "",
    ctx.lessonSummary,
    "",
  ];
  if (ctx.whatYouLearn.length > 0) {
    parts.push("## What you'll learn", "");
    for (const item of ctx.whatYouLearn) {
      parts.push(`- ${item}`);
    }
    parts.push("");
  }
  if (ctx.markdownNotes) {
    parts.push("## Lesson notes", "", ctx.markdownNotes, "");
  }
  if (ctx.codeSnippet) {
    parts.push(
      `## Code (${ctx.codeSnippet.filename})`,
      "",
      "```ts",
      ctx.codeSnippet.code,
      "```",
      ""
    );
  }
  return parts.join("\n");
}

export function buildDownloadPayload(ctx: ResolvedDownloadContext): {
  filename: string;
  mimeType: string;
  body: Buffer;
} {
  const filename = sanitizeFilename(ctx.resourceTitle);
  const lower = filename.toLowerCase();

  if (lower.endsWith(".pdf")) {
    const lines = [
      `${ctx.courseTitle}`,
      `Lesson: ${ctx.lessonTitle}`,
      "",
      ...wrapText(ctx.lessonSummary),
      "",
      ...(ctx.whatYouLearn.length > 0
        ? [
            "Key takeaways:",
            ...ctx.whatYouLearn.flatMap((item) => wrapText(`- ${item}`)),
            "",
          ]
        : []),
      ...wrapText(ctx.markdownNotes),
    ];
    return {
      filename,
      mimeType: "application/pdf",
      body: buildSimplePdf(lines),
    };
  }

  if (lower.endsWith(".zip")) {
    const entries: { name: string; content: string }[] = [
      { name: "README.md", content: buildLessonMarkdown(ctx) },
    ];
    if (ctx.codeSnippet) {
      entries.push({
        name: sanitizeFilename(ctx.codeSnippet.filename.replace(/\//g, "_")),
        content: ctx.codeSnippet.code,
      });
    }
    return {
      filename,
      mimeType: "application/zip",
      body: buildStoreZip(entries),
    };
  }

  if (lower.endsWith(".ts")) {
    const content = ctx.codeSnippet
      ? `// ${ctx.courseTitle} — ${ctx.lessonTitle}\n// ${ctx.codeSnippet.filename}\n\n${ctx.codeSnippet.code}\n`
      : `// ${ctx.courseTitle} — ${ctx.lessonTitle}\n// ${ctx.lessonSummary}\n`;
    return {
      filename,
      mimeType: "text/typescript; charset=utf-8",
      body: Buffer.from(content, "utf8"),
    };
  }

  if (lower.endsWith(".css")) {
    const content = `/* ${ctx.courseTitle} — ${ctx.lessonTitle} */\n/* ${ctx.lessonSummary} */\n`;
    return {
      filename,
      mimeType: "text/css; charset=utf-8",
      body: Buffer.from(content, "utf8"),
    };
  }

  if (lower.endsWith(".sql")) {
    const content = `-- ${ctx.courseTitle} — ${ctx.lessonTitle}\n-- ${ctx.lessonSummary}\n`;
    return {
      filename,
      mimeType: "text/plain; charset=utf-8",
      body: Buffer.from(content, "utf8"),
    };
  }

  if (lower.endsWith(".md")) {
    return {
      filename,
      mimeType: "text/markdown; charset=utf-8",
      body: Buffer.from(buildLessonMarkdown(ctx), "utf8"),
    };
  }

  return {
    filename,
    mimeType: "text/plain; charset=utf-8",
    body: Buffer.from(buildLessonMarkdown(ctx), "utf8"),
  };
}
