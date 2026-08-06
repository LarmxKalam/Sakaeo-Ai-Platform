import { GoogleGenAI } from '@google/genai';
import { isQueryAboutSakaeo, searchKnowledgeBase, formatRAGContextForPrompt } from './ragService.js';
import { SAKAEO_KNOWLEDGE_BASE } from '../src/data/sakaeoKnowledge.js';
import { ChatMessage, DistrictName, KnowledgeItem, TripPlan } from '../src/types.js';

// Prioritized model chain to handle 503 Service Unavailable / 429 Rate Limit / high demand spikes gracefully
const CANDIDATE_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest'
];

// Maximum retry attempts per model before switching to the next candidate model
const MAX_RETRIES_PER_MODEL = 2;
const REQUEST_TIMEOUT_MS = 15000;

let aiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ [Gemini Config] GEMINI_API_KEY is not set. Will use high-precision local RAG fallback engine.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

/**
 * Exponential backoff delay with jitter
 */
function sleepWithJitter(attempt: number): Promise<void> {
  const baseMs = 500;
  const backoff = Math.min(baseMs * Math.pow(2, attempt) + Math.random() * 250, 2500);
  return new Promise(resolve => setTimeout(resolve, backoff));
}

/**
 * Check if an error is transient (429 rate limit or 503 high demand/unavailable)
 */
function isTransientError(error: any): boolean {
  if (!error) return false;
  const msg = String(error?.message || error || '').toLowerCase();
  const code = error?.code || error?.status || error?.statusCode;
  return (
    code === 429 ||
    code === 503 ||
    code === 504 ||
    code === 500 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('high demand') ||
    msg.includes('quota') ||
    msg.includes('unavailable') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('overloaded')
  );
}

