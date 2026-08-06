import React, { useState } from 'react';
import { KnowledgeItem, DistrictName, KnowledgeCategory } from '../types';
import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../data/sakaeoKnowledge';
import { getRealImageUrlsForPlace } from '../data/sakaeoRealPhotos';
import {
  BookOpen,
  Search,
  MapPin,
  Clock,
  DollarSign,
  ExternalLink,
  ShieldCheck,
  X,
  Navigation,
  MessageSquarePlus,
  Tag,
  Camera,
  CheckCircle2
} from 'lucide-react';

interface KnowledgeBaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAboutPlace: (placeName: string) => void;
  onOpenPhotoGallery?: (placeId?: string) => void;
}

export const KnowledgeBaseModal: React.FC<KnowledgeBaseModalProps> = ({
  isOpen,
  onClose,
  onAskAboutPlace,
  onOpenPhotoGallery,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictName | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory | 'all'>('all');
  const [selectedItemDetail, setSelectedItemDetail] = useState<KnowledgeItem | null>(null);

  if (!isOpen) return null;

  const categories: { id: KnowledgeCategory | 'all'; label: string; icon: string }[] = [
    { id: 'all', label: 'ทั้งหมด', icon: '🌐' },
    { id: 'attraction', label: 'สถานที่ท่องเที่ยว & ธรรมชาติ', icon: '🏞' },
    { id: 'food', label: 'ร้านอาหาร & ของกินญวน', icon: '🍜' },
    { id: 'cafe', label: 'คาเฟ่ & ชิลเอาท์', icon: '☕' },
    { id: 'hotel', label: 'โรงแรม & ที่พัก', icon: '🏨' },
    { id: 'history_temple', label: 'ปราสาทขอม & วัด', icon: '⛩' },
    { id: 'otop_market', label: 'ตลาดโรงเกลือ & OTOP', icon: '🛍' },
    { id: 'event_festival', label: 'งานเทศกาล & ผีเสื้อ', icon: '🎉' },
    { id: 'travel_transport', label: 'การเดินทาง & รถไฟ & ด่าน', icon: '🚗' },
    { id: 'emergency', label: 'รพ. & ฉุกเฉิน 24 ชม.', icon: '🚑' }
  ];

  const filteredItems = SAKAEO_KNOWLEDGE_BASE.filter(item => {
    const matchesDistrict = selectedDistrict === 'all' || item.district === selectedDistrict;
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesDistrict && matchesCategory && matchesSearch;
  });

  const getGoogleMapsUrl = (item: KnowledgeItem) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + ' ' + item.district + ' สระแก้ว')}`;
  };

  return (
    <div
      id="knowledge-base-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="knowledge-base-modal-content"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-[#171717] border border-[#2f2f2f] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-[#ececec]"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#2f2f2f] flex items-center justify-between bg-[#171717]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#212121] text-[#10a37f] flex items-center justify-center border border-[#2f2f2f] shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-bold text-[#ececec] flex items-center gap-2">
                Sakaeo Grounded Knowledge Base
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1a221f] text-[#10a37f] font-semibold border border-emerald-900/40">
                  {SAKAEO_KNOWLEDGE_BASE.length} พิกัดที่ตรวจสอบแล้ว
                </span>
              </h2>
              <p className="text-xs text-[#888]">
                ฐานข้อมูลจริงครอบคลุมทั้ง 9 อำเภอ พร้อมพิกัด GPS เวลาทำการ ค่าธรรมเนียม และเบอร์ติดต่อ
              </p>
            </div>
          </div>

          <button
            id="close-knowledge-base-btn"
            onClick={onClose}
            className="p-2 text-[#888] hover:text-[#ececec] rounded-lg hover:bg-[#212121] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 border-b border-[#2f2f2f] bg-[#171717] space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#666]" />
            <input
              id="kb-search-input"
              type="text"
              placeholder="ค้นหาชื่อสถานที่, ร้านอาหาร, แหนมเนือง, ปราสาท, ถ้ำ, ผีเสื้อ, โรงแรม..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#212121] border border-[#2f2f2f] text-xs md:text-sm text-[#ececec] placeholder-[#666] focus:outline-none focus:border-[#10a37f]"
            />
          </div>

          {/* District Pills Slider */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
            <button
              id="kb-filter-district-all"
              onClick={() => setSelectedDistrict('all')}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedDistrict === 'all'
                  ? 'bg-[#10a37f] text-white shadow-xs'
                  : 'bg-[#212121] text-[#888] border border-[#2f2f2f] hover:text-[#ececec] hover:bg-[#2a2a2a]'
              }`}
            >
              🗺 ทั้ง 9 อำเภอ
            </button>
            {SAKAEO_DISTRICTS.map(d => (
              <button
                key={d.name}
                id={`kb-filter-district-${d.name}`}
                onClick={() => setSelectedDistrict(d.name)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedDistrict === d.name
                    ? 'bg-[#10a37f] text-white shadow-xs'
                    : 'bg-[#212121] text-[#888] border border-[#2f2f2f] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                }`}
              >
                📍 {d.name}
              </button>
            ))}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
            {categories.map(c => (
              <button
                key={c.id}
                id={`kb-filter-category-${c.id}`}
                onClick={() => setSelectedCategory(c.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedCategory === c.id
                    ? 'bg-[#1a221f] text-[#10a37f] border border-emerald-900/50 shadow-xs'
                    : 'bg-[#212121] border border-[#2f2f2f] text-[#888] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                }`}
              >
                <span>{c.icon}</span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid */}
        <div className="p-5 overflow-y-auto flex-1 bg-[#171717]">
          <div className="text-xs text-[#888] mb-3 flex items-center justify-between">
            <span>พบทั้งหมด {filteredItems.length} รายการ</span>
            <span className="flex items-center gap-1 text-[#10a37f] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              ข้อมูลทั้งหมดผ่านการตรวจสอบจากหน่วยงานทางการ
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="text-center py-16 text-[#666]">
              <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">ไม่พบข้อมูลที่ตรงกับคำค้นหาหรือตัวกรอง</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map(item => {
                const realImages = getRealImageUrlsForPlace(item.id);
                const hasRealPhoto = realImages.length > 0;

                return (
                  <div
                    key={item.id}
                    id={`kb-item-card-${item.id}`}
                    className="rounded-xl bg-[#212121] border border-[#2f2f2f] hover:border-[#3f3f3f] shadow-xs transition-all flex flex-col justify-between group overflow-hidden"
                  >
                    {/* Real photo thumbnail header if available */}
                    {hasRealPhoto && (
                      <div
                        className="relative h-32 w-full overflow-hidden bg-slate-900 cursor-pointer"
                        onClick={() => {
                          if (onOpenPhotoGallery) {
                            onOpenPhotoGallery(item.id);
                            onClose();
                          }
                        }}
                      >
                        <img
                          src={realImages[0]}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#212121] via-[#212121]/30 to-transparent" />
                        <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold backdrop-blur-md">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          ภาพจริง
                        </div>
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-1.5 mb-1.5">
                          <h4 className="font-bold text-[#ececec] text-xs md:text-sm leading-snug group-hover:text-[#10a37f] transition-colors">
                            {item.name}
                          </h4>
                          <span className="shrink-0 px-2 py-0.5 rounded text-[10px] bg-[#171717] border border-[#2f2f2f] text-[#10a37f] font-semibold">
                            อ.{item.district}
                          </span>
                        </div>

                        <p className="text-[#aaa] text-xs line-clamp-3 mb-3 leading-relaxed">
                          {item.summary}
                        </p>

                        {/* Metadata details */}
                        <div className="space-y-1.5 text-[11px] text-[#888] mb-3">
                          {item.openingHours && (
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="truncate">{item.openingHours}</span>
                            </div>
                          )}
                          {(item.fee || item.priceRange) && (
                            <div className="flex items-center gap-1.5">
                              <DollarSign className="w-3 h-3 text-[#10a37f] shrink-0" />
                              <span className="truncate">{item.fee || item.priceRange}</span>
                            </div>
                          )}
                          {item.address && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                              <span className="truncate">{item.address}</span>
                            </div>
                          )}
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1 mb-3">
                          {item.tags.slice(0, 3).map((tag, tIdx) => (
                            <span
                              key={tIdx}
                              className="px-1.5 py-0.5 rounded text-[9px] bg-[#171717] text-[#777] border border-[#2f2f2f]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-3 border-t border-[#2f2f2f] flex items-center justify-between gap-1.5 mt-auto">
                        <button
                          id={`ask-ai-about-${item.id}`}
                          onClick={() => {
                            onAskAboutPlace(`ขอข้อมูลแบบละเอียดของ "${item.name}" ในอำเภอ${item.district} สระแก้ว ทั้งประวัติ ไฮไลต์ เวลาที่ควรไป และร้านอาหารใกล้เคียง`);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10a37f] hover:bg-[#0e906f] text-white text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          <MessageSquarePlus className="w-3 h-3" />
                          <span>ถาม AI</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {hasRealPhoto && onOpenPhotoGallery && (
                            <button
                              id={`view-photo-${item.id}`}
                              onClick={() => {
                                onOpenPhotoGallery(item.id);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#171717] hover:bg-[#2a2a2a] border border-[#2f2f2f] text-emerald-400 text-[11px] font-medium transition-colors cursor-pointer"
                              title="ดูภาพถ่ายจริง"
                            >
                              <Camera className="w-3 h-3" />
                              <span>ดูรูป ({realImages.length})</span>
                            </button>
                          )}

                          <a
                            id={`gmaps-nav-${item.id}`}
                            href={getGoogleMapsUrl(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#171717] hover:bg-[#2a2a2a] border border-[#2f2f2f] text-[#ececec] text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <Navigation className="w-3 h-3 text-[#10a37f]" />
                            <span>พิกัด</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
