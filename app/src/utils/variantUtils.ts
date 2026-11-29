export interface ColorSwatch {
  bg: string;
  border?: string;
  isLight?: boolean;
}

export const COLOR_SWATCH_MAP: Record<string, ColorSwatch> = {
  'black': { bg: '#18181B' },
  'jet black': { bg: '#0A0A0A' },
  'matte black': { bg: '#262626' },
  'white': { bg: '#FFFFFF', border: '#E4E4E7', isLight: true },
  'pure white': { bg: '#FFFFFF', border: '#E4E4E7', isLight: true },
  'off white': { bg: '#FAF9F6', border: '#E4E4E7', isLight: true },
  'cream': { bg: '#FFFDD0', border: '#E4DFD1', isLight: true },
  'beige': { bg: '#E6D7C3', border: '#D4C4AE', isLight: true },
  'khaki': { bg: '#C3B091', isLight: true },
  'tan': { bg: '#D2B48C' },
  'brown': { bg: '#78350F' },
  'dark brown': { bg: '#451A03' },
  'chocolate': { bg: '#3E2723' },
  'navy': { bg: '#1E3A8A' },
  'navy blue': { bg: '#1E3A8A' },
  'dark blue': { bg: '#172554' },
  'blue': { bg: '#2563EB' },
  'royal blue': { bg: '#1D4ED8' },
  'sky blue': { bg: '#38BDF8', isLight: true },
  'light blue': { bg: '#7DD3FC', isLight: true },
  'red': { bg: '#DC2626' },
  'wine': { bg: '#881337' },
  'burgundy': { bg: '#800020' },
  'maroon': { bg: '#7F1D1D' },
  'green': { bg: '#16A34A' },
  'dark green': { bg: '#14532D' },
  'army green': { bg: '#3F4E2D' },
  'olive': { bg: '#556B2F' },
  'emerald': { bg: '#059669' },
  'mint': { bg: '#6EE7B7', isLight: true },
  'yellow': { bg: '#EAB308', isLight: true },
  'mustard': { bg: '#CA8A04' },
  'gold': { bg: '#D97706' },
  'amber': { bg: '#F59E0B' },
  'orange': { bg: '#FF6B00' },
  'coral': { bg: '#FB7185' },
  'pink': { bg: '#EC4899' },
  'rose': { bg: '#F43F5E' },
  'purple': { bg: '#9333EA' },
  'violet': { bg: '#7C3AED' },
  'lavender': { bg: '#C084FC', isLight: true },
  'grey': { bg: '#6B7280' },
  'gray': { bg: '#6B7280' },
  'dark grey': { bg: '#374151' },
  'dark gray': { bg: '#374151' },
  'light grey': { bg: '#E5E7EB', border: '#D1D5DB', isLight: true },
  'light gray': { bg: '#E5E7EB', border: '#D1D5DB', isLight: true },
  'silver': { bg: '#9CA3AF', isLight: true },
  'space gray': { bg: '#4B5563' },
  'space grey': { bg: '#4B5563' },
  'midnight': { bg: '#0F172A' },
  'starlight': { bg: '#FAF5EF', border: '#E4DFD7', isLight: true },
  'graphite': { bg: '#374151' },
  'natural titanium': { bg: '#A8A29E' },
  'black titanium': { bg: '#292524' },
  'white titanium': { bg: '#F5F5F4', border: '#E7E5E4', isLight: true },
  'desert titanium': { bg: '#D7C4B7', isLight: true },
};

export function getColorSwatch(colorName: string): ColorSwatch {
  const clean = colorName.trim().toLowerCase();
  if (COLOR_SWATCH_MAP[clean]) {
    return COLOR_SWATCH_MAP[clean];
  }
  for (const [key, val] of Object.entries(COLOR_SWATCH_MAP)) {
    if (clean.includes(key)) {
      return val;
    }
  }
  return { bg: '#FF6B00' };
}
