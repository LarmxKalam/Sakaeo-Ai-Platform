import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../src/data/sakaeoKnowledge.js';
import { KnowledgeItem, DistrictName, KnowledgeCategory, RAGSearchResult, TripPlan } from '../src/types.js';

// Simple In-Memory LRU & TTL Cache for RAG queries and weather intelligence
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const RAG_CACHE = new Map<string, CacheEntry<RAGSearchResult>>();
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes TTL

function getFromCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setInCache<T>(cache: Map<string, CacheEntry<T>>, key: string, data: T): void {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { data, timestamp: Date.now() });
}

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

// District-to-District Travel Matrix (Distance in km and Travel Time in minutes)
export const SAKAEO_DISTRICT_MATRIX: Record<DistrictName, Record<DistrictName, { km: number; min: number }>> = {
  'เมืองสระแก้ว': {
    'เมืองสระแก้ว': { km: 0, min: 0 },
    'เขาฉกรรจ์': { km: 18, min: 20 },
    'อรัญประเทศ': { km: 50, min: 45 },
    'วัฒนานคร': { km: 28, min: 25 },
    'วังน้ำเย็น': { km: 38, min: 35 },
    'คลองหาด': { km: 62, min: 55 },
    'ตาพระยา': { km: 92, min: 80 },
    'โคกสูง': { km: 68, min: 60 },
    'วังสมบูรณ์': { km: 58, min: 50 }
  },
  'เขาฉกรรจ์': {
    'เมืองสระแก้ว': { km: 18, min: 20 },
    'เขาฉกรรจ์': { km: 0, min: 0 },
    'อรัญประเทศ': { km: 58, min: 50 },
    'วัฒนานคร': { km: 42, min: 38 },
    'วังน้ำเย็น': { km: 22, min: 20 },
    'คลองหาด': { km: 45, min: 40 },
    'ตาพระยา': { km: 105, min: 95 },
    'โคกสูง': { km: 80, min: 70 },
    'วังสมบูรณ์': { km: 42, min: 38 }
  },
  'อรัญประเทศ': {
    'เมืองสระแก้ว': { km: 50, min: 45 },
    'เขาฉกรรจ์': { km: 58, min: 50 },
    'อรัญประเทศ': { km: 0, min: 0 },
    'วัฒนานคร': { km: 25, min: 22 },
    'วังน้ำเย็น': { km: 65, min: 55 },
    'คลองหาด': { km: 48, min: 42 },
    'ตาพระยา': { km: 52, min: 45 },
    'โคกสูง': { km: 32, min: 30 },
    'วังสมบูรณ์': { km: 85, min: 75 }
  },
  'วัฒนานคร': {
    'เมืองสระแก้ว': { km: 28, min: 25 },
    'เขาฉกรรจ์': { km: 42, min: 38 },
    'อรัญประเทศ': { km: 25, min: 22 },
    'วัฒนานคร': { km: 0, min: 0 },
    'วังน้ำเย็น': { km: 48, min: 42 },
    'คลองหาด': { km: 55, min: 48 },
    'ตาพระยา': { km: 68, min: 60 },
    'โคกสูง': { km: 45, min: 40 },
    'วังสมบูรณ์': { km: 68, min: 60 }
  },
  'วังน้ำเย็น': {
    'เมืองสระแก้ว': { km: 38, min: 35 },
    'เขาฉกรรจ์': { km: 22, min: 20 },
    'อรัญประเทศ': { km: 65, min: 55 },
    'วัฒนานคร': { km: 48, min: 42 },
    'วังน้ำเย็น': { km: 0, min: 0 },
    'คลองหาด': { km: 32, min: 28 },
    'ตาพระยา': { km: 115, min: 100 },
    'โคกสูง': { km: 92, min: 80 },
    'วังสมบูรณ์': { km: 20, min: 18 }
  },
  'คลองหาด': {
    'เมืองสระแก้ว': { km: 62, min: 55 },
    'เขาฉกรรจ์': { km: 45, min: 40 },
    'อรัญประเทศ': { km: 48, min: 42 },
    'วัฒนานคร': { km: 55, min: 48 },
    'วังน้ำเย็น': { km: 32, min: 28 },
    'คลองหาด': { km: 0, min: 0 },
    'ตาพระยา': { km: 95, min: 85 },
    'โคกสูง': { km: 75, min: 65 },
    'วังสมบูรณ์': { km: 45, min: 40 }
  },
  'ตาพระยา': {
    'เมืองสระแก้ว': { km: 92, min: 80 },
    'เขาฉกรรจ์': { km: 105, min: 95 },
    'อรัญประเทศ': { km: 52, min: 45 },
    'วัฒนานคร': { km: 68, min: 60 },
    'วังน้ำเย็น': { km: 115, min: 100 },
    'คลองหาด': { km: 95, min: 85 },
    'ตาพระยา': { km: 0, min: 0 },
    'โคกสูง': { km: 28, min: 25 },
    'วังสมบูรณ์': { km: 135, min: 120 }
  },
  'โคกสูง': {
    'เมืองสระแก้ว': { km: 68, min: 60 },
    'เขาฉกรรจ์': { km: 80, min: 70 },
    'อรัญประเทศ': { km: 32, min: 30 },
    'วัฒนานคร': { km: 45, min: 40 },
    'วังน้ำเย็น': { km: 92, min: 80 },
    'คลองหาด': { km: 75, min: 65 },
    'ตาพระยา': { km: 28, min: 25 },
    'โคกสูง': { km: 0, min: 0 },
    'วังสมบูรณ์': { km: 112, min: 100 }
  },
  'วังสมบูรณ์': {
    'เมืองสระแก้ว': { km: 58, min: 50 },
    'เขาฉกรรจ์': { km: 42, min: 38 },
    'อรัญประเทศ': { km: 85, min: 75 },
    'วัฒนานคร': { km: 68, min: 60 },
    'วังน้ำเย็น': { km: 20, min: 18 },
    'คลองหาด': { km: 45, min: 40 },
    'ตาพระยา': { km: 135, min: 120 },
    'โคกสูง': { km: 112, min: 100 },
    'วังสมบูรณ์': { km: 0, min: 0 }
  }
};

