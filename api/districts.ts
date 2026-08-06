import { SAKAEO_DISTRICTS } from '../src/data/sakaeoKnowledge.js';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    districts: SAKAEO_DISTRICTS
  });
}
