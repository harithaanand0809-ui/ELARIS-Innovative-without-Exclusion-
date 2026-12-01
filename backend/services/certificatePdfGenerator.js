const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const CERT_DIR = path.join(__dirname, '../uploads/certificates');
if (!fs.existsSync(CERT_DIR)) {
  fs.mkdirSync(CERT_DIR, { recursive: true });
}

/**
 * Generate a professional ELARIS Certificate PDF using PDFKit
 */
async function generateCertificatePdf(certData) {
  return new Promise((resolve, reject) => {
    try {
      const fileName = `${certData.certificateId || certData.id || 'certificate'}.pdf`;
      const filePath = path.join(CERT_DIR, fileName);
      const storageUrl = `/uploads/certificates/${fileName}`;

      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4', // 841.89 x 595.28 points
        margin: 0,
      });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      const width = doc.page.width;
      const height = doc.page.height;

      // Color scheme based on rank/template
      let primaryColor = '#7C18D4'; // ELARIS purple
      let secondaryColor = '#9333EA';
      let accentColor = '#D97706';

      if (certData.achievedRank === 1 || certData.templateId === 'gold_honors') {
        primaryColor = '#B45309';
        secondaryColor = '#D97706';
        accentColor = '#F59E0B';
      } else if (certData.achievedRank === 2 || certData.templateId === 'silver_honors') {
        primaryColor = '#334155';
        secondaryColor = '#475569';
        accentColor = '#94A3B8';
      } else if (certData.achievedRank === 3 || certData.templateId === 'bronze_honors') {
        primaryColor = '#78350F';
        secondaryColor = '#9A3412';
        accentColor = '#CD7F32';
      }

      // Outer ornate double border
      doc.rect(20, 20, width - 40, height - 40)
        .lineWidth(6)
        .stroke(primaryColor);

      doc.rect(28, 28, width - 56, height - 56)
        .lineWidth(1.5)
        .stroke(secondaryColor);

      // Corner ornamental corner accents
      const drawCorner = (x, y) => {
        doc.rect(x, y, 16, 16).fill(accentColor);
      };
      drawCorner(28, 28);
      drawCorner(width - 44, 28);
      drawCorner(28, height - 44);
      drawCorner(width - 44, height - 44);

      // Header: ELARIS NATIONAL ACADEMIC COUNCIL
      doc.font('Helvetica-Bold')
        .fontSize(16)
        .fillColor(primaryColor)
        .text('ELARIS NATIONAL ACADEMIC COUNCIL', 0, 52, { align: 'center', characterSpacing: 1.5 });

      doc.font('Helvetica-Oblique')
        .fontSize(9)
        .fillColor('#64748B')
        .text('Empowering Every Scholar Through Equal Academic Excellence & Inclusive Digital Learning', 0, 74, { align: 'center' });

      doc.font('Helvetica')
        .fontSize(9)
        .fillColor(primaryColor)
        .text(certData.issuingOrganization || 'ELARIS Public Classroom Academic Board', 0, 88, { align: 'center' });

      // Title Section
      doc.font('Helvetica-Bold')
        .fontSize(22)
        .fillColor(primaryColor)
        .text('CERTIFICATE OF ACADEMIC ACHIEVEMENT', 0, 114, { align: 'center', characterSpacing: 1 });

      doc.font('Helvetica-Oblique')
        .fontSize(11)
        .fillColor('#475569')
        .text('This verifiable credential is proudly awarded to', 0, 144, { align: 'center' });

      // Student Full Name
      const studentName = certData.studentNameSnapshot || certData.studentName || 'Scholar';
      doc.font('Helvetica-Bold')
        .fontSize(26)
        .fillColor('#0F172A')
        .text(studentName, 0, 168, { align: 'center', underline: true });

      // Department & Academic Details
      const studentMeta = `Student ID: ${certData.studentId || 'STU'}   |   Department: ${certData.studentDepartment || 'Computer Science and Engineering'}${certData.studentAcademicYear ? `   |   Year: ${certData.studentAcademicYear}` : ''}`;
      doc.font('Helvetica')
        .fontSize(10)
        .fillColor('#64748B')
        .text(studentMeta, 0, 204, { align: 'center' });

      // Achievement Title
      doc.font('Helvetica-Oblique')
        .fontSize(11)
        .fillColor('#475569')
        .text('for exceptional performance, dedication, and successful completion of', 0, 226, { align: 'center' });

      doc.font('Helvetica-Bold')
        .fontSize(17)
        .fillColor(primaryColor)
        .text(certData.achievementTitle || certData.title || certData.courseTitle || 'Academic Curriculum', 0, 246, { align: 'center' });

      // Performance Row: Rank, Score, Grade
      let performanceText = '';
      if (certData.achievedRank) {
        performanceText += `Cohort Rank: #${certData.achievedRank}    `;
      }
      if (certData.finalMarks !== null && certData.finalMarks !== undefined) {
        performanceText += `Final Score: ${certData.finalMarks}${certData.maximumMarks ? ` / ${certData.maximumMarks}` : '%'}`;
        if (certData.maximumMarks) {
          performanceText += ` (${Math.round((certData.finalMarks / certData.maximumMarks) * 100)}%)    `;
        }
      }
      if (certData.grade) {
        performanceText += `Grade: ${certData.grade}`;
      }

      if (performanceText) {
        doc.font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#065F46')
          .text(performanceText.trim(), 0, 274, { align: 'center' });
      }

      // Verified Skills
      if (certData.skillsVerified && certData.skillsVerified.length > 0) {
        const skills = Array.isArray(certData.skillsVerified)
          ? certData.skillsVerified.join('  •  ')
          : certData.skillsVerified;
        doc.font('Helvetica')
          .fontSize(9)
          .fillColor('#475569')
          .text(`Verified Competencies: ${skills}`, 60, 298, { align: 'center', width: width - 120 });
      }

      // Footer - Signatures, Seal, QR Code
      const footerY = height - 130;

      // Signatory Left
      doc.moveTo(70, footerY + 40).lineTo(230, footerY + 40).stroke('#94A3B8');
      doc.font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#1E293B')
        .text(certData.issuingAuthority || 'Prof. Dr. R. Sundaram', 70, footerY + 46, { width: 160, align: 'center' });
      doc.font('Helvetica')
        .fontSize(8)
        .fillColor('#64748B')
        .text(certData.issuedBy || 'Dean of Academic Affairs', 70, footerY + 58, { width: 160, align: 'center' });

      // Seal Middle
      doc.circle(width / 2, footerY + 36, 32)
        .lineWidth(2)
        .stroke(accentColor);
      doc.font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(primaryColor)
        .text('ELARIS', width / 2 - 30, footerY + 22, { width: 60, align: 'center' });
      doc.font('Helvetica')
        .fontSize(7)
        .fillColor('#92400E')
        .text('OFFICIAL SEAL\n★ VERIFIED ★', width / 2 - 30, footerY + 32, { width: 60, align: 'center' });

      // QR Code & Verification Right
      const rightX = width - 240;
      doc.rect(rightX, footerY + 4, 180, 70)
        .fillAndStroke('#F8FAFC', '#E2E8F0');

      doc.font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(primaryColor)
        .text('QR VERIFICATION REGISTRY', rightX + 10, footerY + 10);

      doc.font('Helvetica')
        .fontSize(7.5)
        .fillColor('#0F172A')
        .text(`ID: ${certData.certificateId || certData.id}`, rightX + 10, footerY + 24);

      doc.font('Helvetica')
        .fontSize(7.5)
        .fillColor('#475569')
        .text(`Issued: ${certData.issuedAt ? new Date(certData.issuedAt).toISOString().split('T')[0] : (certData.issueDate || '2026-11-25')}`, rightX + 10, footerY + 36);

      doc.font('Helvetica-Oblique')
        .fontSize(6.5)
        .fillColor('#7C18D4')
        .text(`Token: ${(certData.verificationToken || 'ELARIS-SHA256').slice(0, 24)}...`, rightX + 10, footerY + 48);

      // Bottom Security String
      doc.font('Helvetica')
        .fontSize(7)
        .fillColor('#94A3B8')
        .text(`Cryptographic Ledger Registry  •  Verification URL: /verify-certificate/${certData.certificateId || certData.id}  •  Tamper-Proof National Academic Ledger`, 0, height - 34, { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve({
          filePath,
          storageUrl,
          fileName,
        });
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateCertificatePdf,
};
