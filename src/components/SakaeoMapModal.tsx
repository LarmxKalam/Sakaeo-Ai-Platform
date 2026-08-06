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
  Copy,
  Check,
  SlidersHorizontal,
  Map as MapIcon,
  ArrowRight,
  LocateFixed,
  Eye,
  ShieldCheck,
  Phone,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Calendar
} from 'lucide-react';

import { getRealImageUrlsForPlace } from '../data/sakaeoRealPhotos';

interface SakaeoMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlaceToChat?: (placeName: string) => void;
  selectedPlace?: KnowledgeItem | null;
}

// Category images fallback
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
    'https://images.unsplash.com/photo-1599818817290-7d7d06cb55eb?auto=format&fit=crop&w=1200&q=80'
  ];
}

// Distance & Travel Matrix between Sa Kaeo Hubs
const DISTANCE_MATRIX: Record<string, Record<string, { km: number; min: number }>> = {
  'att-pangsida': {
    'att-khao-chakan': { km: 42, min: 45 },
    'att-sdok-kok-thom': { km: 75, min: 65 },
    'att-lalu': { km: 85, min: 75 },
    'market-rong-kluea': { km: 68, min: 55 },
    'att-tham-nam-khao-shiva': { km: 65, min: 55 },
    'food-ยายต๊าม': { km: 58, min: 50 }
  },
  'att-khao-chakan': {
    'att-pangsida': { km: 42, min: 45 },
    'att-sdok-kok-thom': { km: 65, min: 55 },
    'att-lalu': { km: 90, min: 80 },
    'market-rong-kluea': { km: 58, min: 50 },
    'att-tham-nam-khao-shiva': { km: 38, min: 35 },
    'food-ยายต๊าม': { km: 54, min: 48 }
  },
  'att-sdok-kok-thom': {
    'att-pangsida': { km: 75, min: 65 },
    'att-khao-chakan': { km: 65, min: 55 },
    'att-lalu': { km: 32, min: 30 },
    'market-rong-kluea': { km: 35, min: 30 },
    'att-tham-nam-khao-shiva': { km: 70, min: 60 },
    'food-ยายต๊าม': { km: 34, min: 30 }
  },
  'market-rong-kluea': {
    'att-pangsida': { km: 68, min: 55 },
    'att-khao-chakan': { km: 58, min: 50 },
    'att-sdok-kok-thom': { km: 35, min: 30 },
    'att-lalu': { km: 52, min: 45 },
    'att-tham-nam-khao-shiva': { km: 48, min: 40 },
    'food-ยายต๊าม': { km: 6, min: 10 }
  },
  'att-lalu': {
    'att-pangsida': { km: 85, min: 75 },
    'att-khao-chakan': { km: 90, min: 80 },
    'att-sdok-kok-thom': { km: 32, min: 30 },
    'market-rong-kluea': { km: 52, min: 45 },
    'att-tham-nam-khao-shiva': { km: 85, min: 75 },
    'food-ยายต๊าม': { km: 50, min: 45 }
  }
};

function getDistanceEstimate(fromId: string, toId: string) {
  if (fromId === toId) return { km: 0, min: 0 };
  return DISTANCE_MATRIX[fromId]?.[toId] || DISTANCE_MATRIX[toId]?.[fromId] || { km: 38, min: 35 };
}

// Coordinate projection bounds for Sa Kaeo Province
const MAP_BOUNDS = {
  minLat: 13.20,
  maxLat: 14.22,
  minLng: 101.88,
  maxLng: 102.90,
};

function projectGeoToSvg(lat: number, lng: number, width: number = 1000, height: number = 680, pad: number = 65) {
  const normX = Math.max(0, Math.min(1, (lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)));
  const normY = Math.max(0, Math.min(1, 1 - (lat - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)));
  return {
    x: pad + normX * (width - pad * 2),
    y: pad + normY * (height - pad * 2)
  };
}

// District geographical boundary polygons with unique thematic tints and detailed metadata
interface DistrictPolygonData {
  name: DistrictName;
  nameEn: string;
  color: string;
  fillColor: string;
  strokeColor: string;
  labelX: number;
  labelY: number;
  path: string;
  highlight: string;
  areaKm2: string;
}

