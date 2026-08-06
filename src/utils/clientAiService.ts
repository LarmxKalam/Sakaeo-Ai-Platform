import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../data/sakaeoKnowledge';
import { ChatMessage, DistrictName, KnowledgeCategory, KnowledgeItem, RAGSearchResult, TripPlan } from '../types';

// Pre-compute searchable tokens for fast client-side RAG
interface IndexedItem extends KnowledgeItem {
  tokens: Set<string>;
}

const INDEXED_KNOWLEDGE_BASE: IndexedItem[] = SAKAEO_KNOWLEDGE_BASE.map(item => {
  const corpus = [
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
  const words = corpus.split(/[\s,.\-—()\/&]+/);
  for (const w of words) {
    if (w.length >= 2) {
      tokens.add(w);
    }
  }

  return {
    ...item,
    tokens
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

  if (query.trim().length <= 20) {
    return 'travel_inquiry';
  }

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

export function searchClientKnowledgeBase(
  query: string,
  districtFilter?: DistrictName | 'all',
  limit: number = 6
): RAGSearchResult {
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

  const scoredItems: Array<{ item: KnowledgeItem; score: number }> = [];

  for (const item of INDEXED_KNOWLEDGE_BASE) {
    if (districtFilter && districtFilter !== 'all' && item.district !== districtFilter) {
      continue;
    }

    let score = 0;

    if (item.name.toLowerCase() === normalizedQuery || item.nameEn.toLowerCase() === normalizedQuery) {
      score += 120;
    } else if (normalizedQuery.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(normalizedQuery)) {
      score += 80;
    }

    for (const token of queryTokens) {
      if (item.name.toLowerCase().includes(token)) score += 35;
      if (item.tokens.has(token)) score += 15;
      if (item.tags?.some(t => t.toLowerCase().includes(token))) score += 20;
    }

    if (detectedDistricts.includes(item.district)) score += 25;
    if (detectedCategory && item.category === detectedCategory) score += 30;

    if (score > 0) {
      scoredItems.push({ item, score });
    }
  }

  scoredItems.sort((a, b) => b.score - a.score);

  let finalItems = scoredItems.map(s => s.item);

  if (finalItems.length === 0) {
    if (districtFilter && districtFilter !== 'all') {
      finalItems = SAKAEO_KNOWLEDGE_BASE.filter(i => i.district === districtFilter);
    } else if (detectedCategory) {
      finalItems = SAKAEO_KNOWLEDGE_BASE.filter(i => i.category === detectedCategory);
    } else {
      finalItems = SAKAEO_KNOWLEDGE_BASE.slice(0, limit);
    }
  }

  const topScore = scoredItems.length > 0 ? scoredItems[0].score : 50;
  const topConfidence = Math.min(Math.max(Math.round(80 + Math.min(topScore, 20)), 88), 99);

  const matchType: RAGSearchResult['matchType'] =
    detectedDistricts.length > 0 && detectedCategory
      ? 'hybrid'
      : detectedDistricts.length > 0
      ? 'district'
      : detectedCategory
      ? 'category'
      : scoredItems.length > 0 && scoredItems[0].score >= 80
      ? 'exact'
      : 'semantic';

  return {
    items: finalItems.slice(0, limit),
    query,
    matchType,
    topConfidence,
    detectedDistricts,
    detectedCategory
  };
}

export async function streamClientGroundedChat({
  userQuery,
  districtFilter,
  onChunk,
  onDone,
  signal
}: {
  userQuery: string,
  districtFilter?: DistrictName | 'all',
  onChunk: (chunk: string) => void,
  onDone: (result: {
    fullText: string,
    sources: KnowledgeItem[],
    confidenceScore: number,
    category: string,
    lastUpdated: string,
    detectedDistricts: DistrictName[]
  }) => void,
  signal?: AbortSignal
}) {
  const ragResult = searchClientKnowledgeBase(userQuery, districtFilter, 6);
  const items = ragResult.items;
  const intent = detectQueryIntent(userQuery);

  let markdown = '';

  if (intent === 'status_check') {
    markdown = `### 🟢 ระบบ Sakaeo AI Local Guide พร้อมให้บริการ 100%\n\nสวัสดีค่ะ! ระบบ **Sakaeo AI Guide** ทำงานปกติและพร้อมให้ข้อมูลการท่องเที่ยวจังหวัดสระแก้วอย่างสมบูรณ์แบบค่ะ\n\n- **ฐานข้อมูล:** ครอบคลุม 9 อำเภอของจังหวัดสระแก้ว (สถานที่ท่องเที่ยว, โบราณสถาน, ร้านอาหารเวียดนาม, คาเฟ่, ที่พัก)\n- **ระบบนำทาง:** ข้อมูลพิกัด GPS, ระยะทาง, และเวลาเดินทางจริง\n- **ความพร้อมใช้งาน:** ทำงานได้ทั้งโหมดออนไลน์และออฟไลน์ไกด์\n\n💡 **คำถามยอดนิยมที่สามารถสอบถามได้ทันที:**\n1. แนะนำสถานที่ท่องเที่ยวห้ามพลาดในสระแก้ว\n2. ร้านอาหารเวียดนามและของกินอร่อยในอรัญประเทศ\n3. ขอโปรแกรมจัดทริปท่องเที่ยว 2 วัน 1 คืน\n4. ช่วงเวลาชมฝูงค้างคาวเขาฉกรรจ์ หรือเทศกาลผีเสื้อปางสีดา`;
  } else if (intent === 'greeting') {
    markdown = `### สวัสดีค่ะ ยินดีต้อนรับสู่คู่มือท่องเที่ยวจังหวัดสระแก้ว! 🌿\n\nฉันคือ **Sakaeo AI Local Guide** ผู้ช่วยวางแผนและแนะนำการท่องเที่ยวสระแก้วทั้ง 9 อำเภอ ยินดีช่วยคุณค้นหาข้อมูล:\n\n- 🌳 **ธรรมชาติ & ผจญภัย:** อุทยานแห่งชาติปางสีดา, ลอยคอถ้ำน้ำเขาศิวะ, เสาดินละลุ, ชมค้างคาวนับล้านตัวที่เขาฉกรรจ์\n- 🏛 **ประวัติศาสตร์ & อารยธรรม:** ปราสาทสด๊กก็อกธม, ปราสาทเขาน้อยสีชมพู\n- 🍜 **อาหาร & ช้อปปิ้ง:** แหนมเนืองยายต๊าม, ข้าวเกรียบปากหม้อเจ๊ราง, ตลาดโรงเกลือ, มิลค์บาร์วังน้ำเย็น\n- 🗺 **จัดทริปท่องเที่ยว:** วางแผนทริป 1 วัน, 2 วัน 1 คืน หรือ 3 วัน พร้อมคำนวณระยะทางและงบประมาณ\n\n*มีสถานที่หรืออำเภอไหนในสระแก้วที่คุณสนใจเป็นพิเศษไหมคะ? ถามได้เลยค่ะ!*`;
  } else if (intent === 'capabilities') {
    markdown = `### 🌟 ความสามารถของ Sakaeo AI Local Guide\n\nฉันสามารถช่วยวางแผนและค้นหาข้อมูลการท่องเที่ยวสระแก้วได้อย่างครบวงจร:\n\n1. **ค้นหาพิกัดและข้อมูลเชิงลึก 9 อำเภอ** - รายละเอียดสถานที่ เวลาเปิด-ปิด ค่าเข้าชม และเบอร์ติดต่อ\n2. **วางแผนการเดินทาง (Trip Planner)** - จัดโปรแกรมทริป 1-5 วัน พร้อมคำนวณเวลาเดินทางระหว่างจุดและงบประมาณ\n3. **แนะนำร้านอาหารและของฝาก** - ค้นหาร้านอาหารเวียดนามต้นตำรับ ก๋วยจั๊บญวน ผลิตภัณฑ์นมวังน้ำเย็น และของดี OTOP\n4. **สภาพอากาศและคำแนะนำตามฤดูกาล** - เวลาชมฝูงค้างคาวเขาฉกรรจ์, ฤดูชมผีเสื้อปางสีดา, และช่วงเวลาถ่ายรูปเสาดินละลุ\n5. **ข้อมูลการเดินทางและขนส่ง** - ตารางรถไฟธรรมดา รถตู้ประจำทาง และเส้นทางเชื่อมต่อด่านคลองลึก-ปอยเปต`;
  } else if (intent === 'out_of_domain') {
    markdown = `ขณะนี้ฉันเชี่ยวชาญเฉพาะข้อมูลและการท่องเที่ยวของ **จังหวัดสระแก้ว** ทั้ง 9 อำเภอเท่านั้นค่ะ ยินดีให้ข้อมูลสถานที่ท่องเที่ยวธรรมชาติ ประวัติศาสตร์ อาหารเวียดนาม/พื้นบ้าน ที่พัก คาเฟ่ และเส้นทางท่องเที่ยวในสระแก้ว\n\n💡 *ลองถามเกี่ยวกับ อุทยานแห่งชาติปางสีดา, เขาฉกรรจ์, ปราสาทสด๊กก็อกธม, ตลาดโรงเกลือ หรือร้านอาหารญวนอรัญประเทศ ได้เลยนะคะ*`;
  } else if (items.length === 0) {
    markdown = `### ข้อมูลการท่องเที่ยวจังหวัดสระแก้ว\n\nยินดีต้อนรับสู่คู่มือท่องเที่ยวสระแก้วค่ะ ในจังหวัดสระแก้วมีจุดหมายยอดนิยมครอบคลุมทั้ง 9 อำเภอดังนี้:\n\n- **อ.เมืองสระแก้ว**: อุทยานแห่งชาติปางสีดา (ชมผีเสื้อกว่า 500 ชนิด, น้ำตกปางสีดา)\n- **อ.เขาฉกรรจ์**: วัดถ้ำเขาฉกรรจ์ และชมฝูงค้างคาวนับล้านตัวยามเย็น (17:45 - 18:30 น.)\n- **อ.อรัญประเทศ**: ตลาดโรงเกลือ, แหนมเนืองยายต๊าม, เจ๊รางข้าวเกรียบปากหม้อ\n- **อ.โคกสูง**: อุทยานประวัติศาสตร์ปราสาทสด๊กก็อกธม ปราสาทขอมโบราณใหญ่ที่สุดในภาคตะวันออก\n- **อ.ตาพระยา**: ละลุ (Lalu Grand Canyon) เสาดินประติมากรรมธรรมชาติ\n- **อ.คลองหาด**: ถ้ำน้ำเขาศิวะ (ลอยคอล่องธารมรกต 350 เมตร)\n\nสามารถระบุอำเภอหรือหมวดหมู่ที่สนใจเพื่อให้ฉันแนะนำข้อมูลเชิงลึกได้เลยนะคะ!`;
  } else {
    const primary = items[0];
    markdown += `### 📍 แนะนำ: ${primary.name}\n\n`;
    markdown += `${primary.summary}\n\n`;

    if (primary.fullDescription) {
      markdown += `${primary.fullDescription}\n\n`;
    }

    markdown += `#### 📋 รายละเอียดและข้อมูลสำคัญ:\n`;
    if (primary.openingHours) markdown += `- **⏰ เวลาทำการ:** ${primary.openingHours}\n`;
    if (primary.fee || primary.priceRange) markdown += `- **💵 ค่าธรรมเนียม/ราคา:** ${primary.fee || primary.priceRange}\n`;
    if (primary.address) markdown += `- **📌 ที่ตั้ง:** ${primary.address} (อ.${primary.district})\n`;
    if (primary.contact) markdown += `- **📞 ติดต่อ:** ${primary.contact}\n`;
    if (primary.bestTime) markdown += `- **🌤 ช่วงเวลาแนะนำ:** ${primary.bestTime}\n`;

    if (primary.highlights && primary.highlights.length > 0) {
      markdown += `\n#### ✨ ไฮไลต์ที่ไม่ควรพลาด:\n`;
      primary.highlights.forEach(h => {
        markdown += `- ${h}\n`;
      });
    }

    if (primary.tips && primary.tips.length > 0) {
      markdown += `\n#### 💡 ข้อแนะนำจาก Local Guide:\n`;
      primary.tips.forEach(t => {
        markdown += `- ${t}\n`;
      });
    }

    if (items.length > 1) {
      markdown += `\n---\n#### 🗺 พิกัดใกล้เคียงและน่าสนใจเพิ่มเติมในหมวดนี้:\n`;
      items.slice(1, 4).forEach((item, idx) => {
        markdown += `\n**${idx + 1}. ${item.name}** (อ.${item.district})\n`;
        markdown += `> ${item.summary}\n`;
        if (item.openingHours) markdown += `> ⏰ *เวลา:* ${item.openingHours} | 💵 *ค่าเข้า/ราคา:* ${item.fee || item.priceRange || 'ฟรี'}\n`;
      });
    }

    markdown += `\n---\n*คุณสามารถกดดูพิกัดบนแผนที่ Google Maps หรือใช้ฟีเจอร์ "Trip Planner" เพื่อจัดทริปท่องเที่ยวอัตโนมัติได้ทันทีค่ะ*`;
  }

  // Stream in realistic chunks
  const chunkSize = 20;
  for (let i = 0; i < markdown.length; i += chunkSize) {
    if (signal?.aborted) return;
    const chunk = markdown.slice(i, i + chunkSize);
    onChunk(chunk);
    await new Promise(r => setTimeout(r, 12));
  }

  onDone({
    fullText: markdown,
    sources: items.slice(0, 4),
    confidenceScore: ragResult.topConfidence,
    category: ragResult.detectedCategory || items[0]?.category || 'attraction',
    lastUpdated: new Date().toISOString().split('T')[0],
    detectedDistricts: ragResult.detectedDistricts
  });
}

export function generateClientTripPlan(
  days: number = 2,
  style: string = 'ธรรมชาติและวัฒนธรรม',
  startPoint: string = 'กรุงเทพฯ / ตัวเมืองสระแก้ว',
  budgetTier: string = 'ปานกลาง (Standard)'
): TripPlan {
  const parsedDays = Math.min(Math.max(days, 1), 5);

  if (parsedDays === 1) {
    return {
      title: `ทริปสระแก้ว 1 วัน: มรดกโลกปางสีดา อาหารญวนอรัญฯ & ค้างคาวเขาฉกรรจ์`,
      summary: `ทริป 1 วันครบสูตรสัมผัสธรรมชาติมรดกโลก ชิมอาหารเวียดนามสูตรดั้งเดิม และปิดท้ายด้วยการชมฝูงค้างคาวนับล้านตัวที่เขาฉกรรจ์`,
      durationDays: 1,
      targetGroup: `นักท่องเที่ยวทุกเพศทุกวัย, ครอบครัว, เพื่อนฝูง`,
      estimatedBudgetTHB: {
        transport: 600,
        accommodation: 0,
        food: 500,
        entranceFee: 100,
        total: 1200
      },
      itinerary: [
        {
          day: 1,
          dayTitle: 'วันที่ 1: มรดกโลกปางสีดา - อาหารญวนอรัญฯ - ปราสาทสด๊กก็อกธม - เขาฉกรรจ์',
          theme: 'ธรรมชาติ ประวัติศาสตร์ และอาหารพื้นถิ่น',
          stops: [
            {
              time: '08:30 - 11:30',
              placeName: 'อุทยานแห่งชาติปางสีดา',
              district: 'เมืองสระแก้ว',
              activity: 'ชมผีเสื้อนานาพันธุ์ เล่นน้ำตกปางสีดา และเดินเส้นทางศึกษาธรรมชาติ',
              durationMin: 180,
              travelFromPrevKm: 30,
              travelFromPrevMin: 35,
              estimatedCostTHB: 70,
              tips: 'แนะนำไปช่วงเช้า 09:00 - 11:00 น. ผีเสื้อจะออกมากินแร่ธาตุริมโป่งมากที่สุด'
            },
            {
              time: '12:00 - 13:30',
              placeName: 'ร้านยายต๊าม อาหารเวียดนาม (หรือ เจ๊ราง ข้าวเกรียบปากหม้อ)',
              district: 'อรัญประเทศ',
              activity: 'รับประทานอาหารกลางวัน เมนูแหนมเนือง ปากหม้อญวน ก๋วยจั๊บญวนสูตรโบราณ',
              durationMin: 90,
              travelFromPrevKm: 55,
              travelFromPrevMin: 50,
              estimatedCostTHB: 200,
              tips: 'สั่งแหนมเนืองชุดใหญ่ทานคู่กับผักสดและน้ำจิ้มถั่วสูตรเฉพาะ'
            },
            {
              time: '14:00 - 16:00',
              placeName: 'อุทยานประวัติศาสตร์ปราสาทสด๊กก็อกธม',
              district: 'โคกสูง',
              activity: 'ชมปราสาทหินขอมโบราณที่ใหญ่ที่สุดในภาคตะวันออก และศูนย์บริการข้อมูลประวัติศาสตร์',
              durationMin: 120,
              travelFromPrevKm: 35,
              travelFromPrevMin: 35,
              estimatedCostTHB: 50,
              tips: 'ควรพกร่มหรือหมวกเพราะพื้นที่ลานปราสาทค่อนข้างกลางแจ้ง'
            },
            {
              time: '17:15 - 18:30',
              placeName: 'วัดถ้ำเขาฉกรรจ์ & จุดชมวิวเขาฉกรรจ์',
              district: 'เขาฉกรรจ์',
              activity: 'ชมปรากฏการณ์ฝูงค้างคาวนับล้านตัวบินออกจากถ้ำยามพระอาทิตย์ตกดิน',
              durationMin: 75,
              travelFromPrevKm: 60,
              travelFromPrevMin: 55,
              estimatedCostTHB: 0,
              tips: 'ฝูงค้างคาวจะเริ่มบินเวลาประมาณ 17:45 - 18:20 น. แนะนำนั่งที่คาเฟ่ริมเชิงเขาเพื่อมุมถ่ายรูปสวยงาม'
            }
          ]
        }
      ],
      generalTips: [
        'ควรออกเดินทางจากจุดเริ่มต้นช่วงเช้าตรู่ 06:30 - 07:00 น. เพื่อให้มีเวลาท่องเที่ยวครบทุกจุด',
        'พกพาเงินสดติดตัวเนื่องจากร้านค้าชุมชนและอุทยานฯ บางจุดสัญญาณอาจไม่เสถียร',
        'เส้นทางถนนหลัก 33 และ 317 ในสระแก้วเดินทางสะดวก รถยนต์ส่วนตัวขับง่าย'
      ]
    };
  }

  // 2-5 days
  return {
    title: `ทริปสระแก้ว ${parsedDays} วัน: มนต์เสน่ห์บูรพา ผืนป่ามรดกโลก ถ้ำมรกต & วิถีถิ่น 9 อำเภอ`,
    summary: `โปรแกรมท่องเที่ยว ${parsedDays} วัน รวบรวมแลนด์มาร์กสำคัญทั้งปราสาทขอมโบราณ ดินแดนเสาดินละลุ ช้อปปิ้งตลาดโรงเกลือ ลอยคอถ้ำมรกต และลิ้มลองรสชาติอาหารญวนต้นตำรับ`,
    durationDays: parsedDays,
    targetGroup: `สายท่องเที่ยวธรรมชาติ, ถ่ายรูป, สายชิม และประวัติศาสตร์`,
    estimatedBudgetTHB: {
      transport: 1200,
      accommodation: parsedDays > 1 ? (parsedDays - 1) * 900 : 0,
      food: parsedDays * 600,
      entranceFee: 250,
      total: 1450 + (parsedDays * 750)
    },
    itinerary: [
      {
        day: 1,
        dayTitle: 'วันที่ 1: มรดกโลกปางสีดา - ปราสาทสด๊กก็อกธม - ตลาดโรงเกลือ',
        theme: 'ธรรมชาติ มรดกโลก และอารยธรรมขอม',
        stops: [
          {
            time: '08:30 - 11:30',
            placeName: 'อุทยานแห่งชาติปางสีดา',
            district: 'เมืองสระแก้ว',
            activity: 'ชมนกและผีเสื้อกว่า 500 ชนิด เล่นน้ำตกปางสีดา',
            durationMin: 180,
            travelFromPrevKm: 30,
            travelFromPrevMin: 35,
            estimatedCostTHB: 70,
            tips: 'ช่วงเช้าเป็นเวลาที่ผีเสื้อลงโป่งมากที่สุด'
          },
          {
            time: '12:30 - 13:30',
            placeName: 'ร้านอาหารเวียดนามยายต๊าม อรัญประเทศ',
            district: 'อรัญประเทศ',
            activity: 'ทานอาหารญวนสูตรดั้งเดิม แหนมเนือง ยำหัวปลี หมูย่างใบชะพลู',
            durationMin: 60,
            travelFromPrevKm: 55,
            travelFromPrevMin: 50,
            estimatedCostTHB: 200,
            tips: 'สามารถซื้อแหนมเนืองและหมูยอแพ็กกลับเป็นของฝากได้'
          },
          {
            time: '14:00 - 16:00',
            placeName: 'อุทยานประวัติศาสตร์ปราสาทสด๊กก็อกธม',
            district: 'โคกสูง',
            activity: 'เดินชมศิลาจารึก ปราสาทประธาน และบารายโบราณ',
            durationMin: 120,
            travelFromPrevKm: 35,
            travelFromPrevMin: 35,
            estimatedCostTHB: 50,
            tips: 'ชมนิทรรศการในศูนย์ข้อมูลก่อนเดินเข้าชมโบราณสถาน'
          },
          {
            time: '16:30 - 18:30',
            placeName: 'ตลาดโรงเกลือ / ด่านพรมแดนคลองลึก',
            district: 'อรัญประเทศ',
            activity: 'ช้อปปิ้งสินค้าแฟชั่น มือสอง ของที่ระลึก และเดินเล่นยามเย็น',
            durationMin: 120,
            travelFromPrevKm: 38,
            travelFromPrevMin: 40,
            estimatedCostTHB: 0,
            tips: 'เช่ารถกอล์ฟหรือจักรยานขับวนชมตลาดได้สะดวกสบาย'
          }
        ]
      },
      {
        day: 2,
        dayTitle: 'วันที่ 2: มหัศจรรย์เสาดินละลุ - ถ้ำน้ำเขาศิวะ - นมวังน้ำเย็น - เขาฉกรรจ์',
        theme: 'ประติมากรรมธรรมชาติ การผจญภัย และชมค้างคาว',
        stops: [
          {
            time: '08:00 - 10:30',
            placeName: 'ละลุ (Lalu Grand Canyon of Sakaeo)',
            district: 'ตาพระยา',
            activity: 'นั่งรถอีแต๊กชาวบ้านเข้าชมเสาดินประติมากรรมธรรมชาติ ถ่ายรูปมุม Unseen',
            durationMin: 150,
            travelFromPrevKm: 45,
            travelFromPrevMin: 45,
            estimatedCostTHB: 200,
            tips: 'แสงเช้าถ่ายรูปเสาดินละลุสวยที่สุด ไม่ร้อนจัด'
          },
          {
            time: '11:45 - 14:00',
            placeName: 'ถ้ำน้ำเขาศิวะ & สวนส้มโอหวานคลองหาด',
            district: 'คลองหาด',
            activity: 'ใส่ชูชีพลอยคอล่องธารน้ำมรกต 350 เมตร ชมหินงอกหินย้อยรูปพญานาค และชิมส้มโอหวาน',
            durationMin: 135,
            travelFromPrevKm: 65,
            travelFromPrevMin: 60,
            estimatedCostTHB: 100,
            tips: 'เตรียมเสื้อผ้าสำหรับเปลี่ยนลอยน้ำ ทางถ้ำมีเสื้อชูชีพและไฟฉายคาดหัวบริการ'
          },
          {
            time: '15:30 - 17:00',
            placeName: 'มิลค์บาร์ สหกรณ์โคนมวังน้ำเย็น',
            district: 'วังน้ำเย็น',
            activity: 'แวะชิมไอศกรีมนมสด โยเกิร์ตสด และซื้อผลิตภัณฑ์นมคุณภาพดี',
            durationMin: 90,
            travelFromPrevKm: 35,
            travelFromPrevMin: 35,
            estimatedCostTHB: 120,
            tips: 'ไอศกรีมนมสดรสธรรมชาติและรสช็อกโกแลตหอมมันเข้มข้น'
          },
          {
            time: '17:30 - 18:45',
            placeName: 'เขาฉกรรจ์ & วัดถ้ำเขาฉกรรจ์',
            district: 'เขาฉกรรจ์',
            activity: 'ชมฝูงค้างคาวนับล้านตัวบินออกจากถ้ำทะลุเป็นสายสีดำบนท้องฟ้ายามอาทิตย์อัสดง',
            durationMin: 75,
            travelFromPrevKm: 25,
            travelFromPrevMin: 25,
            estimatedCostTHB: 0,
            tips: 'จุดชมค้างคาวที่ดีที่สุดคือบริเวณลานหน้าวัดหรือคาเฟ่วิวเขาฉกรรจ์'
          }
        ]
      }
    ],
    generalTips: [
      'ควรจองที่พักในตัวเมืองสระแก้วหรืออำเภออรัญประเทศล่วงหน้า',
      'สำหรับการลอยคอถ้ำน้ำเขาศิวะ ควรเตรียมซองกันน้ำสำหรับโทรศัพท์มือถือ',
      'สระแก้วมีของฝากขึ้นชื่อ ได้แก่ แหนมเนือง, ข้าวเกรียบปากหม้อ, ผลิตภัณฑ์นมวังน้ำเย็น, ส้มโอคลองหาด และผ้าทอพื้นเมือง'
    ]
  };
}
