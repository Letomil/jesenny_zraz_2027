import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrImage({ text, size = 160 }: { text: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size * 2, margin: 1, errorCorrectionLevel: 'M' }).then(setSrc);
  }, [text, size]);
  return src ? <img src={src} width={size} height={size} alt="QR kód" className="qr" /> : <div style={{ width: size, height: size }} />;
}
