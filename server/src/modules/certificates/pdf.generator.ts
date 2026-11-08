import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { config } from '../../config/env';

export interface CertificatePdfData {
  serialNumber: string;
  studentId: string;
  studentNameAr: string;
  studentNameEn: string;
  nationalId: string;
  facultyAr: string;
  departmentAr: string;
  branchAr: string;
  graduationYear: number;
  graduationRound: string;
  gradeEquivalent: string;
  cumulativeGpa?: number;
  issueDate: Date;
  certificateType: string;
  certificateTitleAr: string;
  certificateTitleEn: string;
  qrCodeDataUrl: string;
  verificationUrl: string;
  tamperProofHash: string;
  issuedByName: string;
}

// Clean helper to ensure WinAnsi safe text
function toSafeWinAnsi(input: string, fallback = ''): string {
  if (!input) return fallback;
  // Replace common Arabic departmental names with standard English translations
  let text = input;
  if (text.includes('نظم المعلومات')) text = 'Management Information Systems (MIS)';
  else if (text.includes('إدارة الأعمال')) text = 'Business Administration (General)';
  else if (text.includes('المحاسبة')) text = 'Accounting & Auditing';
  else if (text.includes('العلوم الإدارية')) text = 'Faculty of Management Sciences';
  else if (text.includes('ممتاز')) text = 'Excellent with Honors';
  else if (text.includes('جيد جداً') || text.includes('جيد جدا')) text = 'Very Good with Honors';
  else if (text.includes('جيد')) text = 'Good';
  else if (text.includes('المعادي')) text = 'Main Campus - Maadi, Cairo';
  else if (text.includes('مايو') || text.toLowerCase() === 'may') text = 'May Session';
  else if (text.includes('سبتمبر') || text.toLowerCase() === 'september') text = 'September Session';

  // Strip any remaining non-WinAnsi / non-ASCII characters to guarantee no PDF encoding crashes
  const sanitized = text.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  return sanitized || fallback;
}

