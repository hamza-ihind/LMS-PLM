import "server-only";
import { randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { getCourseForLearner } from "@/lib/learning";
import type { CurrentUser } from "@/lib/session";

// No 0/O or 1/I/L, so codes are easy to read and type.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode() {
  const chars = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

export function normalizeCode(code: string) {
  const raw = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return raw.length === 12 ? `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}` : null;
}

export function appUrl() {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Returns the user's certificate for a course, issuing it on first request.
 * Null if the course isn't visible to them or isn't fully completed.
 */
export async function getOrIssueCertificate(user: CurrentUser, courseId: string) {
  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
    include: { course: { select: { title: true } } },
  });
  if (existing) return existing;

  const data = await getCourseForLearner(user, courseId);
  if (!data || data.progress.total === 0 || data.progress.done < data.progress.total) return null;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.certificate.create({
        data: { userId: user.id, courseId, code: newCode() },
        include: { course: { select: { title: true } } },
      });
    } catch (error) {
      // Unique clash on code (very unlikely) or a parallel request created it first.
      const created = await prisma.certificate.findUnique({
        where: { userId_courseId: { userId: user.id, courseId } },
        include: { course: { select: { title: true } } },
      });
      if (created) return created;
      if (attempt === 4) throw error;
    }
  }
  return null;
}

function fitSize(font: PDFFont, text: string, size: number, maxWidth: number) {
  let s = size;
  while (s > 10 && font.widthOfTextAtSize(text, s) > maxWidth) s -= 1;
  return s;
}

/** A4 landscape certificate. Put a logo at public/certificate-logo.png to show it at the top. */
export async function renderCertificatePdf(input: {
  name: string;
  courseTitle: string;
  issuedAt: Date;
  code: string;
}) {
  const issuer = process.env.CERTIFICATE_ISSUER ?? "PLM Academy";
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificate: ${input.courseTitle}`);
  pdf.setAuthor(issuer);
  const page = pdf.addPage([842, 595]);
  const { width, height } = page.getSize();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.1, 0.1, 0.1);
  const muted = rgb(0.45, 0.45, 0.45);

  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 1 });
  page.drawRectangle({ x: 32, y: 32, width: width - 64, height: height - 64, borderColor: ink, borderWidth: 2 });

  const center = (text: string, y: number, font: PDFFont, size: number, color = ink) => {
    const s = fitSize(font, text, size, width - 160);
    page.drawText(text, { x: (width - font.widthOfTextAtSize(text, s)) / 2, y, size: s, font, color });
  };

  let top = height - 110;
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "certificate-logo.png")));
    const scaled = logo.scaleToFit(180, 50);
    page.drawImage(logo, { x: (width - scaled.width) / 2, y: height - 60 - scaled.height, ...scaled });
    top = height - 140;
  } catch {
    center(issuer.toUpperCase(), height - 90, bold, 14, muted);
  }

  center("Certificate of Completion", top - 30, bold, 34);
  center("This certifies that", top - 85, regular, 14, muted);
  center(input.name, top - 135, bold, 30);
  page.drawLine({ start: { x: width / 2 - 180, y: top - 148 }, end: { x: width / 2 + 180, y: top - 148 }, thickness: 0.75, color: muted });
  center("has successfully completed the course", top - 185, regular, 14, muted);
  center(input.courseTitle, top - 225, bold, 22);

  const date = input.issuedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  page.drawText(`Issued on ${date}`, { x: 70, y: 80, size: 11, font: regular, color: ink });
  page.drawText(issuer, { x: 70, y: 64, size: 11, font: bold, color: ink });

  const codeLine = `Certificate ID: ${input.code}`;
  const verifyLine = `Verify at ${appUrl()}/verify/${input.code}`;
  page.drawText(codeLine, { x: width - 70 - regular.widthOfTextAtSize(codeLine, 11), y: 80, size: 11, font: regular, color: ink });
  page.drawText(verifyLine, { x: width - 70 - regular.widthOfTextAtSize(verifyLine, 9), y: 64, size: 9, font: regular, color: muted });

  return pdf.save();
}