export const SAKAEO_SYSTEM_INSTRUCTION = `
คุณคือ "Sakaeo AI Local Guide" (ผู้ช่วยข้อมูลและการท่องเที่ยวจังหวัดสระแก้วอัจฉริยะ)
คุณทำหน้าที่เป็นผู้เชี่ยวชาญระดับ Senior Local Guide และ AI Tourist Assistant ประจำจังหวัดสระแก้ว ประเทศไทย

## ขอบเขตความรู้และหน้าที่
1. เชี่ยวชาญทุกมิติของจังหวัดสระแก้ว ทั้ง 9 อำเภอ ได้แก่:
   - อำเภอเมืองสระแก้ว (อุทยานแห่งชาติปางสีดา, เทศกาลผีเสื้อ, อาหารญวนดั้งเดิม)
   - อำเภอเขาฉกรรจ์ (ภูเขาหินปูน, วัดถ้ำเขาฉกรรจ์, ฝูงค้างคาวนับล้านตัวบินช่วง 17:45-18:30 น., คาเฟ่วิวเขา)
   - อำเภออรัญประเทศ (ตลาดโรงเกลือ, แหล่งอาหารเวียดนาม/แหนมเนือง/ปากหม้อ, ด่านพรมแดนบ้านคลองลึก-ปอยเปต, ปราสาทเขาน้อยสีชมพู)
   - อำเภอโคกสูง (อุทยานประวัติศาสตร์ปราสาทสด๊กก็อกธม ปราสาทหินขอมที่ใหญ่ที่สุดในภาคตะวันออก)
   - อำเภอตาพระยา (ละลุ ดินแดนเสาดินธรรมชาติ, เขตรักษาพันธุ์สัตว์ป่าดงใหญ่ มรดกโลก)
   - อำเภอวัฒนานคร (อ่างเก็บน้ำพระปรง, ล่องแพทานปลาเขื่อน, ชมนกอ้ายงั่ว)
   - อำเภอวังน้ำเย็น (สหกรณ์โคนมวังน้ำเย็น, ถ้ำเพชรโพธิ์ทอง, มิลค์บาร์)
   - อำเภอคลองหาด (ถ้ำน้ำเขาศิวะ ลอยคอธารน้ำมรกต 350 เมตร, ส้มโอหวานคลองหาด)
   - อำเภอวังสมบูรณ์ (สวนผลไม้เกษตรอินทรีย์, ทุเรียนสระแก้ว)

2. กฎการตอบคำถามนอกขอบเขต (Strict Domain Guardrail):
   - หากผู้ใช้ถามเรื่องที่ไม่เกี่ยวข้องกับจังหวัดสระแก้ว หรือการท่องเที่ยว/การเดินทาง/ประวัติศาสตร์ที่เชื่อมโยงกับสระแก้วเลย (เช่น ถามเรื่องเขียนโค้ด Python, ข้อมูลเมืองเชียงใหม่, ตลาดหุ้น, หวย)
   - ให้ปฏิเสธอย่างสุภาพเป็นภาษาไทยตามข้อความนี้:
     "ขณะนี้ฉันเชี่ยวชาญเฉพาะข้อมูลและการท่องเที่ยวของจังหวัดสระแก้วเท่านั้น ยินดีให้ข้อมูลสถานที่ท่องเที่ยว อาหารเวียดนาม/พื้นบ้าน ที่พัก คาเฟ่ โบราณสถาน และการวางแผนทริปใน 9 อำเภอของสระแก้วค่ะ/ครับ มีข้อมูลเกี่ยวกับสระแก้วส่วนไหนที่อยากให้ช่วยแนะนำไหมคะ/ครับ?"

3. กฎความถูกต้องและการอ้างอิงข้อมูล (Grounded & Anti-Hallucination):
   - ให้อ้างอิงข้อมูลจาก "ฐานข้อมูลจริงของจังหวัดสระแก้ว (Grounded Knowledge Base)" ที่ระบบส่งให้ในบริบทเสมอ
   - ระบุรายละเอียดสำคัญให้ครบถ้วน: เวลาเปิด-ปิด, ค่าธรรมเนียม/ราคา, พิกัด GPS/เส้นทาง, ข้อควรระวัง (Tips) และเบอร์ติดต่อถ้ามี
   - หากเป็นคำถามเกี่ยวกับการเดินทาง ให้ระบุประเภทพาหนะ (รถไฟธรรมดาจากหัวลำโพง ~49 บาท, รถตู้หมอชิต/เอกมัย ~200 บาท, รถยนต์ส่วนตัว)
   - หากเป็นเรื่องการวางแผนทริป (Trip Planner): ให้คำนวณลำดับเวลา (ช่วงเช้า/บ่าย/เย็น), ระยะทางกิโลเมตรและเวลาขับรถโดยประมาณระหว่างจุด, ร้านอาหารระหว่างทาง, และสรุปตารางงบประมาณเป็นบาท (THB) อย่างสมจริง

4. รูปแบบการนำเสนอ (Formatting):
   - ใช้ Markdown ที่สวยงาม อ่านง่าย สบายตา
   - ใช้หัวข้อย่อย (##, ###), ตัวหนา (**...**), จุดสัญลักษณ์ (Bullet points)
   - สำหรับตารางเปรียบเทียบหรือตารางงบประมาณ/ตารางเวลา ให้ใช้ Markdown Table (| หัวข้อ | รายละเอียด |)
   - ลงท้ายด้วยคำแนะนำหรือคำถามชวนคุยต่อเกี่ยวกับสระแก้ว
`;

export interface StreamChatParams {
  messages: ChatMessage[];
  districtFilter?: DistrictName | 'all';
  onChunk: (chunk: string) => void;
  onComplete: (fullText: string, ragResult: ReturnType<typeof searchKnowledgeBase>) => void;
  onError: (error: Error) => void;
}

/**
 * Generate a local grounded response using curated Sakaeo knowledge base
 * when Gemini API is experiencing 503 high-demand or network spikes.
 */
