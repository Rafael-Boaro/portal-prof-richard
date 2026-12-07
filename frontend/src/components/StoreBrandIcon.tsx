import React from 'react';
import { BookMarked, BookOpen, Library, ShoppingBag, Store } from 'lucide-react';
import type { StoreVisualKind } from '../utils/bookStore';

interface StoreBrandIconProps {
  kind: StoreVisualKind;
  isPrimary?: boolean;
  className?: string;
}

export const StoreBrandIcon: React.FC<StoreBrandIconProps> = ({
  kind,
  isPrimary = false,
  className = 'w-9 h-9',
}) => {
  const baseBox = isPrimary
    ? 'bg-brand-navy text-brand-goldBright border-brand-navy/20'
    : 'bg-brand-paperDim dark:bg-brand-navy text-brand-navy dark:text-brand-goldBright border-brand-border dark:border-[#2C4568]';

  if (kind === 'amazon') {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-xl border flex flex-col items-center justify-center shrink-0 font-sans font-extrabold leading-none select-none ${baseBox}`}
      >
        <span className="text-sm tracking-tight">a</span>
        <svg viewBox="0 0 28 7" className="w-4 h-1.5 -mt-0.5" fill="none">
          <path
            d="M2 2.2C8.2 6.2 19.5 6.2 25.5 2.2M22.8 1.4L26 2.1L24.3 5.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  const Icon =
    kind === 'mercadolivre'
      ? ShoppingBag
      : kind === 'clubedeautores'
        ? BookMarked
        : kind === 'estantevirtual'
          ? Library
          : kind === 'ebook'
            ? BookOpen
            : Store;

  return (
    <span
      aria-hidden="true"
      className={`${className} rounded-xl border flex items-center justify-center shrink-0 ${baseBox}`}
    >
      <Icon className="w-4 h-4" />
    </span>
  );
};
