import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from '../src/data/sakaeoKnowledge.js';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    status: 'ok',
    service: 'Sakaeo AI Local Guide Vercel Serverless',
    knowledgeItemsCount: SAKAEO_KNOWLEDGE_BASE.length,
    districtsCount: SAKAEO_DISTRICTS.length,
    timestamp: new Date().toISOString()
  });
}
