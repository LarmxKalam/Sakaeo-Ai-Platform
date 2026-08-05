import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { SAKAEO_KNOWLEDGE_BASE, SAKAEO_DISTRICTS } from './src/data/sakaeoKnowledge.js';
import { searchKnowledgeBase } from './server/ragService.js';
import { handleStreamChat, generateStructuredTripPlan } from './server/gemini.js';
import { DistrictName, KnowledgeCategory } from './src/types.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ----------------------------------------------------
  // API Routes
  // ----------------------------------------------------

  // Healthcheck
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Sakaeo AI Local Guide Backend',
      version: '2.5.0',
      knowledgeItemsCount: SAKAEO_KNOWLEDGE_BASE.length,
      districtsCount: SAKAEO_DISTRICTS.length,
      timestamp: new Date().toISOString()
    });
  });

  // Get list of all districts
  app.get('/api/districts', (req, res) => {
    res.json({
      districts: SAKAEO_DISTRICTS
    });
  });

  // Knowledge Base Query & Filtering
  app.get('/api/knowledge', (req, res) => {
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

      // Default filtering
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
      res.status(500).json({ error: 'Failed to retrieve knowledge base items' });
    }
  });

  // Streaming AI Chat via Server-Sent Events (SSE)
  app.post('/api/chat', async (req, res) => {
    const { messages, districtFilter } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    // Set headers for Server-Sent Events (SSE)
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
    });

    await handleStreamChat({
      messages,
      districtFilter,
      onChunk: (chunk: string) => {
        if (!clientDisconnected) {
          res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`);
        }
      },
      onComplete: (fullText: string, ragResult) => {
        if (!clientDisconnected) {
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
        console.error('Chat Stream Error:', error);
        if (!clientDisconnected) {
          res.write(`data: ${JSON.stringify({
            type: 'error',
            error: error.message || 'เกิดข้อผิดพลาดในการประมวลผลคำตอบ'
          })}\n\n`);
          res.end();
        }
      }
    });
  });

  // AI Structured Trip Planner endpoint
  app.post('/api/plan-trip', async (req, res) => {
    try {
      const { days = 1, style = 'ธรรมชาติและวัฒนธรรม', startPoint, budgetTier } = req.body;
      const parsedDays = Math.min(Math.max(parseInt(days) || 1, 1), 5);

      const tripPlan = await generateStructuredTripPlan(
        parsedDays,
        style,
        startPoint,
        budgetTier
      );

      res.json({
        success: true,
        tripPlan
      });
    } catch (err: any) {
      console.error('Trip plan generation error:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'ไม่สามารถสร้างแผนการเดินทางได้ในขณะนี้'
      });
    }
  });

  // ----------------------------------------------------
  // Vite Integration (SPA Serving)
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Sakaeo AI Local Guide Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
