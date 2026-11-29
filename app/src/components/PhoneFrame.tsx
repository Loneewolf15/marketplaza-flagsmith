import React from 'react';

interface PhoneFrameProps {
  children: React.ReactNode;
  currency?: string;
  isDark?: boolean;
  viewMode?: 'web' | 'mobile';
  onToggleViewMode?: (mode: 'web' | 'mobile') => void;
}

/**
 * Production Web & Mobile App Shell
 * Provides a 100% screen-responsive layout:
 * - Full-width, edge-to-edge responsive web application on desktop, tablets, and large displays.
 * - Fluid native touch experience on mobile viewports.
 * - Absolutely zero artificial phone bezels or device frames on desktop.
 */
export function PhoneFrame({ 
  children, 
  isDark = true
}: PhoneFrameProps) {
  return (
    <div 
      id="marketplaza-app-root" 
      className="w-full h-full min-h-[100dvh] flex flex-col font-sans antialiased overflow-x-hidden select-none bg-[#0B0B0E] text-white"
    >
      <div 
        id="app-content-shell" 
        className="w-full h-full min-h-[100dvh] flex-1 flex flex-col overflow-x-hidden relative bg-[#0B0B0E] text-white transition-colors duration-300"
      >
        <div id="app-viewport-inner" className="flex-1 flex flex-col relative w-full h-full bg-[#0B0B0E]">
          {children}
        </div>
      </div>
    </div>
  );
}
