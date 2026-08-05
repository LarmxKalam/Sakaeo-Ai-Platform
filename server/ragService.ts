import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../src/data/sakaeoKnowledge.js';
import { KnowledgeItem, DistrictName, KnowledgeCategory, RAGSearchResult, TripPlan } from '../src/types.js';

// Pre-compute searchable tokens for each knowledge item
interface IndexedKnowledgeItem extends KnowledgeItem {
  searchTokens: Set<string>;
}

const INDEXED_ITEMS: IndexedKnowledgeItem[] = SAKAEO_KNOWLEDGE_BASE.map(item => {
  const textCorpus = [
    item.name,
    item.nameEn,
    item.district,
    item.category,
    item.summary,
    item.fullDescription,
    ...(item.highlights || []),
    ...(item.tags || []),
    ...(item.tips || []),
    item.address
  ].join(' ').toLowerCase();

  const tokens = new Set<string>();
  // Split by whitespace and common punctuation
  const words = textCorpus.split(/[\s,.\-—()\/&]+/);
  for (const w of words) {
    if (w.length >= 2) {
      tokens.add(w);
    }
  }
  return {
    ...item,
    searchTokens: tokens
  };
});

const SAKAEO_KEYWORDS = [
  'สระแก้ว', 'sakaeo', 'sa kaeo', 'อรัญประเทศ', 'aranyaprathet', 'เขาฉกรรจ์',
  'ปางสีดา', 'pangsida', 'สด๊กก็อกธม', 'sdok kok thom', 'ละลุ', 'lalu',
  'วังน้ำเย็น', 'คลองหาด', 'ตาพระยา', 'วัฒนานคร', 'โคกสูง', 'วังสมบูรณ์',
  'โรงเกลือ', 'คลองลึก', 'อาหารญวน', 'แหนมเนือง', 'ปากหม้อ', 'พระปรง',
  'ถ้ำน้ำเขาศิวะ', 'ถ้ำเพชรโพธิ์ทอง', 'ดงใหญ่', 'ผีเสื้อ', 'ค้างคาว', 'เขาน้อยสีชมพู',
  'แคนตาลูป', 'สหกรณ์โคนม', 'ทริป', 'เที่ยว', 'โรงแรม', 'ที่พัก', 'ร้านอาหาร', 'คาเฟ่'
];

export function isQueryAboutSakaeo(query: string): boolean {
  const q = query.toLowerCase();
  
  // Direct keyword match
  for (const kw of SAKAEO_KEYWORDS) {
    if (q.includes(kw)) return true;
  }

  // Generic travel/guide questions in context of this app
  const generalTravelWords = [
    'เที่ยว', 'ทริป', 'ร้านอาหาร', 'คาเฟ่', 'ที่พัก', 'โรงแรม', 'กินอะไรดี',
    'วันเดียว', '1 วัน', '2 วัน', '3 วัน', 'hidden gem', 'unseen', 'ของฝาก',
    'otop', 'รถไฟ', 'รถตู้', 'การเดินทาง', 'โรงพยาบาล', 'ตำรวจ', 'ฉุกเฉิน',
    'ประวัติศาสตร์', 'ปราสาท', 'น้ำตก', 'ถ้ำ', 'ภูเขา', 'วัด', 'ผีเสื้อ', 'ค้างคาว', 'ล่องแพ'
  ];

  for (const tw of generalTravelWords) {
    if (q.includes(tw)) return true;
  }

  return false;
}

