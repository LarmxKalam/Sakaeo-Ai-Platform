export type DistrictName =
  | 'เมืองสระแก้ว'
  | 'เขาฉกรรจ์'
  | 'อรัญประเทศ'
  | 'วัฒนานคร'
  | 'วังน้ำเย็น'
  | 'คลองหาด'
  | 'ตาพระยา'
  | 'โคกสูง'
  | 'วังสมบูรณ์';

export type KnowledgeCategory =
  | 'attraction'
  | 'food'
  | 'cafe'
  | 'hotel'
  | 'history_temple'
  | 'otop_market'
  | 'event_festival'
  | 'travel_transport'
  | 'emergency';

export interface KnowledgeItem {
  id: string;
  name: string;
  nameEn: string;
  district: DistrictName;
  category: KnowledgeCategory;
  summary: string;
  fullDescription: string;
  highlights: string[];
  bestTime?: string;
  openingHours?: string;
  fee?: string;
  priceRange?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  address: string;
  contact?: string;
  tags: string[];
  verifiedSource: string;
  lastUpdated: string;
  confidenceScore: number;
  tips?: string[];
}

export interface TripStop {
  time: string;
  placeName: string;
  district: DistrictName;
  activity: string;
  durationMin: number;
  travelFromPrevKm?: number;
  travelFromPrevMin?: number;
  estimatedCostTHB?: number;
  tips?: string;
  coordinates?: { lat: number; lng: number };
}

export interface TripDay {
  day: number;
  dayTitle: string;
  theme: string;
  stops: TripStop[];
}

export interface TripPlan {
  title: string;
  summary: string;
  durationDays: number;
  targetGroup: string;
  estimatedBudgetTHB: {
    transport: number;
    accommodation: number;
    food: number;
    entranceFee: number;
    total: number;
  };
  itinerary: TripDay[];
  generalTips: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  sources?: KnowledgeItem[];
  confidenceScore?: number;
  category?: string;
  lastUpdated?: string;
  isStreaming?: boolean;
  error?: boolean;
  tripPlan?: TripPlan;
  suggestedFollowUps?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  districtFilter?: DistrictName | 'all';
}

export interface RAGSearchResult {
  items: KnowledgeItem[];
  query: string;
  matchType: 'exact' | 'semantic' | 'district' | 'category' | 'hybrid';
  topConfidence: number;
  detectedDistricts: DistrictName[];
  detectedCategory?: KnowledgeCategory;
}
