import React, { useState } from 'react';
import { KnowledgeItem } from '../types';
import { ShieldCheck, MapPin, Clock, DollarSign, ExternalLink, ChevronDown, ChevronUp, Sparkles, Navigation } from 'lucide-react';

interface SourceCitationCardProps {
  sources?: KnowledgeItem[];
  confidenceScore?: number;
  category?: string;
  lastUpdated?: string;
  onSelectPlace?: (place: KnowledgeItem) => void;
}

export const SourceCitationCard: React.FC<SourceCitationCardProps> = ({
  sources,
  confidenceScore = 98,
  category,
  lastUpdated,
  onSelectPlace,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  if (!sources || sources.length === 0) {
    return null;
  }

  const categoryLabels: Record<string, string> = {
    attraction: '🏞 สถานที่ท่องเที่ยว',
    food: '🍜 ร้านอาหาร/ของกิน',
    cafe: '☕ คาเฟ่/เครื่องดื่ม',
    hotel: '🏨 โรงแรม/ที่พัก',
    history_temple: '⛩ ประวัติศาสตร์/วัด',
    otop_market: '🛍 OTOP/ตลาด',
    event_festival: '🎉 งานเทศกาล',
    travel_transport: '🚗 การเดินทาง/ด่าน',
    emergency: '🚑 ฉุกเฉิน/โรงพยาบาล'
  };

  const getGoogleMapsUrl = (item: KnowledgeItem) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + ' ' + item.district + ' สระแก้ว')}`;
  };

  return (
    <div id={`sources-citation-panel-${sources[0]?.id || 'main'}`} className="mt-4 pt-3 border-t border-[#2f2f2f] text-xs">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1a221f] text-emerald-400 font-medium border border-emerald-900/50 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ตรวจสอบแล้ว ({confidenceScore}% Confidence)
          </span>

          {category && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#212121] text-[#888] border border-[#2f2f2f] text-[11px]">
              {categoryLabels[category] || category}
            </span>
          )}

          {lastUpdated && (
            <span className="text-[#666] text-[11px]">
              อัปเดต: {lastUpdated}
            </span>
          )}
        </div>

        <button
          id={`toggle-sources-btn-${sources[0]?.id || 'main'}`}
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1 text-[#10a37f] hover:text-emerald-300 font-medium transition-colors cursor-pointer py-0.5 px-1.5 rounded hover:bg-[#212121]"
        >
          <span>{isExpanded ? 'ซ่อนแหล่งอ้างอิง' : `ดูแหล่งอ้างอิง (${sources.length} รายการ)`}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Citations Preview Chips */}
      {!isExpanded && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {sources.map((src, i) => (
            <button
              key={src.id || i}
              id={`citation-chip-${src.id}`}
              onClick={() => onSelectPlace?.(src)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#212121] hover:bg-[#2a2a2a] text-[#ccc] hover:text-[#ececec] border border-[#2f2f2f] transition-all text-left group cursor-pointer text-xs"
            >
              <MapPin className="w-3 h-3 text-[#10a37f] shrink-0" />
              <span className="font-medium truncate max-w-[200px]">{src.name}</span>
              <span className="text-[10px] text-[#666]">({src.district})</span>
            </button>
          ))}
        </div>
      )}

      {/* Expanded Details Cards */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-2.5">
          {sources.map((src, idx) => (
            <div
              key={src.id || idx}
              id={`citation-card-detail-${src.id}`}
              className="p-3.5 rounded-xl bg-[#171717] border border-[#2f2f2f] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-1 mb-1">
                  <h4 className="font-semibold text-[#ececec] text-xs leading-snug">
                    {idx + 1}. {src.name}
                  </h4>
                  <span className="shrink-0 px-2 py-0.5 rounded text-[10px] bg-[#212121] text-[#10a37f] border border-[#2f2f2f] font-medium">
                    {src.district}
                  </span>
                </div>

                <p className="text-[#999] text-[11px] line-clamp-2 mb-2 leading-relaxed">
                  {src.summary}
                </p>

                <div className="space-y-1 text-[11px] text-[#888] mb-2">
                  {src.openingHours && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="truncate">{src.openingHours}</span>
                    </div>
                  )}
                  {(src.fee || src.priceRange) && (
                    <div className="flex items-center gap-1.5">
                      <DollarSign className="w-3 h-3 text-[#10a37f] shrink-0" />
                      <span className="truncate">{src.fee || src.priceRange}</span>
                    </div>
                  )}
                  {src.address && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                      <span className="truncate">{src.address}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[#2f2f2f] flex items-center justify-between gap-2 mt-auto">
                <span className="text-[10px] text-[#666] truncate max-w-[130px]">
                  ที่มา: {src.verifiedSource}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onSelectPlace && (
                    <button
                      id={`inspect-place-btn-${src.id}`}
                      onClick={() => onSelectPlace(src)}
                      className="px-2 py-1 rounded bg-[#212121] border border-[#2f2f2f] hover:bg-[#2a2a2a] text-[#ececec] font-medium text-[10px] transition-colors cursor-pointer"
                    >
                      ดูพิกัด/ข้อมูล
                    </button>
                  )}
                  <a
                    id={`open-gmaps-link-${src.id}`}
                    href={getGoogleMapsUrl(src)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#10a37f] hover:bg-[#0e906f] text-white font-medium text-[10px] transition-colors cursor-pointer"
                  >
                    <Navigation className="w-2.5 h-2.5" />
                    <span>นำทาง</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