const DISTRICT_POLYGONS: DistrictPolygonData[] = [
  {
    name: 'เมืองสระแก้ว',
    nameEn: 'Mueang Sa Kaeo',
    color: '#10B981',
    fillColor: 'rgba(16, 185, 129, 0.08)',
    strokeColor: '#10B981',
    labelX: 240,
    labelY: 230,
    path: 'M 90,140 L 220,100 L 390,110 L 410,230 L 340,330 L 260,340 L 150,330 L 80,240 Z',
    highlight: 'อุทยานฯ ปางสีดา • เทศกาลดูผีเสื้อ • ศาลหลักเมือง',
    areaKm2: '1,957'
  },
  {
    name: 'วัฒนานคร',
    nameEn: 'Watthana Nakhon',
    color: '#06B6D4',
    fillColor: 'rgba(6, 182, 212, 0.08)',
    strokeColor: '#06B6D4',
    labelX: 470,
    labelY: 260,
    path: 'M 390,110 L 610,130 L 630,260 L 580,340 L 470,360 L 340,330 L 410,230 Z',
    highlight: 'อ่างเก็บน้ำพระปรง • ล่องแพ • ชมนกอ้ายงั่ว',
    areaKm2: '1,532'
  },
  {
    name: 'ตาพระยา',
    nameEn: 'Ta Phraya',
    color: '#F59E0B',
    fillColor: 'rgba(245, 158, 11, 0.08)',
    strokeColor: '#F59E0B',
    labelX: 740,
    labelY: 160,
    path: 'M 610,130 L 730,90 L 910,120 L 930,220 L 780,240 L 630,260 Z',
    highlight: 'ละลุ เสาดินแกรนด์แคนยอน • มรดกโลกผืนป่าดงใหญ่',
    areaKm2: '643'
  },
  {
    name: 'โคกสูง',
    nameEn: 'Khok Sung',
    color: '#8B5CF6',
    fillColor: 'rgba(139, 92, 246, 0.08)',
    strokeColor: '#8B5CF6',
    labelX: 760,
    labelY: 290,
    path: 'M 630,260 L 780,240 L 930,220 L 930,330 L 840,350 L 670,350 L 630,260 Z',
    highlight: 'ปราสาทสด๊กก็อกธม • อารยธรรมขอมโบราณ',
    areaKm2: '439'
  },
  {
    name: 'อรัญประเทศ',
    nameEn: 'Aranyaprathet',
    color: '#F43F5E',
    fillColor: 'rgba(244, 63, 94, 0.08)',
    strokeColor: '#F43F5E',
    labelX: 710,
    labelY: 400,
    path: 'M 580,340 L 670,350 L 840,350 L 900,380 L 870,440 L 760,450 L 590,440 Z',
    highlight: 'ตลาดโรงเกลือ • อาหารญวนดั้งเดิม • ด่านพรมแดนคลองลึก',
    areaKm2: '821'
  },
  {
    name: 'เขาฉกรรจ์',
    nameEn: 'Khao Chakan',
    color: '#22C55E',
    fillColor: 'rgba(34, 197, 94, 0.08)',
    strokeColor: '#22C55E',
    labelX: 240,
    labelY: 380,
    path: 'M 150,330 L 260,340 L 340,330 L 360,420 L 280,430 L 140,420 L 130,360 Z',
    highlight: 'เขาฉกรรจ์ • ค้างคาวนับล้านตัว • วัดถ้ำเขาฉกรรจ์',
    areaKm2: '774'
  },
  {
    name: 'วังน้ำเย็น',
    nameEn: 'Wang Nam Yen',
    color: '#3B82F6',
    fillColor: 'rgba(59, 130, 246, 0.08)',
    strokeColor: '#3B82F6',
    labelX: 260,
    labelY: 470,
    path: 'M 140,420 L 280,430 L 360,420 L 400,500 L 320,520 L 190,510 L 150,460 Z',
    highlight: 'สหกรณ์โคนมวังน้ำเย็น • ถ้ำเพชรโพธิ์ทอง',
    areaKm2: '695'
  },
  {
    name: 'คลองหาด',
    nameEn: 'Khlong Hat',
    color: '#A855F7',
    fillColor: 'rgba(168, 85, 247, 0.08)',
    strokeColor: '#A855F7',
    labelX: 570,
    labelY: 510,
    path: 'M 470,360 L 580,340 L 590,440 L 760,450 L 780,540 L 660,590 L 500,580 L 400,500 L 360,420 Z',
    highlight: 'ถ้ำน้ำเขาศิวะ (ลอยคอ 350 ม.) • สวนส้มโอหวานคลองหาด',
    areaKm2: '417'
  },
  {
    name: 'วังสมบูรณ์',
    nameEn: 'Wang Sombun',
    color: '#EAB308',
    fillColor: 'rgba(234, 179, 8, 0.08)',
    strokeColor: '#EAB308',
    labelX: 330,
    labelY: 580,
    path: 'M 190,510 L 320,520 L 400,500 L 500,580 L 450,640 L 260,640 L 180,590 Z',
    highlight: 'สวนทุเรียนสระแก้ว • เกษตรอินทรีย์ • วิถีชุมชนพอเพียง',
    areaKm2: '378'
  }
];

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
  const [hoveredDistrict, setHoveredDistrict] = useState<DistrictName | null>(null);

  // Map layer controls
  const [showDistricts, setShowDistricts] = useState<boolean>(true);
  const [showHighways, setShowHighways] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // UI state
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [mobileViewMode, setMobileViewMode] = useState<'map' | 'list' | 'route'>('map');
  const [mobileDrawerState, setMobileDrawerState] = useState<'collapsed' | 'peek' | 'expanded'>('peek');
  const [copiedGps, setCopiedGps] = useState<boolean>(false);

  // Route calculation states
  const [isRouteMode, setIsRouteMode] = useState<boolean>(false);
  const [routeFrom, setRouteFrom] = useState<string>('att-pangsida');
  const [routeTo, setRouteTo] = useState<string>('att-khao-chakan');

  // Sync selected place from props
  useEffect(() => {
    if (initialSelectedPlace) {
      setActivePlace(initialSelectedPlace);
      setActiveImageIndex(0);
      setMobileDrawerState('peek');
    }
  }, [initialSelectedPlace]);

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

  const handleCopyGps = (place: KnowledgeItem) => {
    navigator.clipboard.writeText(`${place.coordinates.lat}, ${place.coordinates.lng}`);
    setCopiedGps(true);
    setTimeout(() => setCopiedGps(false), 2000);
  };

  // Category Icon & Accent Mapping
  const getCategoryConfig = (cat: KnowledgeCategory) => {
    switch (cat) {
      case 'food':
        return {
          icon: UtensilsCrossed,
          label: 'ของกิน & อาหารญวน',
          accent: '#F59E0B',
          bgBadge: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        };
      case 'cafe':
        return {
          icon: Coffee,
          label: 'คาเฟ่ & ชิล',
          accent: '#EC4899',
          bgBadge: 'bg-pink-500/20 text-pink-300 border-pink-500/30'
        };
      case 'hotel':
        return {
          icon: Hotel,
          label: 'โรงแรม & ที่พัก',
          accent: '#818CF8',
          bgBadge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
        };
      case 'history_temple':
        return {
          icon: Landmark,
          label: 'วัด & ประวัติศาสตร์',
          accent: '#A78BFA',
          bgBadge: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
        };
      case 'otop_market':
        return {
          icon: ShoppingBag,
          label: 'ตลาด & ของฝาก',
          accent: '#10B981',
          bgBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
        };
      case 'attraction':
      default:
        return {
          icon: TreePine,
          label: 'ธรรมชาติ & ท่องเที่ยว',
          accent: '#06B6D4',
          bgBadge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
        };
    }
  };

  const activePlaceGallery = activePlace ? getPlaceGallery(activePlace) : [];

  return (
    <div
      id="sakaeo-map-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-2 md:p-4 lg:p-6 bg-black/85 backdrop-blur-md overflow-hidden font-sans text-zinc-100 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="sakaeo-map-window"
        onClick={e => e.stopPropagation()}
        className="w-full h-full max-w-[1600px] max-h-[100dvh] sm:max-h-[96vh] flex flex-col bg-[#0C0D11] sm:rounded-2xl border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden relative"
      >
        {/* ========================================================================= */}
        {/* 1. TOP HEADER & FILTER BAR                                                */}
        {/* ========================================================================= */}
        <header className="relative z-30 px-3 sm:px-5 py-2.5 bg-[#12131A]/95 border-b border-white/[0.08] backdrop-blur-xl flex flex-col gap-2 shrink-0">
          <div className="flex items-center justify-between gap-3">
            {/* Title & Stats */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight leading-none truncate">
                    แผนที่ท่องเที่ยวสระแก้ว 9 อำเภอ
                  </h2>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" /> ข้อมูลจริง {SAKAEO_KNOWLEDGE_BASE.length} พิกัด
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions & Layer Toggles */}
            <div className="flex items-center gap-1.5">
              {/* Search Toggle / Mini Input */}
              <div className="relative hidden md:block w-48 lg:w-60">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อสถานที่, อำเภอ..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/60 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Layer Toggles (Desktop) */}
              <div className="hidden lg:flex items-center gap-1 bg-zinc-900/80 p-0.5 rounded-xl border border-white/10 text-xs">
                <button
                  onClick={() => setShowDistricts(!showDistricts)}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 text-[11px] font-medium ${
                    showDistricts ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="เปิด/ปิด การแสดงขอบเขต 9 อำเภอ"
                >
                  <MapIcon className="w-3 h-3" />
                  <span>ขอบเขตอำเภอ</span>
                </button>
                <button
                  onClick={() => setShowHighways(!showHighways)}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 text-[11px] font-medium ${
                    showHighways ? 'bg-zinc-800 text-cyan-300 border border-cyan-500/30' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="เปิด/ปิด เส้นทางหลวงสายหลัก 33, 317, 348"
                >
                  <Route className="w-3 h-3" />
                  <span>เส้นทางหลัก</span>
                </button>
              </div>

              {/* Route Calc Mode Toggle */}
              <button
                onClick={() => setIsRouteMode(!isRouteMode)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all ${
                  isRouteMode
                    ? 'bg-cyan-500 text-zinc-950 shadow-md font-bold'
                    : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 border border-white/10'
                }`}
              >
                <Route className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">คำนวณระยะทาง</span>
              </button>

              {/* Toggle Sidebar (Desktop) */}
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className={`hidden md:flex p-1.5 rounded-xl text-xs transition-colors ${
                  isSidebarOpen ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-900 text-zinc-400'
                } border border-white/10`}
                title="ย่อ/ขยาย ข้อมูลสถานที่"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {/* Close Modal Button */}
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 border border-white/10 transition-colors"
                title="ปิดหน้าต่างแผนที่"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Filter Horizontal Scrollbar (Districts & Categories) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {/* All Districts Pill */}
            <button
              onClick={() => setActiveDistrict('all')}
              className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all shrink-0 ${
                activeDistrict === 'all'
                  ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                  : 'bg-zinc-900/90 text-zinc-400 hover:text-zinc-200 border border-white/5'
              }`}
            >
              ทุกอำเภอ ({SAKAEO_KNOWLEDGE_BASE.length})
            </button>

            {/* 9 District Quick Filter Buttons */}
            {DISTRICT_POLYGONS.map(dist => {
              const isSelected = activeDistrict === dist.name;
              const placeCount = SAKAEO_KNOWLEDGE_BASE.filter(p => p.district === dist.name).length;
              return (
                <button
                  key={dist.name}
                  onClick={() => setActiveDistrict(dist.name)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border-white/5'
                  }`}
                  style={{
                    borderColor: isSelected ? dist.color : undefined
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: dist.color }}
                  />
                  <span>อ.{dist.name}</span>
                  <span className="text-[10px] opacity-60">({placeCount})</span>
                </button>
              );
            })}

            <div className="w-px h-4 bg-white/10 shrink-0 mx-1" />

            {/* Category Quick Chips */}
            {[
              { id: 'all', label: 'ทุกประเภท', icon: Layers },
              { id: 'attraction', label: 'ท่องเที่ยว', icon: TreePine },
              { id: 'food', label: 'ของกิน', icon: UtensilsCrossed },
              { id: 'cafe', label: 'คาเฟ่', icon: Coffee },
              { id: 'history_temple', label: 'วัด/ประวัติศาสตร์', icon: Landmark },
              { id: 'otop_market', label: 'ตลาด/ของฝาก', icon: ShoppingBag }
            ].map(cat => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all shrink-0 flex items-center gap-1 border ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border-white/5'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}

            {/* Hidden Gems Toggle Pill */}
            <button
              onClick={() => setOnlyHiddenGems(!onlyHiddenGems)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all shrink-0 flex items-center gap-1 border ${
                onlyHiddenGems
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border-white/5'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Unseen</span>
            </button>
          </div>
        </header>

        {/* Mobile Search Bar for Small Screens */}
        <div className="md:hidden px-3 py-1.5 bg-[#12131A] border-b border-white/[0.06] flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="ค้นหา เช่น ปางสีดา, ยายต๊าม, ละลุ..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1 rounded-lg bg-zinc-900 border border-white/10 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="text-[11px] text-zinc-400 shrink-0">พบ {filteredPlaces.length} แห่ง</span>
        </div>

        {/* ========================================================================= */}
        {/* 2. MAIN BODY (MAP CANVAS + SIDEBAR / MOBILE DRAWER)                       */}
        {/* ========================================================================= */}
        <div className="flex-1 relative flex overflow-hidden">
          {/* MAP CANVAS AREA */}
          <main className="flex-1 relative flex flex-col bg-[#0A0B10] overflow-hidden select-none">
            {/* Background Grid Accent */}
            <div className="absolute inset-0 z-0 bg-[#08090D] overflow-hidden pointer-events-none">
              <div className="absolute inset-0 opacity-[0.05] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px]" />
              <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-emerald-500/[0.02] rounded-full blur-3xl" />
              <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] bg-cyan-500/[0.02] rounded-full blur-3xl" />
            </div>

            {/* Route Planning Floating Panel (When Route Mode is ON) */}
            {isRouteMode && (
              <div className="absolute top-3 left-3 right-3 sm:right-auto sm:w-96 z-20 p-3 rounded-2xl bg-zinc-950/90 border border-cyan-500/30 backdrop-blur-xl shadow-2xl animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Route className="w-4 h-4 text-cyan-400" />
                    คำนวณเส้นทาง & ระยะทางขับรถ
                  </span>
                  <button
                    onClick={() => setIsRouteMode(false)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-0.5">จุดเริ่มต้น (Origin):</label>
                    <select
                      value={routeFrom}
                      onChange={e => setRouteFrom(e.target.value)}
                      className="w-full py-1 px-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200 text-xs focus:outline-none focus:border-cyan-500"
                    >
                      {SAKAEO_KNOWLEDGE_BASE.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} (อ.{p.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-0.5">จุดหมายปลายทาง (Destination):</label>
                    <select
                      value={routeTo}
                      onChange={e => setRouteTo(e.target.value)}
                      className="w-full py-1 px-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200 text-xs focus:outline-none focus:border-cyan-500"
                    >
                      {SAKAEO_KNOWLEDGE_BASE.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} (อ.{p.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Calculated summary card */}
                  <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-white/10 flex items-center justify-between mt-1">
                    <div>
                      <span className="text-[10px] text-zinc-400 block">ระยะทาง & เวลาขับขี่</span>
                      <span className="text-xs font-bold text-emerald-300">
                        ~{currentRouteCalc.km} กม. • ประมาณ {currentRouteCalc.min} นาที
                      </span>
                    </div>
                    <a
                      href={getDirectRouteGmaps(fromPlaceObj, toPlaceObj)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                    >
                      <span>เปิด GPS</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Interactive SVG Projection of Sa Kaeo Province */}
            <div className="relative z-10 w-full h-full flex items-center justify-center p-2 sm:p-4 overflow-hidden">
              <svg
                id="sakaeo-geo-svg-canvas"
                viewBox="0 0 1000 680"
                className="w-full h-full max-h-[85vh] transition-transform duration-300"
                style={{
                  transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`
                }}
              >
                <defs>
                  {/* Subtle clean shadows & glows */}
                  <filter id="map-pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.7" />
                  </filter>
                  <filter id="active-pin-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#10b981" floodOpacity="0.6" />
                  </filter>

                  {/* Gradient for major highways */}
                  <linearGradient id="hwy-primary-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#818CF8" stopOpacity="0.8" />
                  </linearGradient>
                </defs>

                {/* ========================================================= */}
                {/* LAYER 1: DISTRICT BOUNDARY POLYGONS (9 อำเภอ)             */}
                {/* ========================================================= */}
                {showDistricts && (
                  <g id="sakaeo-district-boundaries" className="transition-opacity duration-300">
                    {DISTRICT_POLYGONS.map(dist => {
                      const isSelected = activeDistrict === dist.name;
                      const isHovered = hoveredDistrict === dist.name;
                      return (
                        <g
                          key={dist.name}
                          onClick={() => {
                            setActiveDistrict(activeDistrict === dist.name ? 'all' : dist.name);
                          }}
                          onMouseEnter={() => setHoveredDistrict(dist.name)}
                          onMouseLeave={() => setHoveredDistrict(null)}
                          className="cursor-pointer group"
                        >
                          {/* Polygon shape */}
                          <path
                            d={dist.path}
                            fill={isSelected ? `${dist.color}25` : isHovered ? `${dist.color}15` : dist.fillColor}
                            stroke={isSelected ? dist.color : isHovered ? dist.color : '#2A2D3A'}
                            strokeWidth={isSelected ? '2.5' : isHovered ? '2' : '1.2'}
                            strokeDasharray={isSelected ? 'none' : '4 3'}
                            className="transition-all duration-200"
                          />

                          {/* District Name Label & Badge */}
                          {showLabels && (
                            <g transform={`translate(${dist.labelX}, ${dist.labelY})`}>
                              <rect
                                x="-52"
                                y="-12"
                                width="104"
                                height="24"
                                rx="12"
                                fill="#11131A"
                                stroke={isSelected ? dist.color : '#333745'}
                                strokeWidth={isSelected ? '1.5' : '1'}
                                className="shadow-md transition-all group-hover:fill-[#1A1D26]"
                              />
                              <circle
                                cx="-40"
                                cy="0"
                                r="3.5"
                                fill={dist.color}
                              />
                              <text
                                x="-30"
                                y="3.5"
                                className="text-[10px] font-bold fill-zinc-200 select-none pointer-events-none tracking-tight"
                              >
                                อ.{dist.name}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* ========================================================= */}
                {/* LAYER 2: HIGHWAY & TRANSPORTATION NETWORK (เส้นทางหลวง)   */}
                {/* ========================================================= */}
                {showHighways && (
                  <g id="sakaeo-highways" className="pointer-events-none transition-opacity duration-300">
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
                          {/* Highway 33 (Suwannasorn - East-West main artery) */}
                          <path
                            d={`M 90,260 L ${pMueang.x} ${pMueang.y} L ${pWatthana.x} ${pWatthana.y} L ${pAran.x} ${pAran.y} L 870,410`}
                            fill="none"
                            stroke="url(#hwy-primary-gradient)"
                            strokeWidth="2.5"
                            strokeDasharray="6 3"
                            className="opacity-75"
                          />
                          {/* Highway 317 (North-South spine to Chanthaburi) */}
                          <path
                            d={`M ${pMueang.x} ${pMueang.y} L ${pKhaoChakan.x} ${pKhaoChakan.y} L ${pWangNamYen.x} ${pWangNamYen.y} L ${pWangSombun.x} ${pWangSombun.y} L 320,650`}
                            fill="none"
                            stroke="#64748B"
                            strokeWidth="2"
                            strokeDasharray="5 3"
                            className="opacity-60"
                          />
                          {/* Highway 348 (Aranyaprathet -> Khok Sung -> Ta Phraya -> Buriram) */}
                          <path
                            d={`M ${pAran.x} ${pAran.y} L ${pKhokSung.x} ${pKhokSung.y} L ${pTaPhraya.x} ${pTaPhraya.y} L 840,90`}
                            fill="none"
                            stroke="#64748B"
                            strokeWidth="2"
                            strokeDasharray="5 3"
                            className="opacity-60"
                          />
                          {/* Highway 3067/3395 (Wang Nam Yen -> Khlong Hat -> Aranyaprathet) */}
                          <path
                            d={`M ${pWangNamYen.x} ${pWangNamYen.y} L ${pKhlongHat.x} ${pKhlongHat.y} L ${pAran.x} ${pAran.y}`}
                            fill="none"
                            stroke="#64748B"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                            className="opacity-50"
                          />

                          {/* Highway Label Badges */}
                          <g transform="translate(360, 315)">
                            <rect x="-18" y="-7" width="36" height="14" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="0.8" />
                            <text x="0" y="3" textAnchor="middle" className="text-[8px] font-bold fill-sky-300">ทล.33</text>
                          </g>
                          <g transform="translate(250, 480)">
                            <rect x="-18" y="-7" width="36" height="14" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="0.8" />
                            <text x="0" y="3" textAnchor="middle" className="text-[8px] font-bold fill-slate-300">ทล.317</text>
                          </g>
                          <g transform="translate(770, 220)">
                            <rect x="-18" y="-7" width="36" height="14" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="0.8" />
                            <text x="0" y="3" textAnchor="middle" className="text-[8px] font-bold fill-slate-300">ทล.348</text>
                          </g>
                        </>
                      );
                    })()}
                  </g>
                )}

                {/* ========================================================= */}
                {/* LAYER 3: ACTIVE ROUTE LINE (When route mode or 2 points)  */}
                {/* ========================================================= */}
                {isRouteMode && fromCoords && toCoords && fromPlaceObj.id !== toPlaceObj.id && (
                  <g id="active-calculated-route">
                    <line
                      x1={fromCoords.x}
                      y1={fromCoords.y}
                      x2={toCoords.x}
                      y2={toCoords.y}
                      stroke="#22D3EE"
                      strokeWidth="3"
                      strokeDasharray="8 5"
                      className="opacity-90 animate-pulse"
                    />

                    {/* Route Midpoint Indicator */}
                    {(() => {
                      const midX = (fromCoords.x + toCoords.x) / 2;
                      const midY = (fromCoords.y + toCoords.y) / 2 - 12;
                      return (
                        <g transform={`translate(${midX}, ${midY})`}>
                          <rect
                            x="-55"
                            y="-11"
                            width="110"
                            height="22"
                            rx="11"
                            fill="#090A0F"
                            stroke="#22D3EE"
                            strokeWidth="1.5"
                            className="shadow-xl"
                          />
                          <text
                            x="0"
                            y="4"
                            textAnchor="middle"
                            className="text-[10px] font-bold fill-cyan-200"
                          >
                            ~{currentRouteCalc.km} km ({currentRouteCalc.min}m)
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* ========================================================= */}
                {/* LAYER 4: PLACE MARKERS (33 พิกัดสถานที่จริง)              */}
                {/* ========================================================= */}
                <g id="sakaeo-place-markers">
                  {filteredPlaces.map(place => {
                    const pos = projectGeoToSvg(place.coordinates.lat, place.coordinates.lng);
                    const isSelected = activePlace?.id === place.id;
                    const isHovered = hoveredPlace?.id === place.id;
                    const catConfig = getCategoryConfig(place.category);

                    return (
                      <g
                        key={place.id}
                        id={`map-marker-${place.id}`}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => {
                          setActivePlace(place);
                          setMobileDrawerState('peek');
                        }}
                        onMouseEnter={() => setHoveredPlace(place)}
                        onMouseLeave={() => setHoveredPlace(null)}
                        className="cursor-pointer group"
                      >
                        {/* Ping ripple effect on active pin */}
                        {isSelected && (
                          <circle
                            cx="0"
                            cy="0"
                            r="18"
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="1.5"
                            className="animate-ping opacity-50"
                          />
                        )}

                        {/* Outer Pin Body */}
                        <circle
                          cx="0"
                          cy="0"
                          r={isSelected ? 14 : isHovered ? 12 : 9}
                          fill={isSelected ? '#10B981' : '#14161F'}
                          stroke={isSelected ? '#FFFFFF' : catConfig.accent}
                          strokeWidth={isSelected ? '2' : '1.5'}
                          filter={isSelected ? 'url(#active-pin-glow)' : 'url(#map-pin-shadow)'}
                          className="transition-all duration-200"
                        />

                        {/* Inner Dot Accent */}
                        <circle
                          cx="0"
                          cy="0"
                          r={isSelected ? 4.5 : 3.5}
                          fill={isSelected ? '#FFFFFF' : catConfig.accent}
                        />

                        {/* Hover Tooltip / Selected Label Card */}
                        {(isSelected || isHovered) && (
                          <g transform="translate(0, -22)" className="pointer-events-none select-none">
                            <rect
                              x="-75"
                              y="-20"
                              width="150"
                              height="22"
                              rx="11"
                              fill="#12131A"
                              stroke={isSelected ? '#10B981' : '#4B5563'}
                              strokeWidth="1"
                              className="shadow-2xl"
                            />
                            <text
                              x="0"
                              y="-5"
                              textAnchor="middle"
                              className="text-[10px] font-bold fill-white truncate max-w-[130px]"
                            >
                              {place.name.length > 18 ? place.name.slice(0, 18) + '...' : place.name}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Floating Top-Left Minimal District / Selection Indicator */}
            <div className="absolute top-3 left-3 z-20 pointer-events-none hidden sm:block">
              <div className="px-3 py-1.5 rounded-xl bg-zinc-950/85 border border-white/10 backdrop-blur-md shadow-lg flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-zinc-300 font-medium">
                  {activeDistrict === 'all' ? 'สระแก้วทั้ง 9 อำเภอ' : `อำเภอ${activeDistrict}`}
                </span>
                <span className="text-[10px] text-zinc-500">• {filteredPlaces.length} สถานที่</span>
              </div>
            </div>

            {/* Floating Bottom-Right Zoom & View Controls */}
            <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
              <button
                onClick={() => setZoomLevel(prev => Math.min(prev + 0.25, 2.5))}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center justify-center backdrop-blur-md shadow-lg transition-all"
                title="ซูมเข้า (+)"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel(prev => Math.max(prev - 0.25, 0.75))}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center justify-center backdrop-blur-md shadow-lg transition-all"
                title="ซูมออก (-)"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setZoomLevel(1);
                  setPanOffset({ x: 0, y: 0 });
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center justify-center backdrop-blur-md shadow-lg transition-all"
                title="รีเซ็ตมุมมอง"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </main>

          {/* ========================================================================= */}
          {/* 3. RIGHT DETAILS SIDEBAR (DESKTOP)                                       */}
          {/* ========================================================================= */}
          {isSidebarOpen && activePlace && (
            <aside
              id="sakaeo-place-details-sidebar"
              className="hidden md:flex w-[360px] lg:w-[410px] shrink-0 bg-[#12131A] border-l border-white/[0.08] flex-col overflow-y-auto z-20 transition-all duration-300"
            >
              {/* Cover Image & Gallery Lightbox */}
              <div className="relative h-48 sm:h-52 w-full bg-zinc-900 shrink-0 overflow-hidden">
                <img
                  src={activePlaceGallery[activeImageIndex] || activePlaceGallery[0]}
                  alt={activePlace.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12131A] via-transparent to-black/40" />

                {/* Top Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                  <span className="px-2.5 py-0.5 rounded-full bg-black/70 border border-white/10 text-white text-[11px] font-semibold backdrop-blur-md">
                    อ.{activePlace.district}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10.5px] font-medium backdrop-blur-md flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    พิกัด GPS จริง
                  </span>
                </div>

                {/* Gallery Mini Dots */}
                {activePlaceGallery.length > 1 && (
                  <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 bg-black/60 px-2 py-0.5 rounded-full border border-white/10 backdrop-blur-md">
                    {activePlaceGallery.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`w-1.5 h-1.5 rounded-full transition-all ${
                          activeImageIndex === idx ? 'bg-emerald-400 w-3' : 'bg-zinc-500'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Place Information Content */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col space-y-4">
                {/* Title & Category Badge */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getCategoryConfig(activePlace.category).bgBadge}`}>
                      {getCategoryConfig(activePlace.category).label}
                    </span>
                    {activePlace.tags.some(t => ['Hidden Gems', 'Unseen'].includes(t)) && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" /> Unseen
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                    {activePlace.name}
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{activePlace.nameEn}</p>
                  <p className="text-xs text-zinc-300 leading-relaxed mt-2.5">
                    {activePlace.summary || activePlace.fullDescription}
                  </p>
                </div>

                {/* Key Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {activePlace.openingHours && (
                    <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-white/5 flex items-start gap-2">
                      <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-zinc-500 block">เวลาทำการ</span>
                        <span className="font-semibold text-zinc-200 text-[11px] leading-tight block truncate">
                          {activePlace.openingHours}
                        </span>
                      </div>
                    </div>
                  )}

                  {(activePlace.fee || activePlace.priceRange) && (
                    <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-white/5 flex items-start gap-2">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-zinc-500 block">ค่าเข้า / ราคา</span>
                        <span className="font-semibold text-zinc-200 text-[11px] leading-tight block truncate">
                          {activePlace.fee || activePlace.priceRange}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Address & GPS Coordinate with 1-Click Copy */}
                  <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-white/5 col-span-2 flex items-center justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-zinc-500 block">พิกัด GPS</span>
                        <span className="text-zinc-300 text-[11px] font-mono leading-tight block truncate">
                          {activePlace.coordinates.lat.toFixed(4)}°N, {activePlace.coordinates.lng.toFixed(4)}°E
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleCopyGps(activePlace)}
                      className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-medium flex items-center gap-1 shrink-0 transition-colors border border-white/10"
                      title="คัดลอกพิกัด GPS"
                    >
                      {copiedGps ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedGps ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                    </button>
                  </div>
                </div>

                {/* Highlights List */}
                {activePlace.highlights && activePlace.highlights.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      ไฮไลต์สำคัญ
                    </span>
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {activePlace.highlights.slice(0, 3).map((hl, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                          <span className="leading-snug text-[11.5px]">{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Best Time & Tips */}
                {activePlace.bestTime && (
                  <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-white/5 text-xs text-zinc-300 space-y-0.5">
                    <span className="text-[10px] text-zinc-500 font-semibold block">ช่วงเวลาแนะนำท่องเที่ยว</span>
                    <span className="text-[11.5px] text-zinc-200">{activePlace.bestTime}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 mt-auto flex flex-col gap-2">
                  <a
                    id={`desktop-gmaps-btn-${activePlace.id}`}
                    href={getGoogleMapsUrl(activePlace)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 fill-zinc-950" />
                    <span>เปิด Google Maps นำทาง</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>

                  {onSelectPlaceToChat && (
                    <button
                      id={`desktop-ask-ai-btn-${activePlace.id}`}
                      onClick={() => {
                        onSelectPlaceToChat(
                          `ขอข้อมูลเชิงลึก แผนเที่ยว และข้อแนะนำการเดินทางสำหรับ "${activePlace.name}" อำเภอ${activePlace.district} จังหวัดสระแก้ว`
                        );
                        onClose();
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 font-medium text-xs border border-white/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4 text-cyan-400" />
                      <span>ถาม AI ผู้ช่วยท้องถิ่นเกี่ยวกับที่นี่</span>
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}

          {/* ========================================================================= */}
          {/* 4. MOBILE BOTTOM SHEET DRAWER (MOBILE-FIRST)                              */}
          {/* ========================================================================= */}
          {activePlace && (
            <div
              id="mobile-place-drawer"
              className={`md:hidden absolute bottom-0 left-0 right-0 z-30 bg-[#12131A] border-t border-white/15 rounded-t-2xl shadow-[0_-12px_40px_rgba(0,0,0,0.9)] transition-all duration-300 ${
                mobileDrawerState === 'collapsed'
                  ? 'translate-y-[calc(100%-48px)]'
                  : mobileDrawerState === 'peek'
                  ? 'max-h-[220px]'
                  : 'max-h-[75vh] overflow-y-auto'
              }`}
            >
              {/* Drawer Drag Handle Bar */}
              <div
                className="w-full py-2 flex flex-col items-center justify-center cursor-pointer select-none"
                onClick={() => {
                  setMobileDrawerState(
                    mobileDrawerState === 'peek' ? 'expanded' : mobileDrawerState === 'expanded' ? 'peek' : 'peek'
                  );
                }}
              >
                <div className="w-10 h-1 rounded-full bg-zinc-600 mb-1" />
              </div>

              <div className="px-4 pb-4">
                {/* Peek View: Place Name, District, Hours, and Action Buttons */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-zinc-800 text-emerald-400 border border-emerald-500/30">
                        อ.{activePlace.district}
                      </span>
                      <span className="text-[10px] text-zinc-400 truncate">
                        {activePlace.openingHours || 'เปิดบริการทุกวัน'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white truncate mt-0.5">
                      {activePlace.name}
                    </h3>
                  </div>

                  <button
                    onClick={() => setMobileDrawerState(mobileDrawerState === 'expanded' ? 'peek' : 'expanded')}
                    className="p-1 rounded-lg bg-zinc-800 text-zinc-300 text-xs flex items-center gap-1 border border-white/10 shrink-0"
                  >
                    <span>{mobileDrawerState === 'expanded' ? 'ย่อ' : 'รายละเอียด'}</span>
                    {mobileDrawerState === 'expanded' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Expanded Details Section */}
                {mobileDrawerState === 'expanded' && (
                  <div className="mt-3 space-y-3 pt-3 border-t border-white/10 animate-in fade-in duration-150">
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {activePlace.summary || activePlace.fullDescription}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-xl bg-zinc-900 border border-white/5">
                        <span className="text-[10px] text-zinc-500 block">ค่าเข้าชม / ราคา</span>
                        <span className="font-medium text-zinc-200 text-[11px]">
                          {activePlace.fee || activePlace.priceRange || 'ฟรี'}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-zinc-900 border border-white/5">
                        <span className="text-[10px] text-zinc-500 block">ช่วงเวลาแนะนำ</span>
                        <span className="font-medium text-zinc-200 text-[11px] truncate block">
                          {activePlace.bestTime || 'ตลอดทั้งปี'}
                        </span>
                      </div>
                    </div>

                    {activePlace.highlights && activePlace.highlights.length > 0 && (
                      <div className="space-y-1 text-xs text-zinc-300">
                        <span className="font-semibold text-zinc-200 text-[11px] block">ไฮไลต์:</span>
                        {activePlace.highlights.slice(0, 2).map((h, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1 shrink-0" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Quick Action Navigation Bar */}
                <div className="mt-3 flex items-center gap-2">
                  <a
                    id={`mobile-gmaps-btn-${activePlace.id}`}
                    href={getGoogleMapsUrl(activePlace)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 fill-zinc-950" />
                    <span>นำทาง GPS</span>
                  </a>

                  {onSelectPlaceToChat && (
                    <button
                      id={`mobile-ask-ai-btn-${activePlace.id}`}
                      onClick={() => {
                        onSelectPlaceToChat(
                          `ขอข้อมูลเชิงลึก แผนเที่ยว และข้อแนะนำการเดินทางสำหรับ "${activePlace.name}" อำเภอ${activePlace.district} จังหวัดสระแก้ว`
                        );
                        onClose();
                      }}
                      className="py-2.5 px-3 rounded-xl bg-zinc-800 text-zinc-200 font-medium text-xs border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5 text-cyan-400" />
                      <span>ถาม AI</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
