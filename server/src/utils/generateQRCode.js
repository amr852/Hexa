import QRCode from 'qrcode';

/**
 * Generate a QR code image as a buffer
 * @param {string} data - The data to encode in the QR code
 * @param {object} options - QR code options
 * @returns {Promise<Buffer>} - QR code image buffer
 */
export const generateQRCode = async (data, options = {}) => {
  try {
    const defaultOptions = {
      errorCorrectionLevel: 'M',
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      width: 300
    };

    const qrOptions = { ...defaultOptions, ...options };
    const qrCodeBuffer = await QRCode.toBuffer(data, qrOptions);
    return qrCodeBuffer;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
};

