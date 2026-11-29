import React, { useRef, useState } from 'react';
import { Upload, X, Camera, Image as ImageIcon, ArrowLeft, ArrowRight, RefreshCw, Check, Sparkles, Trash2 } from 'lucide-react';
import { MarketplazaWatermark } from './MarketplazaWatermark';
import { compressImage } from '../utils/imageCompressor';

export interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  coverIndex?: number;
  onSelectCover?: (index: number) => void;
  maxImages?: number;
  label?: string;
  description?: string;
  required?: boolean;
  theme?: 'light' | 'dark';
  aspectRatio?: 'square' | 'video' | 'auto';
  presets?: { url: string; label: string }[];
  className?: string;
}

export function ImageUploader({
  images = [],
  onChange,
  coverIndex,
  onSelectCover,
  maxImages = 5,
  label,
  description,
  required = false,
  theme = 'light',
  aspectRatio = 'square',
  presets,
  className = ''
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);

  const isDark = theme === 'dark';
  const effectiveCoverIndex = coverIndex !== undefined ? coverIndex : 0;

  const handleSetCover = (index: number) => {
    if (onSelectCover) {
      onSelectCover(index);
    } else {
      if (index === 0 || index >= images.length) return;
      const newImages = [images[index], ...images.filter((_, i) => i !== index)];
      onChange(newImages);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (!files.length) return;

    let selectedFiles: File[];
    if (maxImages === 1) {
      selectedFiles = [files[0]];
    } else {
      const remainingSlots = Math.max(0, maxImages - images.length);
      selectedFiles = files.slice(0, remainingSlots);
    }
    if (!selectedFiles.length) return;

    Promise.all(selectedFiles.map(file => compressImage(file, 1280, 0.82))).then(newBase64Images => {
      const validImages = newBase64Images.filter(Boolean);
      if (maxImages === 1) {
        onChange(validImages.slice(0, 1));
      } else {
        onChange([...images, ...validImages]);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    });
  };

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    onChange(updated);
    if (onSelectCover && coverIndex !== undefined) {
      if (coverIndex === index) {
        onSelectCover(0);
      } else if (coverIndex > index) {
        onSelectCover(coverIndex - 1);
      }
    }
  };

  const handleMove = (index: number, direction: 'left' | 'right') => {
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const newImages = [...images];
    const temp = newImages[index];
    newImages[index] = newImages[targetIndex];
    newImages[targetIndex] = temp;
    onChange(newImages);

    if (onSelectCover && coverIndex !== undefined) {
      if (coverIndex === index) {
        onSelectCover(targetIndex);
      } else if (coverIndex === targetIndex) {
        onSelectCover(index);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = (Array.from(e.dataTransfer.files || []) as File[]).filter(file => file.type.startsWith('image/'));
    if (!files.length) return;

    let selectedFiles: File[];
    if (maxImages === 1) {
      selectedFiles = [files[0]];
    } else {
      const remainingSlots = Math.max(0, maxImages - images.length);
      selectedFiles = files.slice(0, remainingSlots);
    }
    if (!selectedFiles.length) return;

    Promise.all(selectedFiles.map(file => compressImage(file, 1280, 0.82))).then(newBase64Images => {
      const validImages = newBase64Images.filter(Boolean);
      if (maxImages === 1) {
        onChange(validImages.slice(0, 1));
      } else {
        onChange([...images, ...validImages]);
      }
    });
  };

  const handleSelectPreset = (url: string) => {
    if (maxImages === 1) {
      onChange([url]);
    } else if (images.length < maxImages) {
      onChange([...images, url]);
    }
    setShowPresetsModal(false);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label and Description */}
      {(label || description) && (
        <div className="flex justify-between items-baseline">
          <div>
            {label && (
              <label className={`block text-xs font-bold ${isDark ? 'text-neutral-200' : 'text-neutral-800'}`}>
                {label} {required && <span className="text-red-500">*</span>}
              </label>
            )}
            {description && (
              <p className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                {description}
              </p>
            )}
          </div>
          <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
            {images.length} / {maxImages}
          </span>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={maxImages > 1}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload Zone / Drop Area */}
      {images.length < maxImages && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? 'border-[#FF6B00] bg-orange-500/10 scale-[1.01]'
              : isDark
              ? 'border-neutral-700 hover:border-neutral-500 bg-neutral-900/60 hover:bg-neutral-800/80'
              : 'border-neutral-300 hover:border-[#FF6B00] bg-neutral-50/80 hover:bg-orange-50/30'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-orange-100 text-[#FF6B00] dark:bg-orange-950/60 dark:text-orange-400 flex items-center justify-center shadow-xs">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className={`text-xs font-extrabold ${isDark ? 'text-neutral-100' : 'text-neutral-900'}`}>
              Click to upload photo from device
            </p>
            <p className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'} mt-0.5`}>
              Drag and drop images here, or choose from device gallery (PNG, JPG, WEBP)
            </p>
          </div>

          <div className="flex items-center gap-2 mt-1">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              className="px-3 py-1 bg-[#FF6B00] hover:bg-orange-600 text-white text-[10px] font-bold rounded-lg shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3 h-3" />
              <span>Choose File</span>
            </button>
            {presets && presets.length > 0 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowPresetsModal(true); }}
                className={`px-3 py-1 text-[10px] font-bold rounded-lg border flex items-center gap-1 cursor-pointer ${
                  isDark
                    ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>Sample Presets</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Image Thumbnails & Previews Grid */}
      {images.length > 0 && (
        <div className={`grid ${maxImages === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'} gap-3 mt-2`}>
          {images.map((imgUrl, index) => (
            <div key={index} className="space-y-2">
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative group rounded-2xl overflow-hidden border shadow-xs transition-all cursor-pointer ${
                  aspectRatio === 'square' ? 'aspect-square' : aspectRatio === 'video' ? 'aspect-video' : 'h-36'
                } ${isDark ? 'border-neutral-700 bg-neutral-900 hover:border-orange-500/50' : 'border-neutral-200 bg-neutral-100 hover:border-[#FF6B00]/50'}`}
              >
                <img
                  src={imgUrl}
                  alt={`Uploaded ${index + 1}`}
                  className="w-full h-full object-cover"
                />

                {/* Marketplaza Official Soft Watermark Overlay */}
                <MarketplazaWatermark opacity="opacity-35" />

                {/* Small X Delete Button at Top Right for ALL images */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(index);
                  }}
                  className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition-transform cursor-pointer hover:scale-110 active:scale-95 border border-white/30 backdrop-blur-xs"
                  title="Remove this image"
                  aria-label="Remove image"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>

                {/* Cover/Primary Badge or Set Cover Button for multi-image */}
                {maxImages > 1 && (
                  index === effectiveCoverIndex ? (
                    <span className="absolute top-2 left-2 z-20 bg-[#FF6B00] text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow-xs flex items-center gap-0.5 border border-white/20">
                      <Check className="w-2.5 h-2.5" />
                      Cover Photo
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetCover(index);
                      }}
                      className="absolute top-2 left-2 z-20 bg-black/75 hover:bg-[#FF6B00] text-white text-[9px] font-extrabold px-2 py-0.5 rounded-md backdrop-blur-md transition-all cursor-pointer border border-white/20 hover:scale-105"
                      title="Set as cover photo"
                    >
                      Set Cover
                    </button>
                  )
                )}

                {/* Hover / Tap overlay info */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-10">
                  <span className="px-3 py-1 bg-black/80 text-white rounded-lg text-[10px] font-bold backdrop-blur-xs flex items-center gap-1.5 shadow-md">
                    <Camera className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Tap to Choose Different Photo
                  </span>
                </div>
              </div>

              {/* Action Buttons below image */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {maxImages > 1 && (
                  <div className="flex items-center gap-1">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMove(index, 'left');
                        }}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                          isDark ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white' : 'bg-white border-slate-200 text-slate-700 hover:text-black'
                        }`}
                        title="Move left"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    )}
                    {index < images.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMove(index, 'right');
                        }}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                          isDark ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white' : 'bg-white border-slate-200 text-slate-700 hover:text-black'
                        }`}
                        title="Move right"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(index);
                  }}
                  className={`flex-1 py-1.5 px-2 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    isDark 
                      ? 'bg-red-950/30 hover:bg-red-900/50 border-red-900/50 text-red-400' 
                      : 'bg-red-50 hover:bg-red-100 border-red-200 text-red-600'
                  }`}
                  title="Delete this photo"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preset Selector Modal */}
      {showPresetsModal && presets && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl p-5 shadow-2xl ${isDark ? 'bg-neutral-900 border border-neutral-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-extrabold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Choose Sample Photo
              </h3>
              <button
                onClick={() => setShowPresetsModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 max-h-80 overflow-y-auto p-1">
              {presets.map((preset, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelectPreset(preset.url)}
                  className={`group relative rounded-xl overflow-hidden border cursor-pointer hover:ring-2 hover:ring-[#FF6B00] transition-all aspect-video ${
                    isDark ? 'border-neutral-800 bg-neutral-950' : 'border-neutral-200 bg-neutral-50'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-white text-[10px] font-bold">
                    {preset.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