export function getDistrictTravelEstimate(from: DistrictName, to: DistrictName): { km: number; min: number } {
  return SAKAEO_DISTRICT_MATRIX[from]?.[to] || { km: 45, min: 40 };
}

// Live & Seasonal Weather & Advisory Engine for Sa Kaeo
export interface SakaeoWeatherAdvisory {
  district: string;
  season: 'ฤดูร้อน' | 'ฤดูฝน' | 'ฤดูหนาว';
  tempRange: string;
  condition: string;
  butterflyIndex: string; // Pang Sida
  batFlightTime: string;  // Khao Chakan
  laluSunlightTime: string; // Lalu
  advice: string;
}

export function getSakaeoLiveAdvisory(district?: DistrictName): SakaeoWeatherAdvisory {
  const currentMonth = new Date().getMonth() + 1; // 1-12
  let season: 'ฤดูร้อน' | 'ฤดูฝน' | 'ฤดูหนาว' = 'ฤดูร้อน';
  let tempRange = '26 - 36°C';
  let condition = 'ท้องฟ้าโปร่ง แดดสดใส ลมพัดเบาๆ';
  let butterflyIndex = 'ปานกลาง (พบมากช่วงแดดเช้า 08:30 - 11:00 น.)';
  let batFlightTime = '17:45 - 18:25 น.';
  let laluSunlightTime = '06:30 - 09:00 น. หรือ 16:00 - 17:45 น.';
  let advice = 'พกร่มหรือหมวกกันแดด ดื่มน้ำสม่ำเสมอ แนะนำเที่ยวสถานที่ร่มหรือถ้ำในช่วงบ่าย';

  if (currentMonth >= 5 && currentMonth <= 10) {
    season = 'ฤดูฝน';
    tempRange = '24 - 32°C';
    condition = 'อากาศชุ่มฉ่ำ ธรรมชาติเขียวขจี น้ำตกมีน้ำมาก';
    butterflyIndex = 'สูงสุด (Peak Season พ.ค. - ก.ค. พบกว่า 500 สายพันธุ์ที่ปางสีดา)';
    batFlightTime = '17:40 - 18:20 น.';
    laluSunlightTime = '07:00 - 09:30 น. (ช่วงหลังฝนหยุด ฟ้าใส)';
    advice = 'เตรียมเสื้อกันฝน/รองเท้าผ้าใบกันลื่นสำหรับเดินป่าปางสีดาและถ้ำน้ำเขาศิวะ';
  } else if (currentMonth >= 11 || currentMonth <= 2) {
    season = 'ฤดูหนาว';
    tempRange = '18 - 30°C';
    condition = 'อากาศเย็นสบายยามเช้าและค่ำ ท้องฟ้าเปิดแจ่มใส';
    butterflyIndex = 'ปานกลาง';
    batFlightTime = '17:50 - 18:30 น.';
    laluSunlightTime = '06:30 - 09:00 น. (แสงสีส้มทองกระทบเสาดินสวยที่สุด)';
    advice = 'เหมาะแก่การกางเต็นท์ปางสีดา เที่ยวละลุ และชมฝูงค้างคาวเขาฉกรรจ์อย่างยิ่ง';
  }

  return {
    district: district || 'จังหวัดสระแก้ว',
    season,
    tempRange,
    condition,
    butterflyIndex,
    batFlightTime,
    laluSunlightTime,
    advice
  };
}

