import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ResilientImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({ src, alt, className = '', fallbackSrc }) => {
  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const label = alt.toLowerCase();
  const categoryFallback = label.includes('fashion') || label.includes('clothing')
    ? 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85'
    : label.includes('electronic') || label.includes('phone') || label.includes('laptop')
      ? 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=85'
      : label.includes('grocery') || label.includes('food') || label.includes('fruit')
        ? 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85'
        : label.includes('home') || label.includes('kitchen') || label.includes('furniture')
          ? 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85'
          : 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85';
  const placeholder = fallbackSrc || categoryFallback;

  if ((!src || failed) && !fallbackFailed) {
    return (
      <img
        src={placeholder}
        alt={alt}
        loading="lazy"
        onError={() => setFallbackFailed(true)}
        className={className}
      />
    );
  }

  if (!src || failed || fallbackFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-surface-container text-on-surface-variant ${className}`}
        aria-label={alt}
      >
        <Package className="w-8 h-8 opacity-40 mb-1" />
        <span className="text-[11px] font-medium px-2 text-center line-clamp-1 opacity-60">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
