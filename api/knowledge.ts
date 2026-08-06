import { SAKAEO_KNOWLEDGE_BASE } from '../src/data/sakaeoKnowledge.js';
import { searchKnowledgeBase } from '../server/ragService.js';
import { DistrictName, KnowledgeCategory } from '../src/types.js';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const q = (req.query.q as string) || '';
    const category = req.query.category as KnowledgeCategory | undefined;
    const district = req.query.district as DistrictName | 'all' | undefined;
    const limit = parseInt(req.query.limit as string) || 50;

    if (q.trim()) {
      const rag = searchKnowledgeBase(q, district, limit);
      let items = rag.items;
      if (category) {
        items = items.filter(i => i.category === category);
      }
      return res.json({
        items,
        total: items.length,
        topConfidence: rag.topConfidence,
        detectedDistricts: rag.detectedDistricts,
        detectedCategory: rag.detectedCategory
      });
    }

    let items = [...SAKAEO_KNOWLEDGE_BASE];
    if (district && district !== 'all') {
      items = items.filter(i => i.district === district);
    }
    if (category) {
      items = items.filter(i => i.category === category);
    }

    return res.json({
      items: items.slice(0, limit),
      total: items.length
    });
  } catch (err: any) {
    console.error('Error fetching knowledge:', err);
    return res.status(500).json({ error: 'Failed to retrieve knowledge base items' });
  }
}