export type QueryIntent = 'greeting' | 'status_check' | 'capabilities' | 'trip_planning' | 'travel_inquiry' | 'out_of_domain';

export function detectQueryIntent(query: string): QueryIntent {
  const q = query.toLowerCase().trim();

  // Status check or error check
  if (
    q.includes('ไม่ยอมตอบ') ||
    q.includes('ผิดพลาดตรงไหน') ||
    q.includes('ทำไมไม่ตอบ') ||
    q.includes('ระบบเป็นอะไร') ||
    q.includes('ใช้ได้ไหม') ||
    q.includes('เช็คระบบ') ||
    q.includes('test') ||
    q.includes('ทดสอบ') ||
    q === 'status' ||
    q === 'check'
  ) {
    return 'status_check';
  }

  // Greeting
  if (
    q === 'สวัสดี' ||
    q === 'สวัสดีครับ' ||
    q === 'สวัสดีค่ะ' ||
    q === 'หวัดดี' ||
    q === 'หวัดดีครับ' ||
    q === 'หวัดดีค่ะ' ||
    q === 'hello' ||
    q === 'hi' ||
    q === 'hey' ||
    q.startsWith('สวัสดี') ||
    q.startsWith('หวัดดี')
  ) {
    return 'greeting';
  }

  // Capabilities
  if (
    q.includes('ทำอะไรได้บ้าง') ||
    q.includes('ช่วยอะไรได้บ้าง') ||
    q.includes('มีความสามารถอะไร') ||
    q.includes('แนะนำการใช้งาน') ||
    q.includes('เมนูแนะนำ')
  ) {
    return 'capabilities';
  }

  // Trip planning
  if (
    q.includes('จัดทริป') ||
    q.includes('วางแผนเที่ยว') ||
    q.includes('แพลนเที่ยว') ||
    q.includes('โปรแกรมเที่ยว') ||
    q.includes('itinerary') ||
    q.includes('1 วัน') ||
    q.includes('2 วัน') ||
    q.includes('3 วัน')
  ) {
    return 'trip_planning';
  }

  // Check if query is about Sakaeo or travel
  if (isQueryAboutSakaeo(query)) {
    return 'travel_inquiry';
  }

  // If query is very short (1-3 words) or broad, treat as travel inquiry
  if (query.trim().length <= 20) {
    return 'travel_inquiry';
  }

  // Check for explicitly unrelated topics
  const strictlyUnrelatedKeywords = [
    'เขียนโค้ด', 'python', 'javascript', 'react', 'sql query',
    'ตลาดหุ้น', 'คริปโต', 'bitcoin', 'หวย', 'เลขเด็ด',
    'เชียงใหม่', 'ภูเก็ต', 'ขอนแก่น', 'สงขลา', 'เชียงราย',
    'การเมือง', 'เลือกตั้ง', 'ดวงชะตา', 'ดูดวง'
  ];

  for (const uk of strictlyUnrelatedKeywords) {
    if (q.includes(uk)) {
      return 'out_of_domain';
    }
  }

  return 'travel_inquiry';
}