export function searchKnowledgeBase(query: string, districtFilter?: DistrictName | 'all', limit: number = 6): RAGSearchResult {
  const normalizedQuery = query.toLowerCase().trim();
  const queryTokens = normalizedQuery.split(/[\s,.\-—()\/&]+/).filter(t => t.length >= 2);

  // Detect targeted districts in query
  const detectedDistricts: DistrictName[] = [];
  for (const dist of SAKAEO_DISTRICTS) {
    if (normalizedQuery.includes(dist.name.toLowerCase()) || normalizedQuery.includes(dist.nameEn.toLowerCase())) {
      detectedDistricts.push(dist.name);
    }
  }

  // Detect category keywords
  let detectedCategory: KnowledgeCategory | undefined;
  if (normalizedQuery.includes('กิน') || normalizedQuery.includes('อาหาร') || normalizedQuery.includes('ร้าน') || normalizedQuery.includes('แหนมเนือง') || normalizedQuery.includes('ปากหม้อ')) {
    detectedCategory = 'food';
  } else if (normalizedQuery.includes('คาเฟ่') || normalizedQuery.includes('กาแฟ') || normalizedQuery.includes('cafe') || normalizedQuery.includes('มิลค์บาร์')) {
    detectedCategory = 'cafe';
  } else if (normalizedQuery.includes('โรงแรม') || normalizedQuery.includes('ที่พัก') || normalizedQuery.includes('รีสอร์ท') || normalizedQuery.includes('โฮเทล') || normalizedQuery.includes('นอนไหน')) {
    detectedCategory = 'hotel';
  } else if (normalizedQuery.includes('ปราสาท') || normalizedQuery.includes('วัด') || normalizedQuery.includes('ประวัติศาสตร์') || normalizedQuery.includes('ขอม') || normalizedQuery.includes('ศิลาจารึก')) {
    detectedCategory = 'history_temple';
  } else if (normalizedQuery.includes('ตลาด') || normalizedQuery.includes('โรงเกลือ') || normalizedQuery.includes('otop') || normalizedQuery.includes('ของฝาก') || normalizedQuery.includes('ช้อป') || normalizedQuery.includes('แคนตาลูป')) {
    detectedCategory = 'otop_market';
  } else if (normalizedQuery.includes('เทศกาล') || normalizedQuery.includes('งาน') || normalizedQuery.includes('แสงสีเสียง') || normalizedQuery.includes('อีเวนต์')) {
    detectedCategory = 'event_festival';
  } else if (normalizedQuery.includes('รถไฟ') || normalizedQuery.includes('รถตู้') || normalizedQuery.includes('เดินทาง') || normalizedQuery.includes('ด่าน') || normalizedQuery.includes('ข้ามแดน') || normalizedQuery.includes('ตม')) {
    detectedCategory = 'travel_transport';
  } else if (normalizedQuery.includes('โรงพยาบาล') || normalizedQuery.includes('ฉุกเฉิน') || normalizedQuery.includes('ตำรวจ') || normalizedQuery.includes('1669') || normalizedQuery.includes('1155') || normalizedQuery.includes('191')) {
    detectedCategory = 'emergency';
  }

  // Score each indexed item
  const scoredItems: { item: KnowledgeItem; score: number }[] = [];

  for (const item of INDEXED_ITEMS) {
    if (districtFilter && districtFilter !== 'all' && item.district !== districtFilter) {
      continue;
    }

    let score = 0;
    const nameLower = item.name.toLowerCase();
    const nameEnLower = item.nameEn.toLowerCase();
    const summaryLower = item.summary.toLowerCase();
    const descLower = item.fullDescription.toLowerCase();

    // 1. Exact or partial substring match on Name
    if (nameLower.includes(normalizedQuery) || nameEnLower.includes(normalizedQuery)) {
      score += 50;
    }

    // 2. Token matching
    for (const qt of queryTokens) {
      if (nameLower.includes(qt) || nameEnLower.includes(qt)) {
        score += 25;
      } else if (item.tags.some(t => t.toLowerCase().includes(qt))) {
        score += 15;
      } else if (item.highlights.some(h => h.toLowerCase().includes(qt))) {
        score += 12;
      } else if (summaryLower.includes(qt)) {
        score += 8;
      } else if (descLower.includes(qt)) {
        score += 4;
      } else if (item.searchTokens.has(qt)) {
        score += 3;
      }
    }

    // 3. District matching boost
    if (detectedDistricts.length > 0) {
      if (detectedDistricts.includes(item.district)) {
        score += 20;
      }
    }

    // 4. Category matching boost
    if (detectedCategory && item.category === detectedCategory) {
      score += 18;
    }

    // 5. Special intent boosts (e.g., budget hotels < 1000)
    if (normalizedQuery.includes('1000') || normalizedQuery.includes('พัน') || normalizedQuery.includes('ประหยัด')) {
      if (item.category === 'hotel' && item.priceRange && (item.priceRange.includes('650') || item.priceRange.includes('750') || item.priceRange.includes('ไม่เกิน 1,000') || item.priceRange.includes('800'))) {
        score += 25;
      }
    }

    // 6. Hidden Gems intent
    if (normalizedQuery.includes('hidden') || normalizedQuery.includes('ลับ') || normalizedQuery.includes('unseen')) {
      if (item.tags.some(t => ['Hidden Gems', 'Unseen', 'Unseen Thailand', 'อาหารเวียดนาม'].includes(t))) {
        score += 20;
      }
    }

    // 7. Base score from verified confidence
    score += item.confidenceScore * 5;

    if (score > 5) {
      scoredItems.push({ item, score });
    }
  }

  // Sort descending by score
  scoredItems.sort((a, b) => b.score - a.score);

  // If no specific match, return top general attractions / highlights
  let finalItems: KnowledgeItem[] = scoredItems.slice(0, limit).map(s => s.item);
  
  if (finalItems.length === 0) {
    finalItems = SAKAEO_KNOWLEDGE_BASE.slice(0, limit);
  }

  // Determine top confidence
  const topConfidence = finalItems.length > 0 ? Math.round(finalItems[0].confidenceScore * 100) : 95;

  return {
    items: finalItems,
    query,
    matchType: scoredItems.length > 0 ? 'hybrid' : 'semantic',
    topConfidence,
    detectedDistricts,
    detectedCategory
  };
}

