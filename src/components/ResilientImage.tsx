import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackVariant?: 'hero' | 'avatar';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackVariant = 'hero',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    if (fallbackVariant === 'avatar') {
      return (
        <div
          role="img"
          aria-label={alt || '배움터 톡 상담 멘토'}
          className={`${className} bg-light-surface-variant text-light-primary flex items-center justify-center`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            school
          </span>
        </div>
      );
    }

    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-light-surface-variant via-light-surface-container-low to-light-surface-container flex flex-col items-center justify-center p-6 text-center gap-3`}
      >
        <span className="w-14 h-14 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            menu_book
          </span>
        </span>
        <span className="font-title text-title-md text-light-on-surface">
          나만의 학습 상담 공간
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
