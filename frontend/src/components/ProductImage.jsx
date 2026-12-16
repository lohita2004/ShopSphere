import { useState } from 'react';

const FALLBACK_IMAGE =
  'https://placehold.co/400x400/f1f5f9/334155?text=ShopSphere';

function ProductImage({ src, alt, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const displaySrc = !src || failedSrc === src ? FALLBACK_IMAGE : src;

  return (
    <img
      className={className}
      src={displaySrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (src && failedSrc !== src) {
          setFailedSrc(src);
        }
      }}
    />
  );
}

export default ProductImage;