const SAKAEO_KEYWORDS = [
  'สระแก้ว', 'sakaeo', 'sa kaeo', 'อรัญประเทศ', 'aranyaprathet', 'เขาฉกรรจ์',
  'ปางสีดา', 'pangsida', 'สด๊กก็อกธม', 'sdok kok thom', 'ละลุ', 'lalu',
  'วังน้ำเย็น', 'คลองหาด', 'ตาพระยา', 'วัฒนานคร', 'โคกสูง', 'วังสมบูรณ์',
  'โรงเกลือ', 'คลองลึก', 'อาหารญวน', 'แหนมเนือง', 'ปากหม้อ', 'พระปรง',
  'ถ้ำน้ำเขาศิวะ', 'ถ้ำเพชรโพธิ์ทอง', 'ดงใหญ่', 'ผีเสื้อ', 'ค้างคาว', 'เขาน้อยสีชมพู',
  'แคนตาลูป', 'สหกรณ์โคนม', 'ทริป', 'เที่ยว', 'โรงแรม', 'ที่พัก', 'ร้านอาหาร', 'คาเฟ่',
  'รถไฟ', 'รถตู้', 'การเดินทาง', 'ของฝาก', 'otop', 'แนะนำ'
];

export function isQueryAboutSakaeo(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;

  for (const kw of SAKAEO_KEYWORDS) {
    if (q.includes(kw)) return true;
  }

  const generalTravelWords = [
    'เที่ยว', 'ทริป', 'ร้านอาหาร', 'คาเฟ่', 'ที่พัก', 'โรงแรม', 'กินอะไรดี',
    'วันเดียว', '1 วัน', '2 วัน', '3 วัน', 'hidden gem', 'unseen', 'ของฝาก',
    'otop', 'รถไฟ', 'รถตู้', 'การเดินทาง', 'โรงพยาบาล', 'ตำรวจ', 'ฉุกเฉิน',
    'ประวัติศาสตร์', 'ปราสาท', 'น้ำตก', 'ถ้ำ', 'ภูเขา', 'วัด', 'ผีเสื้อ', 'ค้างคาว', 'ล่องแพ',
    'อากาศ', 'สภาพอากาศ', 'เส้นทาง', 'ระยะทาง', 'เวลาเดินทาง', 'แนะนำ', 'ชวนคุย',
    'มีอะไร', 'ที่ไหน', 'อร่อย', 'สวย', 'น่าไป'
  ];

  for (const tw of generalTravelWords) {
    if (q.includes(tw)) return true;
  }

  return false;
}

export function searchKnowledgeBase(query: string, districtFilter?: DistrictName | 'all', limit: number = 6): RAGSearchResult {
  const cacheKey = `rag:${query.trim().toLowerCase()}:${districtFilter || 'all'}:${limit}`;
  const cached = getFromCache(RAG_CACHE, cacheKey);
  if (cached) {
    return cached;
  }

  const normalizedQuery = query.toLowerCase().trim();
  const queryTokens = normalizedQuery.split(/[\s,.\-—()\/&]+/).filter(t => t.length >= 2);

  const detectedDistricts: DistrictName[] = [];
  for (const dist of SAKAEO_DISTRICTS) {
    if (normalizedQuery.includes(dist.name.toLowerCase()) || normalizedQuery.includes(dist.nameEn.toLowerCase())) {
      detectedDistricts.push(dist.name);
    }
  }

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

    // Exact or partial substring match on Name
    if (nameLower.includes(normalizedQuery) || nameEnLower.includes(normalizedQuery)) {
      score += 60;
    }

    // Token matching
    for (const qt of queryTokens) {
      if (nameLower.includes(qt) || nameEnLower.includes(qt)) {
        score += 30;
      } else if (item.tags?.some(t => t.toLowerCase().includes(qt))) {
        score += 20;
      } else if (item.highlights?.some(h => h.toLowerCase().includes(qt))) {
        score += 15;
      } else if (summaryLower.includes(qt)) {
        score += 10;
      } else if (descLower.includes(qt)) {
        score += 5;
      } else if (item.searchTokens?.has(qt)) {
        score += 4;
      }
    }

    // District matching boost
    if (detectedDistricts.length > 0) {
      if (detectedDistricts.includes(item.district)) {
        score += 25;
      }
    }

    // Category matching boost
    if (detectedCategory && item.category === detectedCategory) {
      score += 20;
    }

    // Intent boosts
    if (normalizedQuery.includes('hidden') || normalizedQuery.includes('ลับ') || normalizedQuery.includes('unseen')) {
      if (item.tags?.some(t => ['Hidden Gems', 'Unseen', 'Unseen Thailand', 'อาหารเวียดนาม'].includes(t))) {
        score += 25;
      }
    }

    score += item.confidenceScore * 5;

    if (score > 5) {
      scoredItems.push({ item, score });
    }
  }

  scoredItems.sort((a, b) => b.score - a.score);

  let finalItems: KnowledgeItem[] = scoredItems.slice(0, limit).map(s => s.item);

  if (finalItems.length === 0) {
    if (districtFilter && districtFilter !== 'all') {
      finalItems = SAKAEO_KNOWLEDGE_BASE.filter(i => i.district === districtFilter).slice(0, limit);
    } else if (detectedCategory) {
      finalItems = SAKAEO_KNOWLEDGE_BASE.filter(i => i.category === detectedCategory).slice(0, limit);
    } else {
      finalItems = SAKAEO_KNOWLEDGE_BASE.slice(0, limit);
    }
  }

  const topConfidence = finalItems.length > 0 ? Math.round(finalItems[0].confidenceScore * 100) : 98;

  const result: RAGSearchResult = {
    items: finalItems,
    query,
    matchType: scoredItems.length > 0 ? 'hybrid' : 'semantic',
    topConfidence,
    detectedDistricts,
    detectedCategory
  };

  setInCache(RAG_CACHE, cacheKey, result);
  return result;
}

