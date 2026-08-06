import { handleStreamChat } from '../server/gemini.js';

export default async function handler(req: any, res: any) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, districtFilter } = req.body || {};

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  let isClosed = false;
  req.on?.('close', () => {
    isClosed = true;
  });

  try {
    await handleStreamChat({
      messages,
      districtFilter,
      onChunk: (chunk: string) => {
        if (!isClosed) {
          res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`);
        }
      },
      onComplete: (fullText: string, ragResult) => {
        if (!isClosed) {
          res.write(`data: ${JSON.stringify({
            type: 'done',
            fullText,
            sources: ragResult.items.slice(0, 4),
            confidenceScore: ragResult.topConfidence,
            category: ragResult.detectedCategory || (ragResult.items[0]?.category || 'attraction'),
            lastUpdated: new Date().toISOString().split('T')[0],
            detectedDistricts: ragResult.detectedDistricts
          })}\n\n`);
          res.end();
        }
      },
      onError: (error: Error) => {
        console.error('Vercel Chat Stream Error:', error);
        if (!isClosed) {
          res.write(`data: ${JSON.stringify({
            type: 'error',
            error: error.message || 'เกิดข้อผิดพลาดในการประมวลผลคำตอบ'
          })}\n\n`);
          res.end();
        }
      }
    });
  } catch (err: any) {
    console.error('Vercel Handler Error:', err);
    if (!isClosed) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: err.message || 'เกิดข้อผิดพลาดในการประมวลผลคำตอบ'
      })}\n\n`);
      res.end();
    }
  }
}
