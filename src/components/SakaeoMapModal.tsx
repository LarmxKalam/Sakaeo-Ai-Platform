import React, { useState } from 'react';
import { KnowledgeItem, DistrictName } from '../types';
import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../data/sakaeoKnowledge';
import { MapPin, Navigation, Compass, ExternalLink, X, Clock, DollarSign, MessageSquarePlus, ChevronRight } from 'lucide-react';

interface SakaeoMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlaceToChat?: (placeName: string) => void;
  selectedPlace?: KnowledgeItem | null;
}

export const SakaeoMapModal: React.FC<SakaeoMapModalProps> = ({
  isOpen,
  onClose,
  onSelectPlaceToChat,
  selectedPlace: initialSelectedPlace,
}) => {
  const [activeDistrict, setActiveDistrict] = useState<DistrictName | 'all'>('all');
  const [activePlace, setActivePlace] = useState<KnowledgeItem | null>(
    initialSelectedPlace || SAKAEO_KNOWLEDGE_BASE[0]
  );
  const [routeFrom, setRouteFrom] = useState<string>('att-pangsida');
  const [routeTo, setRouteTo] = useState<string>('att-khao-chakan');

  if (!isOpen) return null;

  const filteredPlaces = SAKAEO_KNOWLEDGE_BASE.filter(p =>
    activeDistrict === 'all' || p.district === activeDistrict
  );

  // Approximate distance lookup between key hubs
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

  const getDistanceEstimate = (fromId: string, toId: string) => {
    if (fromId === toId) return { km: 0, min: 0 };
    return DISTANCE_MATRIX[fromId]?.[toId] || { km: 45, min: 40 };
  };

  const currentRouteCalc = getDistanceEstimate(routeFrom, routeTo);

  const getGoogleMapsUrl = (item: KnowledgeItem) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + ' ' + item.district + ' สระแก้ว')}`;
  };

  const getDirectRouteGmaps = (fromItem: KnowledgeItem, toItem: KnowledgeItem) => {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fromItem.name + ' สระแก้ว')}&destination=${encodeURIComponent(toItem.name + ' สระแก้ว')}`;
  };

  const fromPlaceObj = SAKAEO_KNOWLEDGE_BASE.find(p => p.id === routeFrom) || SAKAEO_KNOWLEDGE_BASE[0];
  const toPlaceObj = SAKAEO_KNOWLEDGE_BASE.find(p => p.id === routeTo) || SAKAEO_KNOWLEDGE_BASE[1];

  return (
    <div
      id="sakaeo-map-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="sakaeo-map-modal-content"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-[#171717] border border-[#2f2f2f] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-[#ececec]"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#2f2f2f] flex items-center justify-between bg-[#171717]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#212121] text-[#10a37f] flex items-center justify-center border border-[#2f2f2f] shadow-sm">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-bold text-[#ececec] flex items-center gap-2">
                แผนที่เชิงลึก 9 อำเภอ & คำนวณระยะทาง
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1a221f] text-[#10a37f] border border-emerald-900/40 font-semibold">
                  พิกัด GPS จริง
                </span>
              </h2>
              <p className="text-xs text-[#888]">
                สำรวจพิกัดสถานที่ท่องเที่ยว ร้านอาหาร โรงแรม และคำนวณเวลาขับรถระหว่างจุด
              </p>
            </div>
          </div>

          <button
            id="close-map-modal-btn"
            onClick={onClose}
            className="p-2 text-[#888] hover:text-[#ececec] rounded-lg hover:bg-[#212121] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Layout */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#171717]">
          {/* District Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-[#ccc] mb-2">
              เลือกอำเภอที่ต้องการสำรวจ:
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
              <button
                id="map-filter-district-all"
                onClick={() => setActiveDistrict('all')}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeDistrict === 'all'
                    ? 'bg-[#10a37f] text-white shadow-xs'
                    : 'bg-[#212121] text-[#888] border border-[#2f2f2f] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                }`}
              >
                🗺 ทั้ง 9 อำเภอ
              </button>
              {SAKAEO_DISTRICTS.map(d => (
                <button
                  key={d.name}
                  id={`map-filter-district-${d.name}`}
                  onClick={() => setActiveDistrict(d.name)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    activeDistrict === d.name
                      ? 'bg-[#10a37f] text-white shadow-xs'
                      : 'bg-[#212121] text-[#888] border border-[#2f2f2f] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                  }`}
                >
                  📍 {d.name}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Visual Map & Details Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: 9 Districts Visual Schematic Grid */}
            <div className="lg:col-span-7 bg-[#171717] p-4 rounded-xl border border-[#2f2f2f]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-[#ccc] uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#10a37f]" />
                  แผนผัง 9 อำเภอ จังหวัดสระแก้ว
                </h3>
                <span className="text-[11px] text-[#666]">
                  คลิกสถานที่เพื่อดูรายละเอียด
                </span>
              </div>

              {/* District Cards Grid */}
              <div className="grid grid-cols-3 gap-2.5">
                {SAKAEO_DISTRICTS.map(dist => {
                  const placesInDistrict = SAKAEO_KNOWLEDGE_BASE.filter(p => p.district === dist.name);
                  const isCurrent = activeDistrict === dist.name;

                  return (
                    <div
                      key={dist.name}
                      id={`district-tile-${dist.name}`}
                      onClick={() => setActiveDistrict(dist.name)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1a221f] border-[#10a37f] shadow-sm text-[#ececec]'
                          : 'bg-[#212121] border-[#2f2f2f] hover:border-[#3f3f3f] text-[#888] hover:text-[#ececec]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs text-[#ececec]">
                          {dist.name}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#171717] border border-[#2f2f2f] text-[#10a37f]">
                          {placesInDistrict.length} แห่ง
                        </span>
                      </div>
                      <p className="text-[10px] text-[#777] line-clamp-2 leading-tight">
                        {dist.highlight}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Places in District Pill List */}
              <div className="mt-4 pt-4 border-t border-[#2f2f2f]">
                <h4 className="text-xs font-semibold text-[#ccc] mb-2">
                  สถานที่ใน {activeDistrict === 'all' ? 'สระแก้วทั้งหมด' : `อำเภอ${activeDistrict}`}:
                </h4>
                <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {filteredPlaces.map(p => {
                    const isSelected = activePlace?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        id={`map-place-pin-${p.id}`}
                        onClick={() => setActivePlace(p)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#10a37f] text-white shadow-xs'
                            : 'bg-[#212121] border border-[#2f2f2f] text-[#888] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                        }`}
                      >
                        <MapPin className="w-3 h-3 text-[#10a37f] shrink-0" />
                        <span className="truncate max-w-[160px]">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Selected Place Info Card */}
            <div className="lg:col-span-5 flex flex-col">
              {activePlace ? (
                <div
                  id={`map-selected-place-card-${activePlace.id}`}
                  className="p-5 rounded-xl bg-[#212121] border border-[#2f2f2f] shadow-md flex-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#1a221f] text-[#10a37f] font-semibold border border-emerald-900/50">
                          อำเภอ{activePlace.district}
                        </span>
                        <h3 className="text-base font-bold text-[#ececec] mt-1 leading-snug">
                          {activePlace.name}
                        </h3>
                        <span className="text-xs text-[#777] block">{activePlace.nameEn}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#aaa] leading-relaxed mb-4">
                      {activePlace.fullDescription}
                    </p>

                    {/* Metadata items */}
                    <div className="space-y-2 text-xs text-[#ccc] mb-4 bg-[#171717] p-3.5 rounded-lg border border-[#2f2f2f]">
                      {activePlace.openingHours && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span><strong>เวลาเปิด-ปิด:</strong> {activePlace.openingHours}</span>
                        </div>
                      )}
                      {(activePlace.fee || activePlace.priceRange) && (
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-3.5 h-3.5 text-[#10a37f] shrink-0" />
                          <span><strong>ค่าธรรมเนียม/ราคา:</strong> {activePlace.fee || activePlace.priceRange}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span className="truncate"><strong>ที่อยู่:</strong> {activePlace.address}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#777]">
                        <Navigation className="w-3 h-3 text-[#10a37f] shrink-0" />
                        <span>GPS: {activePlace.coordinates.lat}, {activePlace.coordinates.lng}</span>
                      </div>
                    </div>

                    {/* Highlights */}
                    {activePlace.highlights && activePlace.highlights.length > 0 && (
                      <div className="mb-4">
                        <span className="text-xs font-bold text-[#ececec] block mb-1.5">
                          ✨ จุดเด่นและไฮไลต์:
                        </span>
                        <ul className="text-xs text-[#aaa] space-y-1 list-disc list-inside">
                          {activePlace.highlights.slice(0, 3).map((h, hIdx) => (
                            <li key={hIdx} className="leading-relaxed">{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-[#2f2f2f] flex items-center justify-between gap-2 mt-auto">
                    {onSelectPlaceToChat && (
                      <button
                        id={`chat-about-map-place-${activePlace.id}`}
                        onClick={() => {
                          onSelectPlaceToChat(`ขอแผนการเดินทางและแนะนำกิจกรรมที่ "${activePlace.name}" อำเภอ${activePlace.district} สระแก้ว`);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#10a37f] hover:bg-[#0e906f] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>ถาม AI ต่อ</span>
                      </button>
                    )}

                    <a
                      id={`gmaps-direct-link-${activePlace.id}`}
                      href={getGoogleMapsUrl(activePlace)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171717] hover:bg-[#2a2a2a] border border-[#2f2f2f] text-[#ececec] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#10a37f]" />
                      <span>เปิดนำทางใน Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-[#212121] border border-[#2f2f2f] text-center text-[#666]">
                  เลือกสถานที่จากรายการเพื่อดูรายละเอียด
                </div>
              )}
            </div>
          </div>

          {/* Distance Calculation Matrix Section */}
          <div className="p-5 rounded-xl bg-[#171717] border border-[#2f2f2f]">
            <h3 className="text-xs font-bold text-[#ccc] uppercase tracking-wider mb-3 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-[#10a37f]" />
              เครื่องมือคำนวณระยะทางและเวลาเดินทางระหว่างจุด (Distance Calculator)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <div>
                <label className="block text-xs font-medium text-[#888] mb-1">
                  จาก (จุดเริ่มต้น):
                </label>
                <select
                  id="calc-route-from-select"
                  value={routeFrom}
                  onChange={e => setRouteFrom(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] focus:outline-none focus:border-[#10a37f]"
                >
                  <option value="att-pangsida">อุทยานแห่งชาติปางสีดา (อ.เมืองสระแก้ว)</option>
                  <option value="att-khao-chakan">เขาฉกรรจ์ & วัดถ้ำเขาฉกรรจ์</option>
                  <option value="att-sdok-kok-thom">ปราสาทสด๊กก็อกธม (อ.โคกสูง)</option>
                  <option value="market-rong-kluea">ตลาดโรงเกลือ / ด่านคลองลึก (อ.อรัญประเทศ)</option>
                  <option value="att-lalu">ละลุ แกรนด์แคนยอน (อ.ตาพระยา)</option>
                  <option value="att-tham-nam-khao-shiva">ถ้ำน้ำเขาศิวะ (อ.คลองหาด)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#888] mb-1">
                  ถึง (จุดหมาย):
                </label>
                <select
                  id="calc-route-to-select"
                  value={routeTo}
                  onChange={e => setRouteTo(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] focus:outline-none focus:border-[#10a37f]"
                >
                  <option value="att-khao-chakan">เขาฉกรรจ์ & วัดถ้ำเขาฉกรรจ์</option>
                  <option value="att-pangsida">อุทยานแห่งชาติปางสีดา (อ.เมืองสระแก้ว)</option>
                  <option value="att-sdok-kok-thom">ปราสาทสด๊กก็อกธม (อ.โคกสูง)</option>
                  <option value="market-rong-kluea">ตลาดโรงเกลือ / ด่านคลองลึก (อ.อรัญประเทศ)</option>
                  <option value="att-lalu">ละลุ แกรนด์แคนยอน (อ.ตาพระยา)</option>
                  <option value="att-tham-nam-khao-shiva">ถ้ำน้ำเขาศิวะ (อ.คลองหาด)</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-[#1a221f] border border-[#234e3f] text-[#ececec] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#888] block">ระยะทาง & เวลาโดยประมาณ:</span>
                  <span className="font-bold text-sm text-[#10a37f]">
                    ~{currentRouteCalc.km} กม. ({currentRouteCalc.min} นาที)
                  </span>
                </div>

                <a
                  id="open-direction-gmaps-link"
                  href={getDirectRouteGmaps(fromPlaceObj, toPlaceObj)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-[#10a37f] hover:bg-[#0e906f] text-white text-[11px] font-medium transition-colors cursor-pointer"
                >
                  เปิดเส้นทาง Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
