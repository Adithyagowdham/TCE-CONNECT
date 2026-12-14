import { useState } from 'react';

export function TceLogo({ size = 44 }: { size?: number }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className="tce-logo-fallback"
        style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.32)) }}
        title="Thiagarajar College of Engineering"
      >
        TCE
      </div>
    );
  }

  return (
    <img
      src="/assets/tce-logo.png"
      alt="Thiagarajar College of Engineering Logo"
      className="tce-logo-img"
      style={{ width: size, height: size }}
      onError={() => setImgError(true)}
    />
  );
}
