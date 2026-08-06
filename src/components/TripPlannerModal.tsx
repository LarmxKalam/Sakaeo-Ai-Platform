import React, { useState } from 'react';
import { TripPlan } from '../types';
import { generateClientTripPlan } from '../utils/clientAiService';
import { Compass, Calendar, Sparkles, MapPin, Clock, DollarSign, ArrowRight, CheckCircle, Send, X, AlertCircle, RefreshCw } from 'lucide-react';

interface TripPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPlanToChat: (planPrompt: string) => void;
}

export const TripPlannerModal: React.FC<TripPlannerModalProps> = ({
  isOpen,
  onClose,
  onApplyPlanToChat,
}) => {
  const [days, setDays] = useState<number>(2);
  const [style, setStyle] = useState<string>('ธรรมชาติและประวัติศาสตร์ (Nature & Heritage)');
  const [budgetTier, setBudgetTier] = useState<string>('ปานกลาง (Standard)');
  const [startPoint, setStartPoint] = useState<string>('กรุงเทพฯ / ตัวเมืองสระแก้ว');
  const [customPreferences, setCustomPreferences] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [generatedPlan, setGeneratedPlan] = useState<TripPlan | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const styleOptions = [
    { label: 'ธรรมชาติ & ไฮไลต์ Unseen', value: 'ธรรมชาติและไฮไลต์ Unseen (ปางสีดา, ละลุ, เขาฉกรรจ์)' },
    { label: 'ประวัติศาสตร์ & อารยธรรมขอม', value: 'ประวัติศาสตร์และอารยธรรมขอม (ปราสาทสด๊กก็อกธม, ปราสาทเขาน้อย)' },
    { label: 'ชิมอาหารญวน & คาเฟ่ชิล', value: 'ชิมอาหารเวียดนาม, ของกินอรัญประเทศ และคาเฟ่วิวสวย' },
    { label: 'ช้อปปิ้งชายแดน & ตลาดโรงเกลือ', value: 'ช้อปปิ้งตลาดโรงเกลือ, สินค้า OTOP และข้ามแดนปอยเปต' },
    { label: 'ผจญภัย & ถ้ำน้ำ & สัตว์ป่า', value: 'ผจญภัยถ้ำน้ำเขาศิวะ, โรยตัวผาหิน และส่องสัตว์ดงใหญ่' },
    { label: 'ครอบครัว & พักผ่อนสบายๆ', value: 'ครอบครัว, สวนสัตว์เปิด, กิจกรรมล่องแพอ่างพระปรง' }
  ];

  const handleGeneratePlan = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      let planGenerated = false;
      try {
        const response = await fetch('/api/plan-trip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            days,
            style: `${style} ${customPreferences ? `(ความต้องการพิเศษ: ${customPreferences})` : ''}`,
            startPoint,
            budgetTier
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.tripPlan) {
            setGeneratedPlan(data.tripPlan);
            planGenerated = true;
          }
        }
      } catch (backendErr) {
        console.warn('Backend trip plan API not reachable, using client trip planner engine:', backendErr);
      }

      if (!planGenerated) {
        // Use client-side grounded trip planner
        const fallbackPlan = generateClientTripPlan(
          days,
          `${style} ${customPreferences ? `(ความต้องการพิเศษ: ${customPreferences})` : ''}`,
          startPoint,
          budgetTier
        );
        setGeneratedPlan(fallbackPlan);
      }
    } catch (err: any) {
      console.error('Failed to generate plan:', err);
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการสร้างทริป โปรดลองใหม่อีกครั้ง');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendPlanToChat = () => {
    if (!generatedPlan) return;
    const promptText = `ช่วยอธิบายและวิเคราะห์แผนการท่องเที่ยว "${generatedPlan.title}" (${generatedPlan.durationDays} วัน) งบประมาณรวม ${generatedPlan.estimatedBudgetTHB.total.toLocaleString()} บาท เพิ่มเติม พร้อมแนะนำร้านอาหารและจุดถ่ายรูปเด็ดในแต่ละช่วงให้ด้วยค่ะ/ครับ`;
    onApplyPlanToChat(promptText);
    onClose();
  };

  return (
    <div
      id="trip-planner-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="trip-planner-modal-content"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-[#171717] border border-[#2f2f2f] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-[#ececec]"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#2f2f2f] flex items-center justify-between bg-[#171717]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#212121] text-[#10a37f] flex items-center justify-center border border-[#2f2f2f] shadow-sm">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-bold text-[#ececec] flex items-center gap-2">
                Sakaeo AI Trip Planner Studio
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1a221f] text-[#10a37f] border border-emerald-900/40 font-medium">
                  คำนวณเวลา & ระยะทางจริง
                </span>
              </h2>
              <p className="text-xs text-[#888]">
                สร้างตารางการเดินทางท่องเที่ยวจังหวัดสระแก้วแบบละเอียด พร้อมคำนวณงบประมาณและเส้นทาง
              </p>
            </div>
          </div>

          <button
            id="close-trip-planner-btn"
            onClick={onClose}
            className="p-2 text-[#888] hover:text-[#ececec] rounded-lg hover:bg-[#212121] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-[#171717]">
          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Days Selection */}
            <div>
              <label className="block text-xs font-semibold text-[#ccc] mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#10a37f]" />
                จำนวนวันเดินทาง
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map(d => (
                  <button
                    key={d}
                    id={`select-days-${d}-btn`}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      days === d
                        ? 'bg-[#10a37f] text-white shadow-sm shadow-[#10a37f]/30'
                        : 'bg-[#212121] text-[#999] hover:text-[#ececec] border border-[#2f2f2f] hover:bg-[#2a2a2a]'
                    }`}
                  >
                    {d === 1 ? '1 วัน' : d === 2 ? '2 วัน 1 คืน' : '3 วัน 2 คืน'}
                  </button>
                ))}
              </div>
            </div>

            {/* Starting Point */}
            <div>
              <label className="block text-xs font-semibold text-[#ccc] mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400" />
                จุดเริ่มต้น
              </label>
              <select
                id="select-start-point"
                value={startPoint}
                onChange={e => setStartPoint(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] focus:outline-none focus:border-[#10a37f]"
              >
                <option value="กรุงเทพฯ (ขับรถยนต์ส่วนตัว)">กรุงเทพฯ (รถยนต์ส่วนตัว ~2.5 ชม.)</option>
                <option value="กรุงเทพฯ (รถไฟธรรมดาสถานีคลองลึก)">กรุงเทพฯ (รถไฟธรรมดา ~49 บาท)</option>
                <option value="ตัวเมืองสระแก้ว (บขส./โรงแรม)">ตัวเมืองสระแก้ว</option>
                <option value="อำเภออรัญประเทศ / ด่านคลองลึก">อำเภออรัญประเทศ / ตลาดโรงเกลือ</option>
              </select>
            </div>

            {/* Budget Tier */}
            <div>
              <label className="block text-xs font-semibold text-[#ccc] mb-1.5 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-amber-400" />
                ระดับงบประมาณ
              </label>
              <select
                id="select-budget-tier"
                value={budgetTier}
                onChange={e => setBudgetTier(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] focus:outline-none focus:border-[#10a37f]"
              >
                <option value="ประหยัด (Budget) ไม่เกิน 1,500 บาท/คน">ประหยัด (Budget) &lt; 1,500 ฿</option>
                <option value="ปานกลาง (Standard) 2,000 - 3,500 บาท/คน">ปานกลาง (Standard) 2,000 - 3,500 ฿</option>
                <option value="พรีเมียม (Comfort/Boutique) 4,000+ บาท/คน">พรีเมียม (Comfort) 4,000+ ฿</option>
              </select>
            </div>
          </div>

          {/* Style Selection */}
          <div>
            <label className="block text-xs font-semibold text-[#ccc] mb-2">
              สไตล์การท่องเที่ยวที่ชื่นชอบ
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {styleOptions.map((opt, i) => (
                <button
                  key={i}
                  id={`style-opt-${i}`}
                  type="button"
                  onClick={() => setStyle(opt.value)}
                  className={`p-3 rounded-xl text-left border text-xs transition-all flex items-start gap-2 cursor-pointer ${
                    style === opt.value
                      ? 'bg-[#1a221f] border-[#10a37f] text-[#ececec] font-medium'
                      : 'bg-[#212121] border-[#2f2f2f] text-[#888] hover:text-[#ececec] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <CheckCircle className={`w-4 h-4 shrink-0 mt-0.5 ${style === opt.value ? 'text-[#10a37f]' : 'text-[#555]'}`} />
                  <div>
                    <div className="font-semibold">{opt.label}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Preference Input */}
          <div>
            <label className="block text-xs font-semibold text-[#ccc] mb-1.5">
              ความต้องการพิเศษเพิ่มเติม (ถ้ามี)
            </label>
            <input
              id="custom-preferences-input"
              type="text"
              placeholder="เช่น อยากแวะกินข้าวเกรียบปากหม้อคุณยาย, อยากดูค้างคาวบินตอน 18.00 น., เดินทางกับผู้สูงอายุ"
              value={customPreferences}
              onChange={e => setCustomPreferences(e.target.value)}
              className="w-full text-xs py-2.5 px-3.5 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] placeholder-[#666] focus:outline-none focus:border-[#10a37f]"
            />
          </div>

          {/* Generate Button */}
          <div className="flex justify-center">
            <button
              id="generate-plan-submit-btn"
              type="button"
              onClick={handleGeneratePlan}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10a37f] hover:bg-[#0e906f] active:scale-98 text-white text-sm font-semibold shadow-lg shadow-[#10a37f]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>AI กำลังคำนวณเส้นทางและเวลาจริง...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>สร้างแผนการเดินทางด้วย AI</span>
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/40 text-rose-300 text-xs border border-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Generated Plan Display */}
          {generatedPlan && (
            <div id="generated-trip-plan-result" className="mt-6 pt-6 border-t border-[#2f2f2f] space-y-6">
              {/* Plan Title & Summary */}
              <div className="p-5 rounded-xl bg-[#1a221f] border border-[#234e3f]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-[#ececec]">
                      {generatedPlan.title}
                    </h3>
                    <p className="text-xs text-[#aaa] mt-1 leading-relaxed">
                      {generatedPlan.summary}
                    </p>
                  </div>
                  <button
                    id="send-plan-to-chat-top-btn"
                    onClick={handleSendPlanToChat}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10a37f] hover:bg-[#0e906f] text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ถามต่อในแชท</span>
                  </button>
                </div>

                {/* Budget Breakdown Pill */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-[#234e3f] text-xs">
                  <div className="p-2 rounded-lg bg-[#212121] border border-[#2f2f2f]">
                    <span className="text-[10px] text-[#888] block">🚗 เดินทาง</span>
                    <span className="font-bold text-[#ececec]">
                      ~{generatedPlan.estimatedBudgetTHB.transport.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#212121] border border-[#2f2f2f]">
                    <span className="text-[10px] text-[#888] block">🏨 ที่พัก</span>
                    <span className="font-bold text-[#ececec]">
                      ~{generatedPlan.estimatedBudgetTHB.accommodation.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#212121] border border-[#2f2f2f]">
                    <span className="text-[10px] text-[#888] block">🍜 อาหาร</span>
                    <span className="font-bold text-[#ececec]">
                      ~{generatedPlan.estimatedBudgetTHB.food.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#212121] border border-[#2f2f2f]">
                    <span className="text-[10px] text-[#888] block">🎟 ค่าธรรมเนียม</span>
                    <span className="font-bold text-[#ececec]">
                      ~{generatedPlan.estimatedBudgetTHB.entranceFee.toLocaleString()} ฿
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#10a37f] text-white col-span-2 sm:col-span-1 flex flex-col justify-center">
                    <span className="text-[10px] text-emerald-100 block">💰 งบประมาณรวม</span>
                    <span className="font-bold text-sm">
                      ~{generatedPlan.estimatedBudgetTHB.total.toLocaleString()} ฿
                    </span>
                  </div>
                </div>
              </div>

              {/* Itinerary Timeline Days */}
              <div className="space-y-6">
                {generatedPlan.itinerary.map(day => (
                  <div key={day.day} className="space-y-3">
                    <div className="flex items-center gap-2 pb-1 border-b border-[#2f2f2f]">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#10a37f] text-white font-bold text-xs">
                        วันที่ {day.day}
                      </span>
                      <h4 className="font-bold text-[#ececec] text-sm">
                        {day.dayTitle}
                      </h4>
                    </div>

                    <div className="space-y-2.5 pl-2">
                      {day.stops.map((stop, sIdx) => (
                        <div
                          key={sIdx}
                          className="relative pl-6 pb-2 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-0.5 before:bg-[#2f2f2f] last:before:hidden"
                        >
                          <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-[#10a37f] border-2 border-[#171717] shadow-xs" />

                          <div className="p-3.5 rounded-xl bg-[#212121] border border-[#2f2f2f]">
                            <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[#10a37f] flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {stop.time}
                                </span>
                                <h5 className="text-xs font-bold text-[#ececec]">
                                  {stop.placeName}
                                </h5>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] bg-[#171717] text-[#888] border border-[#2f2f2f] font-medium">
                                อ.{stop.district}
                              </span>
                            </div>

                            <p className="text-xs text-[#aaa] leading-relaxed mb-1.5">
                              {stop.activity}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#888]">
                              {stop.travelFromPrevKm !== undefined && stop.travelFromPrevKm > 0 && (
                                <span>
                                  🚗 เดินทาง ~{stop.travelFromPrevKm} กม. ({stop.travelFromPrevMin} นาที)
                                </span>
                              )}
                              {stop.estimatedCostTHB !== undefined && stop.estimatedCostTHB > 0 && (
                                <span>💵 ประมาณ ~{stop.estimatedCostTHB} ฿</span>
                              )}
                              {stop.tips && (
                                <span className="text-amber-400">
                                  💡 {stop.tips}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* General Tips */}
              {generatedPlan.generalTips && generatedPlan.generalTips.length > 0 && (
                <div className="p-4 rounded-xl bg-[#1e1c14] border border-[#4a3b1a] text-xs">
                  <h4 className="font-bold text-amber-300 mb-2 flex items-center gap-1.5">
                    💡 ข้อแนะนำสำหรับการเดินทางทริปนี้
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-amber-200/90">
                    {generatedPlan.generalTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Bottom Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  id="send-plan-to-chat-bottom-btn"
                  onClick={handleSendPlanToChat}
                  className="px-4 py-2 rounded-lg bg-[#10a37f] hover:bg-[#0e906f] text-white text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ถามคำถามเกี่ยวกับทริปนี้ในแชท</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
