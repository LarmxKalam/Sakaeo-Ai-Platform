import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SAKAEO_REAL_PHOTOS, SakaeoRealPhoto } from '../data/sakaeoRealPhotos';
import { SAKAEO_DISTRICTS, SAKAEO_KNOWLEDGE_BASE } from '../data/sakaeoKnowledge';
import { DistrictName, KnowledgeItem } from '../types';
import {
  Camera,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Compass,
  MessageSquarePlus,
  CheckCircle2,
  Image as ImageIcon,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlaceToChat?: (placeName: string) => void;
  onOpenMapPlace?: (place: KnowledgeItem) => void;
  initialPlaceId?: string | null;
}

export const PhotoGalleryModal: React.FC<PhotoGalleryModalProps> = ({
  isOpen,
  onClose,
  onSelectPlaceToChat,
  onOpenMapPlace,
  initialPlaceId
}) => {
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictName | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState<SakaeoRealPhoto | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxLoading, setLightboxLoading] = useState<boolean>(true);

  const moreDropdownRef = useRef<HTMLDivElement>(null);

  // Close "More" dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    if (isMoreMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isMoreMenuOpen]);

  // If opened with initialPlaceId, find the photo
  useEffect(() => {
    if (initialPlaceId) {
      const match = SAKAEO_REAL_PHOTOS.find(p => p.placeId === initialPlaceId);
      if (match) {
        setActiveLightboxPhoto(match);
      }
    }
  }, [initialPlaceId]);

  // Reset lightbox loading on photo change
  useEffect(() => {
    if (activeLightboxPhoto) {
      setLightboxLoading(true);
    }
  }, [activeLightboxPhoto]);

  // Filter photos based on district, category, and search query
  const filteredPhotos = useMemo(() => {
    return SAKAEO_REAL_PHOTOS.filter(photo => {
      const matchDistrict = selectedDistrict === 'all' || photo.district === selectedDistrict;
      const matchCategory = selectedCategory === 'all' || photo.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        photo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        photo.placeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        photo.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
        photo.description.toLowerCase().includes(searchQuery.toLowerCase());

      return matchDistrict && matchCategory && matchSearch;
    });
  }, [selectedDistrict, selectedCategory, searchQuery]);

  const activePhotoIndex = useMemo(() => {
    if (!activeLightboxPhoto) return -1;
    return filteredPhotos.findIndex(p => p.id === activeLightboxPhoto.id);
  }, [activeLightboxPhoto, filteredPhotos]);

  const handleNextPhoto = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (activePhotoIndex >= 0 && activePhotoIndex < filteredPhotos.length - 1) {
      setActiveLightboxPhoto(filteredPhotos[activePhotoIndex + 1]);
      setLightboxZoom(1);
    } else if (filteredPhotos.length > 0) {
      setActiveLightboxPhoto(filteredPhotos[0]);
      setLightboxZoom(1);
    }
  };

  const handlePrevPhoto = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (activePhotoIndex > 0) {
      setActiveLightboxPhoto(filteredPhotos[activePhotoIndex - 1]);
      setLightboxZoom(1);
    } else if (filteredPhotos.length > 0) {
      setActiveLightboxPhoto(filteredPhotos[filteredPhotos.length - 1]);
      setLightboxZoom(1);
    }
  };

  const handleRetryImage = (photoId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFailedImages(prev => {
      const next = { ...prev };
      delete next[photoId];
      return next;
    });
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeLightboxPhoto) return;
      if (e.key === 'ArrowRight') handleNextPhoto();
      if (e.key === 'ArrowLeft') handlePrevPhoto();
      if (e.key === 'Escape') setActiveLightboxPhoto(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeLightboxPhoto, activePhotoIndex, filteredPhotos]);

  if (!isOpen) return null;

  // Primary visible pill categories & secondary categories for "More" dropdown
  const primaryCategories = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'history_temple', label: 'โบราณสถาน & วัด' },
    { id: 'nature', label: 'ธรรมชาติ & ผีเสื้อ' },
    { id: 'food', label: 'อาหารเวียดนาม' }
  ];

  const secondaryCategories = [
    { id: 'attraction', label: 'ถ้ำน้ำ & เขาฉกรรจ์' },
    { id: 'otop_market', label: 'ตลาดโรงเกลือ & ของฝาก' }
  ];

  const isSecondaryActive = secondaryCategories.some(c => c.id === selectedCategory);
  const activeCategoryLabel =
    [...primaryCategories, ...secondaryCategories].find(c => c.id === selectedCategory)?.label || 'หมวดหมู่';

  return (
    <div
      id="photo-gallery-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/90 backdrop-blur-2xl overflow-hidden font-sans text-[#F5F7FA] animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Luxury Dark Minimal Container (Apple Vision Pro & Linear Aesthetic) */}
      <div
        id="photo-gallery-modal-content"
        onClick={e => e.stopPropagation()}
        className="w-full h-full max-w-[1400px] max-h-[94vh] bg-[#0B0B0C] sm:rounded-[24px] border border-white/[0.08] shadow-[0_32px_96px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden relative"
      >
        {/* ========================================================================= */}
        {/* CLEAN CINEMATIC HEADER (Reduced Height, Luxury Dark Minimal)               */}
        {/* ========================================================================= */}
        <header className="relative z-30 px-6 sm:px-8 py-4 bg-[#141416]/90 border-b border-white/[0.08] backdrop-blur-xl flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#1C1C1F] border border-white/[0.08] flex items-center justify-center text-emerald-400 shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-sm sm:text-base font-medium text-[#F5F7FA] tracking-tight leading-none">
                  แกลเลอรีภาพถ่ายจริง จ.สระแก้ว
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-normal border border-emerald-500/20">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Verified Photography
                </span>
              </div>
              <p className="text-xs text-[#A1A1AA] font-normal hidden sm:block truncate mt-1">
                ภาพถ่ายความละเอียดสูงจากอุทยานประวัติศาสตร์ กรมอุทยานแห่งชาติ และแหล่งท่องเที่ยว 9 อำเภอ
              </p>
            </div>
          </div>

          <button
            id="close-gallery-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#A1A1AA] hover:text-[#F5F7FA] transition-all flex items-center justify-center cursor-pointer shrink-0"
            title="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* ========================================================================= */}
        {/* REFINED HORIZONTAL PILL FILTERS & SEARCH TOOLBAR                         */}
        {/* ========================================================================= */}
        <div className="px-6 sm:px-8 py-3.5 bg-[#0B0B0C] border-b border-white/[0.08] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shrink-0">
          {/* Left: Search input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              id="gallery-search-input"
              type="text"
              placeholder="ค้นหาชื่อสถานที่ หรืออำเภอ..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-[#141416] border border-white/[0.08] focus:border-emerald-500/50 rounded-xl pl-9 pr-8 py-2 text-xs text-[#F5F7FA] placeholder-zinc-500 focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right: District Pill & Horizontal Category Pills with "More" Dropdown */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {/* District Selector */}
            <select
              id="gallery-district-select"
              value={selectedDistrict}
              onChange={e => setSelectedDistrict(e.target.value as DistrictName | 'all')}
              className="bg-[#141416] border border-white/[0.08] text-[#F5F7FA] text-xs rounded-xl px-3 py-1.5 outline-none focus:border-emerald-500/50 cursor-pointer transition-colors shrink-0"
            >
              <option value="all">🗺 ทุกอำเภอ (9 อำเภอ)</option>
              {SAKAEO_DISTRICTS.map(d => (
                <option key={d.name} value={d.name}>
                  อ.{d.name}
                </option>
              ))}
            </select>

            {/* Primary Category Pills */}
            <div className="flex items-center gap-1.5 pl-1 border-l border-white/[0.08]">
              {primaryCategories.map(cat => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-normal transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#1C1C1F] text-emerald-400 border border-emerald-500/30'
                        : 'text-[#A1A1AA] hover:text-[#F5F7FA] hover:bg-[#141416] border border-transparent'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

              {/* "More" Categories Dropdown */}
              <div className="relative" ref={moreDropdownRef}>
                <button
                  onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-normal transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    isSecondaryActive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'text-[#A1A1AA] hover:text-[#F5F7FA] hover:bg-[#141416] border border-transparent'
                  }`}
                >
                  <span>{isSecondaryActive ? activeCategoryLabel : 'เพิ่มเติม'}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMoreMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMoreMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-48 bg-[#141416] border border-white/[0.08] rounded-xl shadow-2xl p-1.5 z-30 space-y-1">
                    {secondaryCategories.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setIsMoreMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-normal transition-colors flex items-center justify-between cursor-pointer ${
                          selectedCategory === cat.id
                            ? 'bg-[#1C1C1F] text-emerald-400'
                            : 'text-[#A1A1AA] hover:text-[#F5F7FA] hover:bg-[#1C1C1F]/60'
                        }`}
                      >
                        <span>{cat.label}</span>
                        {selectedCategory === cat.id && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MAIN PHOTO GALLERY: 3-COLUMN MASONRY/GRID WITH GENEROUS SPACING           */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 md:p-10 bg-[#0B0B0C] scrollbar-thin">
          {filteredPhotos.length === 0 ? (
            <div className="py-24 text-center text-[#A1A1AA] flex flex-col items-center justify-center max-w-sm mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#141416] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] mb-3">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#F5F7FA]">ไม่พบภาพถ่ายที่ตรงกับการค้นหา</p>
              <p className="text-xs text-[#A1A1AA] mt-1">ลองเปลี่ยนคำค้นหาหรือเลือกดูทุกอำเภอ</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredPhotos.map(photo => {
                const isLoaded = loadedImages[photo.id];
                const isFailed = failedImages[photo.id];
                const imageUrl = photo.thumbnailUrl || photo.url;

                return (
                  <div
                    key={photo.id}
                    id={`real-photo-card-${photo.id}`}
                    onClick={() => {
                      setActiveLightboxPhoto(photo);
                      setLightboxZoom(1);
                    }}
                    className="group relative bg-[#1C1C1F] border border-white/[0.08] hover:border-white/[0.18] rounded-[20px] overflow-hidden transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-2xl flex flex-col cursor-pointer"
                  >
                    {/* Fixed aspect ratio photo container */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141416]">
                      {/* Loading skeleton placeholder */}
                      {!isLoaded && !isFailed && (
                        <div className="absolute inset-0 bg-[#141416] animate-pulse flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-zinc-700 animate-pulse" />
                        </div>
                      )}

                      {/* Image Error Fallback with Retry Option */}
                      {isFailed ? (
                        <div className="absolute inset-0 bg-[#141416] flex flex-col items-center justify-center text-[#A1A1AA] p-4 text-center">
                          <ImageIcon className="w-6 h-6 text-zinc-600 mb-1.5" />
                          <span className="text-xs font-normal text-[#F5F7FA] mb-1">{photo.placeName}</span>
                          <button
                            onClick={(e) => handleRetryImage(photo.id, e)}
                            className="mt-1.5 px-2.5 py-1 rounded-lg bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[11px] text-[#A1A1AA] hover:text-[#F5F7FA] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>โหลดภาพใหม่</span>
                          </button>
                        </div>
                      ) : (
                        <img
                          src={imageUrl}
                          alt={photo.title}
                          onLoad={() => setLoadedImages(prev => ({ ...prev, [photo.id]: true }))}
                          onError={() => setFailedImages(prev => ({ ...prev, [photo.id]: true }))}
                          className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${
                            isLoaded ? 'opacity-100' : 'opacity-0'
                          }`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      )}

                      {/* Clean soft gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1C1C1F] via-transparent to-black/20 opacity-60 group-hover:opacity-40 transition-opacity pointer-events-none" />

                      {/* Minimal District Badge */}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
                        <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] text-[#F5F7FA] font-normal border border-white/[0.08]">
                          อ.{photo.district}
                        </span>
                      </div>
                    </div>

                    {/* Clean Minimal Metadata (Inside Card) */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-medium text-[#F5F7FA] group-hover:text-emerald-400 transition-colors truncate">
                          {photo.title}
                        </h3>
                        <p className="text-xs text-[#A1A1AA] line-clamp-1 mt-1 font-normal leading-relaxed">
                          {photo.description}
                        </p>
                      </div>

                      {/* Bottom meta: source & clean arrow */}
                      <div className="mt-3.5 pt-3 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-[#A1A1AA]">
                        <span className="truncate max-w-[170px]">ที่มา: {photo.source}</span>
                        <span className="text-[#A1A1AA] group-hover:text-emerald-400 transition-colors flex items-center gap-0.5 shrink-0">
                          <span>ชมภาพ</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* MINIMAL SUBTLE FOOTER                                                     */}
        {/* ========================================================================= */}
        <footer className="px-6 sm:px-8 py-3.5 border-t border-white/[0.08] bg-[#141416]/90 backdrop-blur-md flex items-center justify-between text-xs text-[#A1A1AA] shrink-0">
          <span className="text-[11px]">
            แสดง {filteredPhotos.length} จากทั้งหมด {SAKAEO_REAL_PHOTOS.length} ภาพถ่ายจริง
          </span>
          <span className="text-[11px] hidden sm:block">
            แหล่งข้อมูลภาพ: ททท. สำนักงานนครนายก-สระแก้ว, กรมศิลปากร & เครือข่ายชุมชนท่องเที่ยวสระแก้ว
          </span>
        </footer>
      </div>

      {/* ========================================================================= */}
      {/* CINEMATIC FULLSCREEN LIGHTBOX (Apple Vision Pro Glass Aesthetic)          */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeLightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            id="gallery-lightbox-overlay"
            className="fixed inset-0 z-60 bg-[#0B0B0C]/95 backdrop-blur-2xl flex flex-col justify-between p-3 sm:p-6"
            onClick={() => setActiveLightboxPhoto(null)}
          >
            {/* Top Lightbox Bar */}
            <div
              className="flex items-center justify-between text-white z-20 max-w-6xl mx-auto w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-full bg-[#1C1C1F] text-[#F5F7FA] border border-white/[0.08] text-xs font-normal">
                  อ.{activeLightboxPhoto.district}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#F5F7FA]">
                  {activeLightboxPhoto.title}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setLightboxZoom(prev => Math.min(prev + 0.25, 2.5))}
                  className="w-8 h-8 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#A1A1AA] hover:text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
                  title="ซูมเข้า"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setLightboxZoom(prev => Math.max(prev - 0.25, 0.75))}
                  className="w-8 h-8 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#A1A1AA] hover:text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
                  title="ซูมออก"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setLightboxZoom(1)}
                  className="w-8 h-8 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#A1A1AA] hover:text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
                  title="รีเซ็ตขนาด"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveLightboxPhoto(null)}
                  className="w-8 h-8 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#A1A1AA] hover:text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors ml-1"
                  title="ปิด Lightbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Main Lightbox Image Stage with Previous/Next Arrows */}
            <div
              className="relative flex-1 flex items-center justify-center my-3 overflow-hidden max-w-6xl mx-auto w-full"
              onClick={e => e.stopPropagation()}
            >
              {/* Prev button */}
              <button
                id="lightbox-prev-btn"
                onClick={handlePrevPhoto}
                className="absolute left-2 sm:left-4 z-20 w-10 h-10 rounded-full bg-[#1C1C1F]/90 hover:bg-zinc-800 border border-white/[0.08] text-white transition-all flex items-center justify-center cursor-pointer backdrop-blur-md shadow-xl"
                title="ภาพก่อนหน้า (ลูกศรซ้าย)"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Photo Display with Loading State */}
              <div
                className="max-w-5xl max-h-[68vh] flex items-center justify-center transition-transform duration-200 relative"
                style={{ transform: `scale(${lightboxZoom})` }}
              >
                {lightboxLoading && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <RefreshCw className="w-6 h-6 text-zinc-500 animate-spin" />
                  </div>
                )}
                <img
                  src={activeLightboxPhoto.url}
                  alt={activeLightboxPhoto.title}
                  onLoad={() => setLightboxLoading(false)}
                  onError={() => setLightboxLoading(false)}
                  className={`max-w-full max-h-[68vh] object-contain rounded-2xl shadow-2xl border border-white/[0.08] transition-opacity duration-300 ${
                    lightboxLoading ? 'opacity-0' : 'opacity-100'
                  }`}
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Next button */}
              <button
                id="lightbox-next-btn"
                onClick={handleNextPhoto}
                className="absolute right-2 sm:right-4 z-20 w-10 h-10 rounded-full bg-[#1C1C1F]/90 hover:bg-zinc-800 border border-white/[0.08] text-white transition-all flex items-center justify-center cursor-pointer backdrop-blur-md shadow-xl"
                title="ภาพถัดไป (ลูกศรขวา)"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom Details & Floating Action Bar */}
            <div
              className="bg-[#141416]/90 border border-white/[0.08] p-4 sm:p-5 rounded-2xl max-w-4xl mx-auto w-full backdrop-blur-2xl text-xs z-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-[#F5F7FA] truncate">
                    {activeLightboxPhoto.placeName}
                  </span>
                  <span className="text-[#A1A1AA] text-[11px] truncate">({activeLightboxPhoto.source})</span>
                </div>
                <p className="text-[#A1A1AA] leading-relaxed line-clamp-2 font-normal">
                  {activeLightboxPhoto.description}
                </p>
              </div>

              {/* Integration CTA Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                {onSelectPlaceToChat && (
                  <button
                    onClick={() => {
                      onSelectPlaceToChat(activeLightboxPhoto.placeName);
                      setActiveLightboxPhoto(null);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium flex items-center gap-1.5 cursor-pointer text-xs transition-colors shadow-sm"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>ถาม AI เรื่องนี้</span>
                  </button>
                )}

                {onOpenMapPlace && (
                  <button
                    onClick={() => {
                      const foundPlace = SAKAEO_KNOWLEDGE_BASE.find(p => p.id === activeLightboxPhoto.placeId);
                      if (foundPlace) {
                        onOpenMapPlace(foundPlace);
                        setActiveLightboxPhoto(null);
                        onClose();
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#1C1C1F] hover:bg-zinc-800 border border-white/[0.08] text-[#F5F7FA] font-medium flex items-center gap-1.5 cursor-pointer text-xs transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-400" />
                    <span>ดูบนแผนที่</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
