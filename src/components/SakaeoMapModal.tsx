import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KnowledgeItem, DistrictName, KnowledgeCategory } from '../types';
import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../data/sakaeoKnowledge';
import {
  MapPin,
  Navigation,
  Compass,
  ExternalLink,
  X,
  Clock,
  DollarSign,
  MessageSquarePlus,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  TreePine,
  UtensilsCrossed,
  Coffee,
  Hotel,
  Landmark,
  ShoppingBag,
  Route,
  Star,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Info,
  Camera,
  Share2,
  SlidersHorizontal,
  Map as MapIcon,
  ArrowRight,
  LocateFixed,
  Eye
} from 'lucide-react';

import { SAKAEO_REAL_PHOTOS, getRealImageUrlsForPlace } from '../data/sakaeoRealPhotos';

interface SakaeoMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlaceToChat?: (placeName: string) => void;
  selectedPlace?: KnowledgeItem | null;
}

// Fallback images categorized by place type
const CATEGORY_DEFAULT_IMAGES: Record<KnowledgeCategory, string[]> = {
  attraction: [
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80'
  ],
  food: [
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
  ],
  cafe: [
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80'
  ],
  hotel: [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80'
  ],
  history_temple: [
    'https://images.unsplash.com/photo-1599818817290-7d7d06cb55eb?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1608889825103-eb5ed706fc64?auto=format&fit=crop&w=1200&q=80'
  ],
  otop_market: [
    'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=80'
  ],
  travel_transport: [
    'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80'
  ],
  event_festival: [
    'https://images.unsplash.com/photo-1535083783855-76ae62b2914e?auto=format&fit=crop&w=1200&q=80'
  ],
  emergency: [
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80'
  ]
};

function getPlaceGallery(item: KnowledgeItem): string[] {
  const realImgs = getRealImageUrlsForPlace(item.id);
  if (realImgs.length > 0) {
    return realImgs;
  }
  return CATEGORY_DEFAULT_IMAGES[item.category] || [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Prasat_Sdok_Kok_Thom_%28I%29.jpg/1280px-Prasat_Sdok_Kok_Thom_%28I%29.jpg'
  ];
}

// Distance & Travel Time Matrix between Sa Kaeo Hubs
const DISTANCE_MATRIX: Record<string, Record<string, { km: number; min: number }>> = {
  'att-pangsida': {
    'att-khao-chakan': { km: 42, min: 45 },
    'att-sdok-kok-thom': { km: 75, min: 65 },
    'att-lalu': { km: 85, min: 75 },
    'market-rong-kluea': { km: 68, min: 55 },
    'att-tham-nam-khao-shiva': { km: 65, min: 55 }
  },
  'att-khao-chakan': {
    'att-pangsida': { km: 42, min: 45 },
    'att-sdok-kok-thom': { km: 65, min: 55 },
    'att-lalu': { km: 90, min: 80 },
    'market-rong-kluea': { km: 58, min: 50 },
    'att-tham-nam-khao-shiva': { km: 38, min: 35 }
  },
  'att-sdok-kok-thom': {
    'att-pangsida': { km: 75, min: 65 },
    'att-khao-chakan': { km: 65, min: 55 },
    'att-lalu': { km: 32, min: 30 },
    'market-rong-kluea': { km: 35, min: 30 },
    'att-tham-nam-khao-shiva': { km: 70, min: 60 }
  },
  'market-rong-kluea': {
    'att-pangsida': { km: 68, min: 55 },
    'att-khao-chakan': { km: 58, min: 50 },
    'att-sdok-kok-thom': { km: 35, min: 30 },
    'att-lalu': { km: 52, min: 45 },
    'att-tham-nam-khao-shiva': { km: 48, min: 40 }
  },
  'att-lalu': {
    'att-pangsida': { km: 85, min: 75 },
    'att-khao-chakan': { km: 90, min: 80 },
    'att-sdok-kok-thom': { km: 32, min: 30 },
    'market-rong-kluea': { km: 52, min: 45 },
    'att-tham-nam-khao-shiva': { km: 85, min: 75 }
  }
};

function getDistanceEstimate(fromId: string, toId: string) {
  if (fromId === toId) return { km: 0, min: 0 };
  return DISTANCE_MATRIX[fromId]?.[toId] || { km: 38, min: 35 };
}

// Coordinate projection bounds for Sa Kaeo Province
const MAP_BOUNDS = {
  minLat: 13.30,
  maxLat: 14.20,
  minLng: 101.90,
  maxLng: 102.85,
};

function projectGeoToSvg(lat: number, lng: number, width: number = 1000, height: number = 650, pad: number = 75) {
  const normX = Math.max(0, Math.min(1, (lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)));
  const normY = Math.max(0, Math.min(1, 1 - (lat - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)));
  return {
    x: pad + normX * (width - pad * 2),
    y: pad + normY * (height - pad * 2)
  };
}

