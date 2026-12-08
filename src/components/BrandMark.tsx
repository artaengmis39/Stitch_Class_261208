import type { MouseEvent } from 'react';

interface BrandMarkProps {
  size?: 'md' | 'lg';
  onClick?: () => void;
}

export function BrandMark({ size = 'md', onClick }: BrandMarkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <a
      href="#landing"
      onClick={handleClick}
      className="flex items-center gap-gutter-sm text-light-on-surface hover:opacity-85 transition-opacity duration-state-change whitespace-nowrap shrink-0"
    >
      <span
        className={`${
          size === 'lg' ? 'w-10 h-10' : 'w-9 h-9'
        } rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center shrink-0`}
      >
        <span
          className={`material-symbols-outlined ${
            size === 'lg' ? 'text-title-lg' : 'text-title-md'
          }`}
          aria-hidden="true"
        >
          menu_book
        </span>
      </span>
      <span
        className={`font-title ${
          size === 'lg' ? 'text-title-lg' : 'text-title-md'
        } text-light-on-surface`}
      >
        배움터 톡
      </span>
    </a>
  );
}
