import { generateStructuredTripPlan } from '../server/gemini.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { days = 1, style = 'ธรรมชาติและวัฒนธรรม', startPoint, budgetTier } = req.body || {};
    const parsedDays = Math.min(Math.max(parseInt(days) || 1, 1), 5);

    const tripPlan = await generateStructuredTripPlan(
      parsedDays,
      style,
      startPoint,
      budgetTier
    );

    return res.status(200).json({
      success: true,
      tripPlan
    });
  } catch (err: any) {
    console.error('Vercel Trip Plan Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'ไม่สามารถสร้างแผนการเดินทางได้ในขณะนี้'
    });
  }
}
