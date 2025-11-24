import QRCode from 'qrcode';

export const generateQRCode = async (text: string, width: number = 400): Promise<string> => {
  try {
    const qrDataUrl = await QRCode.toDataURL(text, {
      width,
      margin: 2,
      color: {
        dark: '#1e40af', // primary color
        light: '#ffffff',
      },
    });
    return qrDataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw error;
  }
};

export const generateAssetUrl = (uid: string): string => {
  return `https://scan-asset-wise.lovable.app/asset/${uid}`;
};
