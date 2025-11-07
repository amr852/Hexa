import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

/**
 * Generates a personalized PDF certificate of attendance.
 * @param {string} attendeeName - The full name of the attendee.
 * @param {string} workshopTitle - The title of the workshop.
 * @param {Date} completionDate - The date the workshop was completed.
 * @returns {Promise<Uint8Array>} - A promise that resolves with the PDF bytes.
 */
export const generateCertificatePdf = async (attendeeName, workshopTitle, completionDate) => {
  // Create a new PDF document
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([792, 612]); // Standard US Letter landscape
  const { width, height } = page.getSize();

  // Load fonts
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // Draw border
  page.drawRectangle({
    x: 20,
    y: 20,
    width: width - 40,
    height: height - 40,
    borderColor: rgb(0.1, 0.5, 0.8),
    borderWidth: 3,
  });

  // Draw content
  const drawText = (text, font, size, y, color = rgb(0, 0, 0)) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (width - textWidth) / 2,
      y,
      font,
      size,
      color,
    });
  };

  drawText('Certificate of Attendance', helveticaBold, 48, height - 100, rgb(0.1, 0.5, 0.8));
  drawText('This is to certify that', helvetica, 24, height - 180);
  
  // Attendee Name
  drawText(attendeeName, timesRomanItalic, 40, height - 250, rgb(0.8, 0.6, 0.2));

  drawText('has successfully completed the workshop', helvetica, 24, height - 320);
  
  // Workshop Title
  drawText(workshopTitle, helveticaBold, 32, height - 380);

  // Date and Signature
  const formattedDate = completionDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  drawText(`Completed on: ${formattedDate}`, helvetica, 18, 100);
  drawText('GUC Portal Team', helvetica, 20, 60);

  // Save the PDF to bytes
  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};