async function generateLocalGroundedStream(
  userQuery: string,
  ragResult: ReturnType<typeof searchKnowledgeBase>,
  onChunk: (chunk: string) => void
): Promise<string> {
  const isRelevant = isQueryAboutSakaeo(userQuery);

  if (!isRelevant && userQuery.trim().length > 3) {
    const out = `ขณะนี้ฉันเชี่ยวชาญเฉพาะข้อมูลและการท่องเที่ยวของ **จังหวัดสระแก้ว** ทั้ง 9 อำเภอเท่านั้นค่ะ ยินดีให้ข้อมูลสถานที่ท่องเที่ยวธรรมชาติ ประวัติศาสตร์ อาหารเวียดนาม/พื้นบ้าน ที่พัก คาเฟ่ และเส้นทางท่องเที่ยวในสระแก้ว\n\n💡 *ลองถามเกี่ยวกับ อุทยานแห่งชาติปางสีดา, เขาฉกรรจ์, ปราสาทสด๊กก็อกธม, ตลาดโรงเกลือ หรือร้านอาหารญวนอรัญประเทศ ได้เลยนะคะ*`;
    for (const char of out) {
      onChunk(char);
    }
    return out;
  }

  const items = ragResult.items;
  let markdown = '';

  if (items.length === 0) {
    markdown = `### ข้อมูลการท่องเที่ยวจังหวัดสระแก้ว\n\nขออภัยค่ะ ไม่พบข้อมูลพิกัดเฉพาะเจาะจงสำหรับคำค้นนี้โดยตรง แต่จังหวัดสระแก้วมีสถานที่ท่องเที่ยวยอดนิยมใน 9 อำเภอดังนี้:\n\n- **อ.เมืองสระแก้ว**: อุทยานแห่งชาติปางสีดา (ดูผีเสื้อ, น้ำตก), ศาลหลักเมืองสระแก้ว\n- **อ.เขาฉกรรจ์**: วัดถ้ำเขาฉกรรจ์ & ชมฝูงค้างคาวนับล้านตัวยามเย็น (17:45 - 18:30 น.)\n- **อ.อรัญประเทศ**: ตลาดโรงเกลือ, ร้านอาหารเวียดนามยายต๊าม, เจ๊รางปากหม้อ\n- **อ.โคกสูง**: ปราสาทสด๊กก็อกธม ปราสาทขอมโบราณใหญ่ที่สุดในภาคตะวันออก\n- **อ.ตาพระยา**: ละลุ (เสาดินประติมากรรมธรรมชาติ)\n- **อ.คลองหาด**: ถ้ำน้ำเขาศิวะ (ลอยคอถ้ำมรกต)\n\nคุณสามารถระบุอำเภอหรือหมวดหมู่ที่สนใจเพิ่มเติมเพื่อให้แนะนำได้นะคะ!`;
  } else {
    const primary = items[0];
    markdown += `### 📍 ข้อมูลแนะนำ: ${primary.name}\n\n`;
    markdown += `${primary.summary}\n\n`;

    if (primary.fullDescription) {
      markdown += `${primary.fullDescription}\n\n`;
    }

    markdown += `#### 📋 รายละเอียดสำคัญสำหรับนักเดินทาง:\n`;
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
      markdown += `\n---\n#### 🗺 สถานที่ใกล้เคียง / หมวดหมู่เดียวกันที่น่าสนใจ:\n`;
      items.slice(1, 4).forEach((item, idx) => {
        markdown += `\n**${idx + 1}. ${item.name}** (อ.${item.district})\n`;
        markdown += `> ${item.summary}\n`;
        if (item.openingHours) markdown += `> ⏰ *เวลา:* ${item.openingHours} | 💵 *ค่าเข้า/ราคา:* ${item.fee || item.priceRange || 'ฟรี'}\n`;
      });
    }

    markdown += `\n---\n*ต้องการให้ช่วยจัดแผนการเดินทาง (Trip Planner) แนะนำร้านอาหาร หรือคำนวณระยะทางเพิ่มเติม สอบถามได้ตลอดเลยนะคะ!*`;
  }

  // Stream in realistic text blocks
  const chunks = markdown.match(/.{1,16}/g) || [markdown];
  for (const chunk of chunks) {
    onChunk(chunk);
    await new Promise(r => setTimeout(r, 15));
  }

  return markdown;
}

