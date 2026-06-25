import QRCode from 'qrcode';

export const generateQRCode = async (text: string, width: number = 400): Promise<string> => {
  try {
    const qrDataUrl = await QRCode.toDataURL(text, {
      width,
      margin: 2,
      color: {
        dark: '#1e40af',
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
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://scan-asset-wise.lovable.app';
  return `${origin}/asset/${uid}`;
};
