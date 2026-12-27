import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export default function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full bg-gradient-to-br from-[#F3F1EC] via-[#E5ECE1] to-[#EFE7DD] flex flex-col items-center justify-center gap-2 p-6 text-center"
        role="img"
        aria-label={alt}
      >
        <Coffee size={24} className="text-[#3F5E3A]" strokeWidth={1.6} />
        <span className="font-serif text-sm font-medium text-[#1F1A17] max-w-[20ch]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