export function formatRAGContextForPrompt(ragResult: RAGSearchResult): string {
  if (!ragResult.items || ragResult.items.length === 0) {
    return 'ไม่มีข้อมูลเฉพาะเจาะจงใน Knowledge Base สำหรับการค้นหานี้ โปรดใช้ความรู้ทั่วไปเกี่ยวกับจังหวัดสระแก้วอย่างแม่นยำ';
  }

  const chunks = ragResult.items.map((item, idx) => {
    return `
[เอกสารอ้างอิงที่ ${idx + 1}]: ${item.name} (${item.nameEn})
- อำเภอ: ${item.district} | หมวดหมู่: ${item.category}
- สรุป: ${item.summary}
- รายละเอียด: ${item.fullDescription}
- ไฮไลต์: ${item.highlights ? item.highlights.join('; ') : 'N/A'}
- เวลาทำการ: ${item.openingHours || 'ตลอดวัน'} | ฤดู/เวลาที่เหมาะสม: ${item.bestTime || 'ตลอดปี'}
- ค่าธรรมเนียม/ราคา: ${item.fee || item.priceRange || 'เข้าชมฟรี/ตามการสั่งซื้อ'}
- พิกัด GPS: ละติจูด ${item.coordinates.lat}, ลองจิจูด ${item.coordinates.lng}
- ที่อยู่: ${item.address} | ติดต่อ: ${item.contact || 'N/A'}
- คำแนะนำพิเศษ (Tips): ${item.tips ? item.tips.join('; ') : 'N/A'}
- แหล่งข้อมูลที่ตรวจสอบแล้ว: ${item.verifiedSource} (อัปเดตล่าสุด: ${item.lastUpdated})
- ความน่าเชื่อถือ: ${(item.confidenceScore * 100).toFixed(0)}%
`;
  }).join('\n----------------------------------------\n');

  return `=== ฐานข้อมูลจริงของจังหวัดสระแก้ว (Sakaeo Grounded Knowledge Base) ===\n${chunks}\n============================================================`;
}
