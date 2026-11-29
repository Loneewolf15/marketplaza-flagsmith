import React from 'react';

export interface VariantBadgesProps {
  selectedSize?: string;
  selectedColor?: string;
  selectedVariants?: Record<string, string>;
  className?: string;
  badgeClassName?: string;
  size?: 'xs' | 'sm' | 'md';
}

export const VariantBadges: React.FC<VariantBadgesProps> = ({
  selectedSize,
  selectedColor,
  selectedVariants,
  className = '',
  badgeClassName = '',
  size = 'xs'
}) => {
  const options: string[] = [];

  if (selectedSize && selectedSize.trim()) {
    options.push(`Size: ${selectedSize.trim()}`);
  }

  if (selectedColor && selectedColor.trim()) {
    options.push(`Color: ${selectedColor.trim()}`);
  }

  if (selectedVariants && typeof selectedVariants === 'object') {
    Object.entries(selectedVariants).forEach(([key, val]) => {
      if (val && String(val).trim()) {
        options.push(`${key}: ${String(val).trim()}`);
      }
    });
  }

  if (options.length === 0) {
    return null;
  }

  const sizeClasses = {
    xs: 'text-[9px] px-1.5 py-0.5 rounded',
    sm: 'text-[10px] px-2 py-0.5 rounded-md',
    md: 'text-[11px] px-2.5 py-1 rounded-lg'
  }[size];

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {options.map((opt, idx) => (
        <span
          key={idx}
          className={`inline-flex items-center font-extrabold tracking-tight text-[#FF6B00] dark:text-orange-400 border border-[#FF6B00]/40 dark:border-orange-500/50 bg-transparent ${sizeClasses} ${badgeClassName}`}
        >
          {opt}
        </span>
      ))}
    </div>
  );
};

export default VariantBadges;