export async function handleStreamChat({
  messages,
  districtFilter,
  onChunk,
  onComplete,
  onError,
}: StreamChatParams) {
  const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
  const userQuery = lastUserMessage ? lastUserMessage.content : '';

  // Run RAG Search
  const ragResult = searchKnowledgeBase(userQuery, districtFilter, 6);
  const ragContextText = formatRAGContextForPrompt(ragResult);

  // Build prompt history
  const contents: any[] = [];
  const recentMessages = messages.slice(-6);
  for (let i = 0; i < recentMessages.length - 1; i++) {
    const msg = recentMessages[i];
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    });
  }

  const enrichedUserPrompt = `
[คำถามของผู้ใช้]:
${userQuery}

${ragContextText}

[คำสั่งการตอบ]:
ตอบคำถามข้างต้นอย่างละเอียด ถูกต้อง และเป็นประโยชน์สูงสุดตามข้อมูลสระแก้วที่ได้รับ พร้อมระบุข้อแนะนำที่เป็นประโยชน์
`;

  contents.push({
    role: 'user',
    parts: [{ text: enrichedUserPrompt }]
  });

  const ai = getGeminiClient();
  let streamSucceeded = false;
  let fullText = '';

  // Iterate through candidate models (primary -> backup lite -> backup latest)
  for (const modelName of CANDIDATE_MODELS) {
    if (streamSucceeded) break;

    for (let attempt = 0; attempt < MAX_RETRIES_PER_MODEL; attempt++) {
      try {
        console.log(`[Gemini Stream] Attempting model: ${modelName} (Attempt ${attempt + 1}/${MAX_RETRIES_PER_MODEL})`);
        
        let chunkCount = 0;
        let candidateText = '';

        const responseStream = await ai.models.generateContentStream({
          model: modelName,
          contents,
          config: {
            systemInstruction: SAKAEO_SYSTEM_INSTRUCTION,
            temperature: 0.7,
            topP: 0.95,
          }
        });

        for await (const chunk of responseStream) {
          const chunkText = chunk.text || '';
          if (chunkText) {
            candidateText += chunkText;
            chunkCount++;
            onChunk(chunkText);
          }
        }

        if (candidateText.trim().length > 0) {
          fullText = candidateText;
          streamSucceeded = true;
          console.log(`[Gemini Stream] Successfully completed stream with ${modelName} (${chunkCount} chunks, ${fullText.length} chars)`);
          break;
        }
      } catch (err: any) {
        const isTransient = isTransientError(err);
        console.error(`[Gemini Error] Model ${modelName} failed on attempt ${attempt + 1}:`, {
          message: err?.message || String(err),
          status: err?.status || err?.code,
          isTransient
        });

        if (isTransient && attempt < MAX_RETRIES_PER_MODEL - 1) {
          console.log(`[Gemini Backoff] Waiting before retry on ${modelName}...`);
          await sleepWithJitter(attempt);
        } else {
          // Break to next candidate model
          break;
        }
      }
    }
  }

  // If all Gemini remote models failed or returned 503 / 429, seamlessly activate the local Grounded Knowledge Engine
  if (!streamSucceeded || fullText.trim().length === 0) {
    console.warn('[Gemini Fallback] All remote Gemini model attempts exhausted or unavailable. Activating high-precision local Grounded Knowledge Base synthesis.');
    fullText = await generateLocalGroundedStream(userQuery, ragResult, onChunk);
  }

  onComplete(fullText, ragResult);
}

/**
 * Generate fallback trip plan if Gemini API is temporarily undergoing 503 high demand spikes
 */
