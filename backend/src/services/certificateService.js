import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

/**
 * Generates an in-memory vector PDF certificate using PDFKit with embedded QR code.
 * 
 * @param {Object} data - { studentName, courseTitle, certificateCode, completionDate }
 * @returns {Promise<Buffer>} PDF Buffer
 */
export async function generateCertificatePDF({ studentName, courseTitle, certificateCode, completionDate }) {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margin: 40
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Outer Decorative Border
      doc.lineWidth(4)
         .strokeColor('#4f46e5')
         .rect(20, 20, doc.page.width - 40, doc.page.height - 40)
         .stroke();

      // Inner Subtle Border
      doc.lineWidth(1)
         .strokeColor('#e2e8f0')
         .rect(26, 26, doc.page.width - 52, doc.page.height - 52)
         .stroke();

      // Header Brand
      doc.moveDown(1.5);
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .fillColor('#6366f1')
         .text('CODELEARN VERIFIED CERTIFICATION', { align: 'center', characterSpacing: 2 });

      doc.moveDown(0.5);
      doc.fontSize(28)
         .font('Helvetica-Bold')
         .fillColor('#0f172a')
         .text('CERTIFICATE OF COMPLETION', { align: 'center' });

      doc.moveDown(0.8);
      doc.fontSize(12)
         .font('Helvetica')
         .fillColor('#64748b')
         .text('This is proudly presented to', { align: 'center' });

      // Student Name
      doc.moveDown(0.5);
      doc.fontSize(26)
         .font('Helvetica-Bold')
         .fillColor('#4f46e5')
         .text(studentName, { align: 'center', underline: false });

      // Description text
      doc.moveDown(0.8);
      doc.fontSize(12)
         .font('Helvetica')
         .fillColor('#334155')
         .text('for successfully completing all curriculum modules, exercises, and the final assessment for:', { align: 'center' });

      // Course Title
      doc.moveDown(0.5);
      doc.fontSize(20)
         .font('Helvetica-Bold')
         .fillColor('#0f172a')
         .text(courseTitle, { align: 'center' });

      // Date & Verification details
      doc.moveDown(1.5);
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#64748b')
         .text(`Issued On: ${completionDate}   |   Credential ID: ${certificateCode}`, { align: 'center' });

      // Generate QR Code Buffer linking to public verification endpoint
      const verifyUrl = `${process.env.VERIFY_BASE_URL || 'http://localhost:5173/verify'}/${certificateCode}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 90 });
      const qrImageBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

      // Place QR Code in bottom center-left
      doc.image(qrImageBuffer, doc.page.width / 2 - 45, doc.page.height - 150, { width: 90, height: 90 });

      doc.fontSize(8)
         .fillColor('#94a3b8')
         .text('Scan QR to verify credential authenticity on public registry', doc.page.width / 2 - 150, doc.page.height - 55, { width: 300, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