export async function generateCertificatePdf(data: CertificatePdfData): Promise<{ filePath: string; relativeUrl: string }> {
  const certsDir = path.resolve(config.uploadDir, 'certificates');
  if (!fs.existsSync(certsDir)) {
    fs.mkdirSync(certsDir, { recursive: true });
  }

  const fileName = `CERT-${data.serialNumber.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`;
  const filePath = path.join(certsDir, fileName);

  // Create a new PDF document in A4 Landscape (842 x 595 pt)
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]);
  const { width, height } = page.getSize();

  // Load standard fonts
  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontTimesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontTimesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  // Embed QR code image from Data URL
  const qrImageBase64 = data.qrCodeDataUrl.replace(/^data:image\/png;base64,/, '');
  const qrImageBytes = Buffer.from(qrImageBase64, 'base64');
  const qrImage = await pdfDoc.embedPng(qrImageBytes);

  // Palette colors
  const navy = rgb(24 / 255, 49 / 255, 83 / 255);       // #183153
  const darkNavy = rgb(0 / 255, 28 / 255, 60 / 255);    // #001c3c
  const gold = rgb(180 / 255, 140 / 255, 54 / 255);      // #B48C36
  const slate = rgb(71 / 255, 85 / 255, 105 / 255);     // #475569
  const lightBg = rgb(248 / 255, 250 / 255, 252 / 255); // #F8FAFC
  const borderLight = rgb(226 / 255, 232 / 255, 240 / 255);

  // Background subtle fill
  page.drawRectangle({
    x: 10,
    y: 10,
    width: width - 20,
    height: height - 20,
    color: lightBg,
  });

  // Outer decorative navy border
  page.drawRectangle({
    x: 20,
    y: 20,
    width: width - 40,
    height: height - 40,
    borderColor: navy,
    borderWidth: 3,
  });

  // Inner gold border
  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: gold,
    borderWidth: 1.5,
  });

  // Top Header: Academy Identity
  const headerEn = 'ARAB REPUBLIC OF EGYPT';
  const subHeaderEn = 'SADAT ACADEMY FOR MANAGEMENT SCIENCES';
  const directorateEn = 'General Directorate of Graduates Affairs & Academic Certification';

  page.drawText(headerEn, {
    x: (width - fontHelveticaBold.widthOfTextAtSize(headerEn, 11)) / 2,
    y: height - 55,
    size: 11,
    font: fontHelveticaBold,
    color: slate,
  });

  page.drawText(subHeaderEn, {
    x: (width - fontTimesRomanBold.widthOfTextAtSize(subHeaderEn, 18)) / 2,
    y: height - 78,
    size: 18,
    font: fontTimesRomanBold,
    color: darkNavy,
  });

  page.drawText(directorateEn, {
    x: (width - fontHelvetica.widthOfTextAtSize(directorateEn, 10)) / 2,
    y: height - 94,
    size: 10,
    font: fontHelvetica,
    color: gold,
  });

  // Certificate Title
  const titleText = toSafeWinAnsi(data.certificateTitleEn, 'OFFICIAL BACHELOR GRADUATION CERTIFICATE');
  page.drawText(titleText, {
    x: (width - fontTimesRomanBold.widthOfTextAtSize(titleText, 20)) / 2,
    y: height - 132,
    size: 20,
    font: fontTimesRomanBold,
    color: navy,
  });

  // Decorative gold underline
  page.drawLine({
    start: { x: width / 2 - 180, y: height - 142 },
    end: { x: width / 2 + 180, y: height - 142 },
    thickness: 1.5,
    color: gold,
  });

  // Formal Certification Statement
  const certifyPreamble = 'This is to officially certify that the Academy Academic Council has conferred upon:';
  page.drawText(certifyPreamble, {
    x: (width - fontTimesRoman.widthOfTextAtSize(certifyPreamble, 13)) / 2,
    y: height - 175,
    size: 13,
    font: fontTimesRoman,
    color: slate,
  });

  // Graduate Name in English
  const graduateName = toSafeWinAnsi(data.studentNameEn, 'GRADUATE NAME').toUpperCase();
  page.drawText(graduateName, {
    x: (width - fontTimesRomanBold.widthOfTextAtSize(graduateName, 19)) / 2,
    y: height - 208,
    size: 19,
    font: fontTimesRomanBold,
    color: darkNavy,
  });

  // Academic details
  const leftMargin = 120;
  let currentY = height - 250;
  const lineSpacing = 23;

  const academicItems = [
    { label: 'Student ID:', value: toSafeWinAnsi(data.studentId) },
    { label: 'National ID:', value: toSafeWinAnsi(data.nationalId) },
    { label: 'Degree Awarded:', value: 'Bachelor Degree in Management Sciences (B.Sc.)' },
    { label: 'Department / Major:', value: toSafeWinAnsi(data.departmentAr, 'Management Sciences') },
    { label: 'Graduation Session:', value: `${toSafeWinAnsi(data.graduationRound, 'Session')} ${data.graduationYear}` },
    { label: 'Academic Standing:', value: `${toSafeWinAnsi(data.gradeEquivalent, 'Good')} ${data.cumulativeGpa ? `(GPA: ${data.cumulativeGpa})` : ''}` },
    { label: 'Campus / Branch:', value: toSafeWinAnsi(data.branchAr, 'Main Campus - Maadi') },
  ];

  academicItems.forEach((item) => {
    page.drawText(item.label, {
      x: leftMargin,
      y: currentY,
      size: 10.5,
      font: fontHelveticaBold,
      color: navy,
    });
    page.drawText(item.value, {
      x: leftMargin + 170,
      y: currentY,
      size: 10.5,
      font: fontHelvetica,
      color: darkNavy,
    });
    currentY -= lineSpacing;
  });

  // QR Code on right side
  page.drawImage(qrImage, {
    x: width - 215,
    y: height - 285,
    width: 125,
    height: 125,
  });

  page.drawText('Scan to Verify Authenticity', {
    x: width - 210,
    y: height - 300,
    size: 8,
    font: fontHelveticaBold,
    color: slate,
  });

  page.drawText(`Serial: ${data.serialNumber}`, {
    x: width - 218,
    y: height - 312,
    size: 7.5,
    font: fontHelvetica,
    color: darkNavy,
  });

  // Bottom Security & Tamper Proof Integrity Block
  const bottomBoxY = 82;
  page.drawRectangle({
    x: 45,
    y: bottomBoxY,
    width: width - 90,
    height: 38,
    color: rgb(241 / 255, 245 / 255, 249 / 255),
    borderColor: borderLight,
    borderWidth: 1,
  });

  page.drawText(`Digital Security Hash (SHA-256): ${data.tamperProofHash.slice(0, 48)}...`, {
    x: 55,
    y: bottomBoxY + 22,
    size: 8,
    font: fontHelvetica,
    color: slate,
  });

  page.drawText(`Official Verification Portal: ${data.verificationUrl}`, {
    x: 55,
    y: bottomBoxY + 8,
    size: 8,
    font: fontHelveticaBold,
    color: navy,
  });

  // Signatures Row at the bottom
  const sigY = 46;
  // Left: Registrar / Graduates Affairs
  page.drawText('Director of Graduates Affairs', {
    x: 70,
    y: sigY + 12,
    size: 9.5,
    font: fontHelveticaBold,
    color: navy,
  });
  page.drawText(toSafeWinAnsi(data.issuedByName, 'General Administration'), {
    x: 70,
    y: sigY,
    size: 8.5,
    font: fontHelvetica,
    color: slate,
  });

  // Center: Official Academy Seal Stamp representation
  const sealText = '[ OFFICIAL ACADEMY EMBOSSED SEAL ]';
  page.drawText(sealText, {
    x: (width - fontTimesRomanBold.widthOfTextAtSize(sealText, 10)) / 2,
    y: sigY + 6,
    size: 10,
    font: fontTimesRomanBold,
    color: gold,
  });

  // Right: Dean of Faculty & Academy President
  page.drawText('Dean of Faculty / Academy President', {
    x: width - 260,
    y: sigY + 12,
    size: 9.5,
    font: fontHelveticaBold,
    color: navy,
  });
  page.drawText('Prof. Dr. President of Sadat Academy', {
    x: width - 260,
    y: sigY,
    size: 8.5,
    font: fontHelvetica,
    color: slate,
  });

  // Save the PDF
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(filePath, pdfBytes);

  return {
    filePath,
    relativeUrl: `/uploads/certificates/${fileName}`,
  };
}