export function formatRAGContextForPrompt(ragResult: RAGSearchResult): string {
  if (!ragResult.items || ragResult.items.length === 0) {
    return 'ไม่มีข้อมูลเฉพาะเจาะจงใน Knowledge Base สำหรับการค้นหานี้ โปรดใช้ความรู้ทั่วไปเกี่ยวกับจังหวัดสระแก้วอย่างแม่นยำ';
  }

  const advisory = getSakaeoLiveAdvisory(ragResult.detectedDistricts[0]);

  const chunks = ragResult.items.map((item, idx) => {
    const mapsLink = `https://www.google.com/maps/dir/?api=1&destination=${item.coordinates.lat},${item.coordinates.lng}`;
    return `
[เอกสารอ้างอิงที่ ${idx + 1}]: ${item.name} (${item.nameEn})
- อำเภอ: ${item.district} | หมวดหมู่: ${item.category}
- สรุป: ${item.summary}
- รายละเอียด: ${item.fullDescription}
- ไฮไลต์: ${item.highlights ? item.highlights.join('; ') : 'N/A'}
- เวลาทำการ: ${item.openingHours || 'ตลอดวัน'} | ฤดู/เวลาที่เหมาะสม: ${item.bestTime || 'ตลอดปี'}
- ค่าธรรมเนียม/ราคา: ${item.fee || item.priceRange || 'เข้าชมฟรี/ตามการสั่งซื้อ'}
- พิกัด GPS: ละติจูด ${item.coordinates.lat}, ลองจิจูด ${item.coordinates.lng} (แผนที่: ${mapsLink})
- ที่อยู่: ${item.address} | ติดต่อ: ${item.contact || 'N/A'}
- คำแนะนำพิเศษ (Tips): ${item.tips ? item.tips.join('; ') : 'N/A'}
- แหล่งข้อมูลที่ตรวจสอบแล้ว: ${item.verifiedSource} (อัปเดตล่าสุด: ${item.lastUpdated})
- ความน่าเชื่อถือ: ${(item.confidenceScore * 100).toFixed(0)}%
`;
  }).join('\n----------------------------------------\n');

  return `=== ฐานข้อมูลจริงของจังหวัดสระแก้ว (Sakaeo Grounded Knowledge Base) ===
[ข้อมูลสภาพอากาศและคำแนะนำฤดูกาลปัจจุบัน]:
- ฤดูกาล: ${advisory.season} (${advisory.tempRange}) | สภาพอากาศ: ${advisory.condition}
- ดัชนีชมผีเสื้อปางสีดา: ${advisory.butterflyIndex}
- เวลาชมฝูงค้างคาวบินเขาฉกรรจ์: ${advisory.batFlightTime}
- ช่วงเวลาถ่ายรูปเสาดินละลุ: ${advisory.laluSunlightTime}
- คำแนะนำการเดินทาง: ${advisory.advice}

${chunks}
============================================================`;
}