export const SakaeoMapModal: React.FC<SakaeoMapModalProps> = ({
  isOpen,
  onClose,
  onSelectPlaceToChat,
  selectedPlace: initialSelectedPlace,
}) => {
  // State management
  const [activeDistrict, setActiveDistrict] = useState<DistrictName | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyHiddenGems, setOnlyHiddenGems] = useState<boolean>(false);
  const [activePlace, setActivePlace] = useState<KnowledgeItem | null>(
    initialSelectedPlace || SAKAEO_KNOWLEDGE_BASE[0]
  );
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [hoveredPlace, setHoveredPlace] = useState<KnowledgeItem | null>(null);

  // Accordion / Collapsible drawer states
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState<boolean>(false);
  const [accordionDistrictOpen, setAccordionDistrictOpen] = useState<boolean>(true);
  const [accordionCategoryOpen, setAccordionCategoryOpen] = useState<boolean>(false);
  const [accordionRouteOpen, setAccordionRouteOpen] = useState<boolean>(false);

  // Route calculation states
  const [routeFrom, setRouteFrom] = useState<string>('att-pangsida');
  const [routeTo, setRouteTo] = useState<string>('att-khao-chakan');
  const [showRouteLine, setShowRouteLine] = useState<boolean>(true);

  // Map view controls
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [mapTheme, setMapTheme] = useState<'minimal' | 'terrain' | 'dark'>('minimal');
  const [mobileTab, setMobileTab] = useState<'map' | 'details' | 'filter'>('map');

  // Reset active place when initial prop changes
  useEffect(() => {
    if (initialSelectedPlace) {
      setActivePlace(initialSelectedPlace);
      setActiveImageIndex(0);
    }
  }, [initialSelectedPlace]);

  // Reset gallery image index when active place changes
  useEffect(() => {
    setActiveImageIndex(0);
  }, [activePlace?.id]);

  if (!isOpen) return null;

  // Filter places based on search, district, category, and hidden gems toggle
  const filteredPlaces = SAKAEO_KNOWLEDGE_BASE.filter(p => {
    const matchesDistrict = activeDistrict === 'all' || p.district === activeDistrict;
    const matchesCategory =
      selectedCategory === 'all' ||
      p.category === selectedCategory ||
      (selectedCategory === 'nature' && p.category === 'attraction');
    const matchesHiddenGems = !onlyHiddenGems || p.tags.some(t => ['Hidden Gems', 'Unseen', 'Unseen Thailand'].includes(t));
    const matchesSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesDistrict && matchesCategory && matchesHiddenGems && matchesSearch;
  });

  const currentRouteCalc = getDistanceEstimate(routeFrom, routeTo);
  const fromPlaceObj = SAKAEO_KNOWLEDGE_BASE.find(p => p.id === routeFrom) || SAKAEO_KNOWLEDGE_BASE[0];
  const toPlaceObj = SAKAEO_KNOWLEDGE_BASE.find(p => p.id === routeTo) || SAKAEO_KNOWLEDGE_BASE[1];

  const fromCoords = projectGeoToSvg(fromPlaceObj.coordinates.lat, fromPlaceObj.coordinates.lng);
  const toCoords = projectGeoToSvg(toPlaceObj.coordinates.lat, toPlaceObj.coordinates.lng);

  const getGoogleMapsUrl = (item: KnowledgeItem) => {
    return `https://www.google.com/maps/dir/?api=1&destination=${item.coordinates.lat},${item.coordinates.lng}`;
  };

  const getDirectRouteGmaps = (fromItem: KnowledgeItem, toItem: KnowledgeItem) => {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fromItem.name + ' สระแก้ว')}&destination=${encodeURIComponent(toItem.name + ' สระแก้ว')}`;
  };

  // Category Icon & Accent Mapping (Apple Maps & Linear refined style)
  const getCategoryConfig = (cat: KnowledgeCategory) => {
    switch (cat) {
      case 'food':
        return {
          icon: UtensilsCrossed,
          label: 'อาหาร & ของกิน',
          accent: '#F59E0B',
          bgSoft: 'bg-amber-500/10 text-amber-300 border-amber-500/20'
        };
      case 'cafe':
        return {
          icon: Coffee,
          label: 'คาเฟ่ & เครื่องดื่ม',
          accent: '#EC4899',
          bgSoft: 'bg-pink-500/10 text-pink-300 border-pink-500/20'
        };
      case 'hotel':
        return {
          icon: Hotel,
          label: 'โรงแรม & ที่พัก',
          accent: '#818CF8',
          bgSoft: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
        };
      case 'history_temple':
        return {
          icon: Landmark,
          label: 'ประวัติศาสตร์ & วัด',
          accent: '#A78BFA',
          bgSoft: 'bg-purple-500/10 text-purple-300 border-purple-500/20'
        };
      case 'otop_market':
        return {
          icon: ShoppingBag,
          label: 'ตลาด & ของฝาก',
          accent: '#10B981',
          bgSoft: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
        };
      case 'attraction':
      default:
        return {
          icon: TreePine,
          label: 'ธรรมชาติ & ท่องเที่ยว',
          accent: '#22D3EE',
          bgSoft: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
        };
    }
  };

  const activePlaceGallery = activePlace ? getPlaceGallery(activePlace) : [];

  return (
    <div
      id="sakaeo-luxury-map-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 md:p-6 bg-black/85 backdrop-blur-2xl overflow-hidden font-sans text-zinc-100 animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Main Luxury Dark Minimal Container (Apple Vision Pro & Linear Glassmorphism) */}
      <div
        id="sakaeo-map-window-frame"
        onClick={e => e.stopPropagation()}
        className="w-full h-full max-w-[1580px] max-h-[96vh] flex flex-col bg-[#0A0A0A]/95 sm:rounded-[24px] border border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden relative"
      >
        {/* Subtle Ambient Background Gradient */}
        <div className="absolute top-0 right-1/4 w-[600px] h-[350px] bg-emerald-500/[0.03] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[300px] bg-cyan-500/[0.03] rounded-full blur-3xl pointer-events-none" />

        {/* ========================================================================= */}
        {/* TOP GLASS HEADER (Apple Maps / Linear Clean Bar)                         */}
        {/* ========================================================================= */}
        <header className="relative z-30 px-4 sm:px-6 py-3.5 bg-[#111111]/80 border-b border-white/[0.06] backdrop-blur-xl flex items-center justify-between gap-3 sm:gap-4 shrink-0">
          {/* Left: App Title & Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-zinc-900/90 border border-white/10 flex items-center justify-center text-zinc-200 shadow-sm shrink-0">
              <Compass className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight leading-none">
                  แผนที่จังหวัดสระแก้ว
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800/80 text-zinc-300 border border-white/5">
                  9 อำเภอ • {SAKAEO_KNOWLEDGE_BASE.length} พิกัดสำคัญ
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-normal hidden sm:block truncate mt-0.5">
                พิกัดสถานที่ท่องเที่ยว ร้านอาหาร คาเฟ่ และการคำนวณระยะทางแบบแม่นยำ
              </p>
            </div>
          </div>

          {/* Center/Right: Quick Search & District Pill Bar */}
          <div className="hidden lg:flex items-center gap-2 bg-zinc-900/80 p-1 rounded-2xl border border-white/[0.06]">
            {/* Quick District Selector */}
            <button
              onClick={() => setActiveDistrict('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                activeDistrict === 'all'
                  ? 'bg-zinc-800 text-white shadow-xs border border-white/10'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              ทั้งหมด
            </button>
            {SAKAEO_DISTRICTS.slice(0, 5).map(dist => (
              <button
                key={dist.name}
                onClick={() => setActiveDistrict(dist.name)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  activeDistrict === dist.name
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {dist.name}
              </button>
            ))}
          </div>

          {/* Right Actions: Filter Drawer Toggle, Mobile Tabs, Close Button */}
          <div className="flex items-center gap-2">
            {/* Filter Toggle Button for Left Sidebar */}
            <button
              id="map-filter-toggle-btn"
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 border ${
                isFilterPanelOpen || activeDistrict !== 'all' || selectedCategory !== 'all' || onlyHiddenGems
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-zinc-900/90 text-zinc-300 border-white/[0.06] hover:bg-zinc-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">ตัวกรอง & การนำทาง</span>
              {(activeDistrict !== 'all' || selectedCategory !== 'all' || onlyHiddenGems) && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>

            {/* Mobile Tab Switcher */}
            <div className="flex md:hidden items-center p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-xs">
              <button
                onClick={() => setMobileTab('map')}
                className={`px-2 py-1 rounded-lg ${mobileTab === 'map' ? 'bg-zinc-800 text-white font-medium' : 'text-zinc-400'}`}
              >
                แผนที่
              </button>
              <button
                onClick={() => setMobileTab('details')}
                className={`px-2 py-1 rounded-lg ${mobileTab === 'details' ? 'bg-zinc-800 text-white font-medium' : 'text-zinc-400'}`}
              >
                ข้อมูล
              </button>
              <button
                onClick={() => setMobileTab('filter')}
                className={`px-2 py-1 rounded-lg ${mobileTab === 'filter' ? 'bg-zinc-800 text-white font-medium' : 'text-zinc-400'}`}
              >
                ค้นหา
              </button>
            </div>

            {/* Close Button */}
            <button
              id="close-sakaeo-map-modal-btn"
              onClick={onClose}
              className="w-9 h-9 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/[0.08] text-zinc-400 hover:text-white transition-all flex items-center justify-center cursor-pointer"
              title="ปิดหน้าต่างแผนที่"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* MAIN 2-PANEL / 3-PANEL LUXURY WORKSPACE                                   */}
        {/* Layout: Map ~70%, Right Panel ~30%, with Floating Collapsible Sidebar     */}
        {/* ========================================================================= */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative z-10">
          {/* 1. COLLAPSIBLE LEFT DRAWER / SIDEBAR (Floating Glass Design) */}
          <AnimatePresence>
            {(isFilterPanelOpen || mobileTab === 'filter') && (
              <motion.aside
                initial={{ x: -320, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -320, opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="absolute md:relative z-20 w-full md:w-[300px] lg:w-[320px] h-full bg-[#111111]/95 md:bg-[#111111]/85 border-r border-white/[0.08] backdrop-blur-2xl flex flex-col overflow-hidden shrink-0 shadow-2xl"
              >
                {/* Search Bar */}
                <div className="p-3.5 border-b border-white/[0.06]">
                  <div className="relative">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="map-search-input"
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="ค้นหาสถานที่, อาหาร, วัด..."
                      className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-zinc-900/90 border border-white/[0.06] focus:border-emerald-500/50 text-zinc-100 placeholder-zinc-500 outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Sections Scroll Container */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 scrollbar-thin">
                  {/* District Selector Accordion */}
                  <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.06] overflow-hidden">
                    <button
                      onClick={() => setAccordionDistrictOpen(!accordionDistrictOpen)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span>เลือกอำเภอ (9 อำเภอ)</span>
                      </span>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <span className="text-[11px] font-normal">
                          {activeDistrict === 'all' ? 'ทั้งหมด' : activeDistrict}
                        </span>
                        {accordionDistrictOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {accordionDistrictOpen && (
                      <div className="p-2.5 pt-0 grid grid-cols-2 gap-1.5 border-t border-white/[0.04] mt-1">
                        <button
                          onClick={() => setActiveDistrict('all')}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all text-left flex items-center justify-between cursor-pointer col-span-2 ${
                            activeDistrict === 'all'
                              ? 'bg-zinc-800 text-white border border-white/10'
                              : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 border border-transparent'
                          }`}
                        >
                          <span>🗺 ทั้งหมด 9 อำเภอ</span>
                          <span className="text-[10px] text-zinc-500">{SAKAEO_KNOWLEDGE_BASE.length}</span>
                        </button>

                        {SAKAEO_DISTRICTS.map(dist => {
                          const count = SAKAEO_KNOWLEDGE_BASE.filter(p => p.district === dist.name).length;
                          const isCurrent = activeDistrict === dist.name;
                          return (
                            <button
                              key={dist.name}
                              onClick={() => setActiveDistrict(dist.name)}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all text-left flex items-center justify-between cursor-pointer ${
                                isCurrent
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 border border-transparent'
                              }`}
                            >
                              <span className="truncate">{dist.name}</span>
                              <span className="text-[10px] text-zinc-500">{count}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Category Filter Accordion */}
                  <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.06] overflow-hidden">
                    <button
                      onClick={() => setAccordionCategoryOpen(!accordionCategoryOpen)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-cyan-400" />
                        <span>หมวดหมู่สถานที่</span>
                      </span>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        {accordionCategoryOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {accordionCategoryOpen && (
                      <div className="p-2.5 pt-0 space-y-1.5 border-t border-white/[0.04] mt-1">
                        {/* Hidden Gems Toggle */}
                        <button
                          onClick={() => setOnlyHiddenGems(!onlyHiddenGems)}
                          className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between cursor-pointer border ${
                            onlyHiddenGems
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>Unseen / Hidden Gems</span>
                          </span>
                          <span className="text-[10px] text-zinc-500">{onlyHiddenGems ? 'เปิด' : 'ปิด'}</span>
                        </button>

                        {[
                          { id: 'all', label: 'ทุกประเภทสถานที่', icon: Layers },
                          { id: 'attraction', label: 'สถานที่ท่องเที่ยว & ธรรมชาติ', icon: TreePine },
                          { id: 'food', label: 'ร้านอาหาร & ของกิน', icon: UtensilsCrossed },
                          { id: 'cafe', label: 'คาเฟ่ & ถ่ายรูป', icon: Coffee },
                          { id: 'hotel', label: 'โรงแรม & ที่พัก', icon: Hotel },
                          { id: 'history_temple', label: 'วัด & ประวัติศาสตร์', icon: Landmark },
                          { id: 'otop_market', label: 'ตลาด & ของฝาก', icon: ShoppingBag }
                        ].map(cat => {
                          const Icon = cat.icon;
                          const isSelected = selectedCategory === cat.id;
                          const count = cat.id === 'all'
                            ? SAKAEO_KNOWLEDGE_BASE.length
                            : SAKAEO_KNOWLEDGE_BASE.filter(p => p.category === cat.id).length;

                          return (
                            <button
                              key={cat.id}
                              onClick={() => setSelectedCategory(cat.id)}
                              className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
                                isSelected
                                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                  : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border border-transparent'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <Icon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <span className="truncate">{cat.label}</span>
                              </span>
                              <span className="text-[10px] text-zinc-500">{count}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Route & Distance Calculator Accordion */}
                  <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.06] overflow-hidden">
                    <button
                      onClick={() => setAccordionRouteOpen(!accordionRouteOpen)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Route className="w-3.5 h-3.5 text-emerald-400" />
                        <span>คำนวณระยะทาง & เส้นทาง</span>
                      </span>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <span className="text-[11px] font-normal text-emerald-400">
                          ~{currentRouteCalc.km} กม.
                        </span>
                        {accordionRouteOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {accordionRouteOpen && (
                      <div className="p-3 pt-0 space-y-2.5 border-t border-white/[0.04] mt-1 text-xs">
                        <div>
                          <label className="text-[11px] text-zinc-400 block mb-1">จุดเริ่มต้น (Origin):</label>
                          <select
                            value={routeFrom}
                            onChange={e => setRouteFrom(e.target.value)}
                            className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-zinc-950 border border-white/10 text-zinc-200 focus:border-emerald-500/60 outline-none"
                          >
                            <option value="att-pangsida">อุทยานฯ ปางสีดา (อ.เมืองสระแก้ว)</option>
                            <option value="att-khao-chakan">เขาฉกรรจ์ (อ.เขาฉกรรจ์)</option>
                            <option value="att-sdok-kok-thom">ปราสาทสด๊กก็อกธม (อ.โคกสูง)</option>
                            <option value="market-rong-kluea">ตลาดโรงเกลือ (อ.อรัญประเทศ)</option>
                            <option value="att-lalu">ละลุ แกรนด์แคนยอน (อ.ตาพระยา)</option>
                            <option value="att-tham-nam-khao-shiva">ถ้ำน้ำเขาศิวะ (อ.คลองหาด)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] text-zinc-400 block mb-1">จุดหมายปลายทาง (Destination):</label>
                          <select
                            value={routeTo}
                            onChange={e => setRouteTo(e.target.value)}
                            className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-zinc-950 border border-white/10 text-zinc-200 focus:border-emerald-500/60 outline-none"
                          >
                            <option value="att-khao-chakan">เขาฉกรรจ์ (อ.เขาฉกรรจ์)</option>
                            <option value="att-pangsida">อุทยานฯ ปางสีดา (อ.เมืองสระแก้ว)</option>
                            <option value="att-sdok-kok-thom">ปราสาทสด๊กก็อกธม (อ.โคกสูง)</option>
                            <option value="market-rong-kluea">ตลาดโรงเกลือ (อ.อรัญประเทศ)</option>
                            <option value="att-lalu">ละลุ แกรนด์แคนยอน (อ.ตาพระยา)</option>
                            <option value="att-tham-nam-khao-shiva">ถ้ำน้ำเขาศิวะ (อ.คลองหาด)</option>
                          </select>
                        </div>

                        {/* Calculated Travel Time Card */}
                        <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/[0.06] flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-zinc-400 block">ประมาณการขับรถ:</span>
                            <span className="text-xs font-semibold text-zinc-100">
                              ~{currentRouteCalc.km} กม. ({currentRouteCalc.min} นาที)
                            </span>
                          </div>
                          <a
                            href={getDirectRouteGmaps(fromPlaceObj, toPlaceObj)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer border border-white/10"
                          >
                            <span>นำทาง</span>
                            <ExternalLink className="w-3 h-3 text-zinc-400" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Matching Places Quick List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
                      <span>สถานที่ตรงเงื่อนไข ({filteredPlaces.length})</span>
                    </div>

                    <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                      {filteredPlaces.map(p => {
                        const isSelected = activePlace?.id === p.id;
                        const catConfig = getCategoryConfig(p.category);
                        const Icon = catConfig.icon;
                        return (
                          <button
                            key={p.id}
                            onClick={() => {
                              setActivePlace(p);
                              if (window.innerWidth < 768) setMobileTab('details');
                            }}
                            onMouseEnter={() => setHoveredPlace(p)}
                            onMouseLeave={() => setHoveredPlace(null)}
                            className={`w-full p-2 rounded-xl text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'bg-zinc-800/90 border border-white/10 text-white shadow-sm'
                                : 'bg-zinc-900/40 hover:bg-zinc-800/40 border border-transparent text-zinc-300'
                            }`}
                          >
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/5"
                              style={{ backgroundColor: `${catConfig.accent}15`, color: catConfig.accent }}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium truncate">{p.name}</p>
                              <p className="text-[10px] text-zinc-500 truncate">อ.{p.district}</p>
                            </div>
                            <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-zinc-300' : 'text-zinc-600'}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* ========================================================================= */}
          {/* 2. MAP CANVAS AREA (~70% OF WORKSPACE)                                   */}
          {/* ========================================================================= */}
          <main
            className={`flex-1 relative flex flex-col bg-[#0D0D10] overflow-hidden select-none ${
              mobileTab === 'map' ? 'flex' : 'hidden md:flex'
            }`}
          >
            {/* Elegant Minimal Dark Background */}
            <div className="absolute inset-0 z-0 bg-[#0A0A0E] overflow-hidden">
              {/* Subtle Linear / Apple Dot Matrix Grid */}
              <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.02),transparent_70%)]" />
            </div>

            {/* Interactive SVG Projection of Sa Kaeo Province */}
            <div className="relative z-10 w-full h-full flex items-center justify-center p-3 sm:p-6 overflow-hidden">
              <svg
                id="sakaeo-interactive-geo-canvas"
                viewBox="0 0 1000 650"
                className="w-full h-full max-h-[750px] transition-transform duration-300"
                style={{
                  transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`
                }}
              >
                <defs>
                  {/* Subtle clean linear shadow */}
                  <filter id="soft-pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.6" />
                  </filter>
                  <filter id="soft-selection-glow" x="-40%" y="-40%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#10b981" floodOpacity="0.4" />
                  </filter>

                  {/* Clean Highway Road Gradients */}
                  <linearGradient id="hwy-clean-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3F3F46" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#52525B" stopOpacity="0.7" />
                  </linearGradient>
                </defs>

                {/* 1. District Territorial Polygons / Zones */}
                <g id="district-zones-layer" className="opacity-90">
                  {SAKAEO_DISTRICTS.map(dist => {
                    const center = projectGeoToSvg(dist.center.lat, dist.center.lng);
                    const isSelectedDistrict = activeDistrict === dist.name;
                    return (
                      <g
                        key={dist.name}
                        onClick={() => setActiveDistrict(dist.name)}
                        className="cursor-pointer group"
                      >
                        {/* District Base Soft Region */}
                        <circle
                          cx={center.x}
                          cy={center.y}
                          r={isSelectedDistrict ? 62 : 48}
                          fill={isSelectedDistrict ? '#18181B' : '#121215'}
                          stroke={isSelectedDistrict ? '#10B981' : '#27272A'}
                          strokeWidth={isSelectedDistrict ? '1.5' : '1'}
                          strokeDasharray={isSelectedDistrict ? 'none' : '3 3'}
                          className="transition-all duration-300 group-hover:fill-[#1E1E22] group-hover:stroke-[#52525B]"
                        />
                        {/* District Centroid Label */}
                        <text
                          x={center.x}
                          y={center.y + 34}
                          textAnchor="middle"
                          className="text-[11px] font-medium fill-zinc-400 group-hover:fill-zinc-200 select-none pointer-events-none transition-colors"
                        >
                          อ.{dist.name}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* 2. Major Transport Arteries (Highway 33, 359, 317, 348) */}
                <g id="highway-arteries-layer" className="pointer-events-none">
                  {(() => {
                    const pMueang = projectGeoToSvg(13.814, 102.072);
                    const pWatthana = projectGeoToSvg(13.750, 102.312);
                    const pAran = projectGeoToSvg(13.693, 102.504);
                    const pKhokSung = projectGeoToSvg(13.842, 102.613);
                    const pTaPhraya = projectGeoToSvg(14.008, 102.738);
                    const pKhaoChakan = projectGeoToSvg(13.658, 102.083);
                    const pWangNamYen = projectGeoToSvg(13.502, 102.181);
                    const pKhlongHat = projectGeoToSvg(13.447, 102.308);
                    const pWangSombun = projectGeoToSvg(13.385, 102.162);

                    return (
                      <>
                        {/* Hwy 33 Primary Road */}
                        <path
                          d={`M ${pMueang.x} ${pMueang.y} L ${pWatthana.x} ${pWatthana.y} L ${pAran.x} ${pAran.y} L ${pKhokSung.x} ${pKhokSung.y} L ${pTaPhraya.x} ${pTaPhraya.y}`}
                          fill="none"
                          stroke="url(#hwy-clean-gradient)"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          className="opacity-60"
                        />
                        {/* Hwy 317 Southern Spine */}
                        <path
                          d={`M ${pMueang.x} ${pMueang.y} L ${pKhaoChakan.x} ${pKhaoChakan.y} L ${pWangNamYen.x} ${pWangNamYen.y} L ${pWangSombun.x} ${pWangSombun.y}`}
                          fill="none"
                          stroke="#3F3F46"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                          className="opacity-50"
                        />
                        {/* South East Connection */}
                        <path
                          d={`M ${pWangNamYen.x} ${pWangNamYen.y} L ${pKhlongHat.x} ${pKhlongHat.y} L ${pAran.x} ${pAran.y}`}
                          fill="none"
                          stroke="#3F3F46"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                          className="opacity-40"
                        />
                      </>
                    );
                  })()}
                </g>

                {/* 3. Refined Animated Active Route Line (When engaged) */}
                {showRouteLine && fromCoords && toCoords && fromPlaceObj.id !== toPlaceObj.id && (
                  <g id="animated-route-line-layer">
                    <line
                      x1={fromCoords.x}
                      y1={fromCoords.y}
                      x2={toCoords.x}
                      y2={toCoords.y}
                      stroke="#22D3EE"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                      className="opacity-90"
                    />

                    {/* Midpoint Distance & Time Glass Tag */}
                    {(() => {
                      const midX = (fromCoords.x + toCoords.x) / 2;
                      const midY = (fromCoords.y + toCoords.y) / 2 - 12;
                      return (
                        <g transform={`translate(${midX}, ${midY})`}>
                          <rect
                            x="-52"
                            y="-11"
                            width="104"
                            height="22"
                            rx="11"
                            fill="#18181B"
                            stroke="#3F3F46"
                            strokeWidth="1"
                            className="shadow-md"
                          />
                          <text
                            x="0"
                            y="4"
                            textAnchor="middle"
                            className="text-[10px] font-medium fill-zinc-200"
                          >
                            ~{currentRouteCalc.km} km ({currentRouteCalc.min}m)
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* 4. Minimalist Place Markers (Apple Maps Pin Style) */}
                <g id="place-markers-layer">
                  {filteredPlaces.map(place => {
                    const pos = projectGeoToSvg(place.coordinates.lat, place.coordinates.lng);
                    const isSelected = activePlace?.id === place.id;
                    const isHovered = hoveredPlace?.id === place.id;
                    const catConfig = getCategoryConfig(place.category);

                    return (
                      <g
                        key={place.id}
                        id={`map-geo-marker-${place.id}`}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => {
                          setActivePlace(place);
                          if (window.innerWidth < 768) setMobileTab('details');
                        }}
                        onMouseEnter={() => setHoveredPlace(place)}
                        onMouseLeave={() => setHoveredPlace(null)}
                        className="cursor-pointer group"
                      >
                        {/* Selected gentle pulse ring */}
                        {isSelected && (
                          <circle
                            cx="0"
                            cy="0"
                            r="18"
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="1.5"
                            className="animate-ping opacity-40"
                          />
                        )}

                        {/* Outer Pin Body */}
                        <circle
                          cx="0"
                          cy="0"
                          r={isSelected ? 13 : isHovered ? 11 : 9}
                          fill={isSelected ? '#10B981' : '#18181B'}
                          stroke={isSelected ? '#FFFFFF' : '#3F3F46'}
                          strokeWidth={isSelected ? '2' : '1.5'}
                          filter={isSelected ? 'url(#soft-selection-glow)' : 'url(#soft-pin-shadow)'}
                          className="transition-all duration-200"
                        />

                        {/* Center Icon Indicator Dot */}
                        <circle
                          cx="0"
                          cy="0"
                          r={isSelected ? 4.5 : 3.5}
                          fill={isSelected ? '#FFFFFF' : catConfig.accent}
                        />

                        {/* Hover / Selected Clean Pill Tooltip */}
                        {(isSelected || isHovered) && (
                          <g transform="translate(0, -22)" className="pointer-events-none select-none">
                            <rect
                              x="-65"
                              y="-18"
                              width="130"
                              height="20"
                              rx="10"
                              fill="#18181B"
                              stroke={isSelected ? '#10B981' : '#3F3F46'}
                              strokeWidth="1"
                              className="shadow-xl"
                            />
                            <text
                              x="0"
                              y="-4"
                              textAnchor="middle"
                              className="text-[10px] font-medium fill-white truncate max-w-[110px]"
                            >
                              {place.name.length > 16 ? place.name.slice(0, 16) + '...' : place.name}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Floating Top-Left Minimal Location Badge */}
            <div className="absolute top-4 left-4 z-20 pointer-events-none">
              <div className="px-3.5 py-2 rounded-2xl bg-[#18181B]/80 border border-white/[0.08] backdrop-blur-xl shadow-lg flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <div>
                  <p className="text-[11px] font-medium text-zinc-200">
                    {activePlace ? activePlace.name : 'จังหวัดสระแก้ว'}
                  </p>
                  {activePlace && (
                    <p className="text-[10px] text-zinc-500 font-normal">
                      อ.{activePlace.district} • GPS {activePlace.coordinates.lat.toFixed(3)}°N, {activePlace.coordinates.lng.toFixed(3)}°E
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Floating Bottom-Right Zoom & Pan Controls */}
            <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
              <button
                id="map-zoom-in-btn"
                onClick={() => setZoomLevel(prev => Math.min(prev + 0.25, 2.5))}
                className="w-9 h-9 rounded-2xl bg-[#18181B]/80 hover:bg-zinc-800 border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center backdrop-blur-xl shadow-lg transition-all cursor-pointer"
                title="ซูมเข้า"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                id="map-zoom-out-btn"
                onClick={() => setZoomLevel(prev => Math.max(prev - 0.25, 0.75))}
                className="w-9 h-9 rounded-2xl bg-[#18181B]/80 hover:bg-zinc-800 border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center backdrop-blur-xl shadow-lg transition-all cursor-pointer"
                title="ซูมออก"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                id="map-reset-view-btn"
                onClick={() => {
                  setZoomLevel(1);
                  setPanOffset({ x: 0, y: 0 });
                }}
                className="w-9 h-9 rounded-2xl bg-[#18181B]/80 hover:bg-zinc-800 border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center backdrop-blur-xl shadow-lg transition-all cursor-pointer"
                title="รีเซ็ตมุมมอง"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </main>

          {/* ========================================================================= */}
          {/* 3. RIGHT INFORMATION PANEL (~30% OF WORKSPACE)                           */}
          {/* ========================================================================= */}
          <aside
            className={`w-full md:w-[350px] lg:w-[420px] shrink-0 bg-[#111111]/90 border-t md:border-t-0 md:border-l border-white/[0.08] backdrop-blur-2xl flex flex-col overflow-y-auto ${
              mobileTab === 'details' ? 'flex flex-1' : 'hidden md:flex'
            }`}
          >
            {activePlace ? (
              <div id={`map-active-place-panel-${activePlace.id}`} className="flex flex-col h-full">
                {/* 1. Large Cover Image with Minimal Badges */}
                <div className="relative h-52 sm:h-56 w-full overflow-hidden bg-zinc-900 shrink-0">
                  <img
                    src={activePlaceGallery[activeImageIndex] || activePlaceGallery[0]}
                    alt={activePlace.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/30 to-transparent" />

                  {/* Top Floating Glass Badges */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
                    <span className="px-2.5 py-1 rounded-full bg-black/60 border border-white/10 text-white text-[11px] font-medium backdrop-blur-md">
                      อ.{activePlace.district}
                    </span>

                    <span className="px-2.5 py-1 rounded-full bg-black/60 border border-white/10 text-emerald-400 text-[11px] font-medium backdrop-blur-md flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      ข้อมูลจริง
                    </span>
                  </div>

                  {/* Image Navigation Dots */}
                  {activePlaceGallery.length > 1 && (
                    <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black/60 px-2 py-1 rounded-full border border-white/10 backdrop-blur-md">
                      {activePlaceGallery.map((_, gIdx) => (
                        <button
                          key={gIdx}
                          onClick={() => setActiveImageIndex(gIdx)}
                          className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                            activeImageIndex === gIdx ? 'bg-white w-3' : 'bg-zinc-500'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Content & Information Section */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col space-y-5">
                  {/* Title & Short Description */}
                  <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-white tracking-tight leading-snug">
                      {activePlace.name}
                    </h3>
                    <p className="text-xs text-zinc-400 font-normal mt-0.5">{activePlace.nameEn}</p>
                    <p className="text-xs text-zinc-300 leading-relaxed mt-3">
                      {activePlace.summary || activePlace.fullDescription}
                    </p>
                  </div>

                  {/* Key Metadata Cards */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {activePlace.openingHours && (
                      <div className="p-3 rounded-2xl bg-zinc-900/70 border border-white/[0.06] flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] text-zinc-500 block">เวลาทำการ</span>
                          <span className="font-medium text-zinc-200 leading-tight block truncate">
                            {activePlace.openingHours}
                          </span>
                        </div>
                      </div>
                    )}

                    {(activePlace.fee || activePlace.priceRange) && (
                      <div className="p-3 rounded-2xl bg-zinc-900/70 border border-white/[0.06] flex items-start gap-2.5">
                        <DollarSign className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] text-zinc-500 block">ค่าเข้า / ราคา</span>
                          <span className="font-medium text-zinc-200 leading-tight block truncate">
                            {activePlace.fee || activePlace.priceRange}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-3 rounded-2xl bg-zinc-900/70 border border-white/[0.06] flex items-start gap-2.5 col-span-2">
                      <MapPin className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] text-zinc-500 block">ที่อยู่และตำแหน่ง</span>
                        <span className="text-zinc-300 text-[11px] leading-tight block truncate">
                          {activePlace.address}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Highlights Bullet List */}
                  {activePlace.highlights && activePlace.highlights.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        ไฮไลต์สำคัญ
                      </span>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {activePlace.highlights.slice(0, 4).map((hl, hIdx) => (
                          <li key={hIdx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                            <span className="leading-snug">{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Gallery Thumbnails */}
                  {activePlaceGallery.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-zinc-400" />
                        ภาพถ่ายสถานที่ ({activePlaceGallery.length})
                      </span>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        {activePlaceGallery.map((imgUrl, iIdx) => (
                          <button
                            key={iIdx}
                            onClick={() => setActiveImageIndex(iIdx)}
                            className={`w-16 h-12 rounded-xl overflow-hidden shrink-0 border transition-all cursor-pointer ${
                              activeImageIndex === iIdx
                                ? 'border-emerald-400 ring-2 ring-emerald-400/30 scale-105'
                                : 'border-white/10 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Thumb ${iIdx}`}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Local Guide Tips */}
                  {activePlace.tips && activePlace.tips.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-white/[0.06] text-xs text-zinc-300 space-y-1">
                      <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                        💡 ข้อแนะนำสำหรับนักท่องเที่ยว
                      </span>
                      <p className="leading-relaxed text-[11px] text-zinc-400">
                        {activePlace.tips.join(' ')}
                      </p>
                    </div>
                  )}

                  {/* Action Buttons (Aligned Consistently) */}
                  <div className="pt-2 mt-auto flex flex-col sm:flex-row gap-2">
                    {onSelectPlaceToChat && (
                      <button
                        id={`chat-ask-ai-place-${activePlace.id}`}
                        onClick={() => {
                          onSelectPlaceToChat(
                            `ขอข้อมูลเชิงลึก แผนเที่ยว และข้อแนะนำการเดินทางสำหรับ "${activePlace.name}" อำเภอ${activePlace.district} จังหวัดสระแก้ว`
                          );
                          onClose();
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        <span>ให้ AI วางแผน & แนะนำ</span>
                      </button>
                    )}

                    <a
                      id={`gmaps-navigate-place-${activePlace.id}`}
                      href={getGoogleMapsUrl(activePlace)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-4 rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 border border-white/10 text-zinc-200 text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Navigation className="w-4 h-4 text-emerald-400" />
                      <span>เปิด Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500">
                <Compass className="w-10 h-10 mb-3 text-zinc-600" />
                <p className="text-sm font-medium text-zinc-400">เลือกสถานที่บนแผนที่</p>
                <p className="text-xs text-zinc-500 mt-1">เพื่อเปิดดูรายละเอียดและภาพถ่าย</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