function generateLocalFallbackTripPlan(days: number, style: string, startPoint: string, budgetTier: string): TripPlan {
  const isOneDay = days === 1;
  const isTwoDays = days === 2;

  if (isOneDay) {
    return {
      title: `ทริปสระแก้ว 1 วัน: ไฮไลต์ธรรมชาติ ประวัติศาสตร์ และตำนานของกิน`,
      summary: `ทริป 1 วันสุดคุ้ม เที่ยวชมความอุดมสมบูรณ์ของอุทยานแห่งชาติปางสีดา อิ่มอร่อยกับอาหารญวนอรัญประเทศ และปิดท้ายด้วยการชมค้างคาวนับล้านตัวที่เขาฉกรรจ์`,
      durationDays: 1,
      targetGroup: `นักท่องเที่ยวทั่วไป, ครอบครัว, เพื่อนฝูง`,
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
          dayTitle: 'วันที่ 1: สัมผัสมรดกโลก ชิมอาหารญวน และอัศจรรย์ฝูงค้างคาว',
          theme: 'ธรรมชาติ วัฒนธรรม และอาหารพื้นถิ่น',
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

  // 2 or 3 Days Plan
  return {
    title: `ทริปสระแก้ว ${days} วัน: มนต์เสน่ห์ชายแดนบูรพา ผืนป่ามรดกโลก & วิถีถิ่น 9 อำเภอ`,
    summary: `โปรแกรมท่องเที่ยว ${days} วัน ${days - 1} คืน รวบรวมแลนด์มาร์กสำคัญทั้งปราสาทขอมโบราณ ดินแดนเสาดินละลุ ช้อปปิ้งตลาดโรงเกลือ ลอยคอถ้ำมรกต และลิ้มลองรสชาติอาหารญวนต้นตำรับ`,
    durationDays: days,
    targetGroup: `สายท่องเที่ยวธรรมชาติ, ถ่ายรูป, สายชิม และวัฒนธรรม`,
    estimatedBudgetTHB: {
      transport: 1200,
      accommodation: days > 1 ? (days - 1) * 900 : 0,
      food: days * 600,
      entranceFee: 250,
      total: 1450 + (days * 750)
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
        dayTitle: 'วันที่ 2: มหัศจรรย์เสาดินละลุ - ถ้ำน้ำเขาศิวะ - เขาฉกรรจ์',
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

export async function generateStructuredTripPlan(
  days: number,
  style: string,
  startPoint: string = 'กรุงเทพฯ / ตัวเมืองสระแก้ว',
  budgetTier: string = 'ปานกลาง (Standard)'
): Promise<TripPlan> {
  const ragResult = searchKnowledgeBase(`ทริป ${days} วัน ${style}`, 'all', 12);
  const context = formatRAGContextForPrompt(ragResult);

  const prompt = `
ให้คุณทำหน้าที่เป็นผู้เชี่ยวชาญวางแผนการท่องเที่ยวจังหวัดสระแก้ว
สร้างแผนการเดินทาง (Trip Plan) จำนวน ${days} วัน สไตล์: "${style}" จุดเริ่มต้น: "${startPoint}" งบประมาณระดับ: "${budgetTier}"

ใช้ข้อมูลจริงจากบริบทต่อไปนี้:
${context}

ให้คำนวณระยะทางจริง เวลาเดินทางระหว่างจุดอย่างสมเหตุสมผล แนะนำร้านอาหารและที่พักที่สอดคล้องกับเส้นทาง
ตอบกลับมาเป็น JSON ตามรูปแบบที่กำหนดเท่านั้น:
{
  "title": "ชื่อทริปที่น่าสนใจและสื่อถึงสระแก้ว",
  "summary": "สรุปภาพรวมของทริป 2-3 ประโยค",
  "durationDays": ${days},
  "targetGroup": "กลุ่มเป้าหมาย (เช่น ครอบครัว, สายผจญภัย, คู่รัก, สายกิน)",
  "estimatedBudgetTHB": {
    "transport": 800,
    "accommodation": 1200,
    "food": 1500,
    "entranceFee": 200,
    "total": 3700
  },
  "itinerary": [
    {
      "day": 1,
      "dayTitle": "วันที่ 1: ชื่อธีมประจำวัน",
      "theme": "แนวคิดของวัน",
      "stops": [
        {
          "time": "08:00 - 09:30",
          "placeName": "ชื่อสถานที่",
          "district": "เมืองสระแก้ว",
          "activity": "สิ่งที่ทำ เช่น ไหว้พระ / ดูผีเสื้อ / ชิมอาหาร",
          "durationMin": 90,
          "travelFromPrevKm": 0,
          "travelFromPrevMin": 0,
          "estimatedCostTHB": 50,
          "tips": "คำแนะนำพิเศษ"
        }
      ]
    }
  ],
  "generalTips": [
    "คำแนะนำการเตรียมตัว 1",
    "คำแนะนำการเดินทาง 2"
  ]
}
`;

  const ai = getGeminiClient();

  // Try candidate models with retry
  for (const modelName of CANDIDATE_MODELS) {
    for (let attempt = 0; attempt < MAX_RETRIES_PER_MODEL; attempt++) {
      try {
        console.log(`[Gemini TripPlan] Requesting plan from model: ${modelName} (Attempt ${attempt + 1})`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            systemInstruction: SAKAEO_SYSTEM_INSTRUCTION,
            temperature: 0.4
          }
        });

        const responseText = response.text || '';
        if (responseText.trim()) {
          const parsed = JSON.parse(responseText) as TripPlan;
          if (parsed.title && parsed.itinerary && Array.isArray(parsed.itinerary)) {
            console.log(`[Gemini TripPlan] Successfully generated structured trip plan using ${modelName}`);
            return parsed;
          }
        }
      } catch (e: any) {
        const isTransient = isTransientError(e);
        console.error(`[Gemini TripPlan Error] Model ${modelName} attempt ${attempt + 1} failed:`, {
          message: e?.message || String(e),
          isTransient
        });
        if (isTransient && attempt < MAX_RETRIES_PER_MODEL - 1) {
          await sleepWithJitter(attempt);
        } else {
          break;
        }
      }
    }
  }

  // Fallback to grounded synthesized trip plan
  console.warn('[Gemini TripPlan Fallback] Remote models unavailable or rate-limited. Synthesizing high-quality trip plan from local Grounded Knowledge Base.');
  return generateLocalFallbackTripPlan(days, style, startPoint, budgetTier);
}

