import React from 'react';
import { getResponsiveImageProps } from '../utils/responsiveImages';

interface BookCoverImageProps {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

export const BookCoverImage: React.FC<BookCoverImageProps> = ({
  src,
  alt,
  sizes = '(max-width: 640px) 65vw, (max-width: 1024px) 33vw, 260px',
  priority = false,
  className = '',
  imgClassName = '',
}) => {
  const fallbackSrc = src || '/assets/images/logo.png';
  const responsive = getResponsiveImageProps(fallbackSrc, sizes);

  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden bg-brand-paperDim dark:bg-brand-ink select-none ${className}`}
    >
      {/* Sutil vinco lateral de lombada de livro impresso */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-black/25 via-white/15 to-transparent"
      />
      {responsive.webpSrcSet ? (
        <picture>
          <source type="image/webp" srcSet={responsive.webpSrcSet} sizes={responsive.sizes} />
          <img
            src={responsive.src}
            alt={alt}
            width={responsive.width}
            height={responsive.height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding={priority ? 'sync' : 'async'}
            className={`w-full h-full object-cover ${imgClassName}`}
          />
        </picture>
      ) : (
        <img
          src={responsive.src}
          alt={alt}
          width={responsive.width}
          height={responsive.height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
};
