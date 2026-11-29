import React from 'react';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo.png';

export const GENESIS_MEMBER_SELLER_IDS = new Set([
  's1', 's0', 's3', 's8', 's-ariaria-1'
]);

export const GENESIS_MEMBER_SELLER_NAMES = new Set([
  'Amina Textiles & Co.',
  'Peak Kicks Store',
  'Mama Kelechi Cosmetics',
  'Alaba Tech Pioneer',
  'Aba Footwear Master',
  'Arewa Grain Merchants',
  'Ijebu Processing Hub',
  'Sunshine Poultry Farms',
  'Amina Couture & Ankara'
]);

export function isGenesisMemberSeller(sellerId?: string, sellerName?: string, isGenesisProp?: boolean): boolean {
  if (isGenesisProp === true) return true;
  if (sellerId && GENESIS_MEMBER_SELLER_IDS.has(sellerId)) return true;
  if (sellerName && GENESIS_MEMBER_SELLER_NAMES.has(sellerName)) return true;
  return false;
}

interface GenesisShieldBadgeProps {
  sellerId?: string;
  sellerName?: string;
  isGenesisMember?: boolean;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const GenesisShieldBadge: React.FC<GenesisShieldBadgeProps> = ({
  sellerId,
  sellerName,
  isGenesisMember,
  className,
  size = 'sm'
}) => {
  if (!isGenesisMemberSeller(sellerId, sellerName, isGenesisMember)) {
    return null;
  }

  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const finalClass = className || sizeClasses[size];

  return (
    <img 
      src={shieldLogoImg} 
      alt="Verified Merchant" 
      title="Verified Merchant"
      referrerPolicy="no-referrer"
      className={`inline-block object-cover rounded-full border border-amber-400/80 shadow-xs shrink-0 select-none align-middle ${finalClass}`}
    />
  );
};
