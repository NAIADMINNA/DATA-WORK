import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GAS_URL_REGEX =
  /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;

function isValidGasUrl(url: string): boolean {
  return GAS_URL_REGEX.test(url.trim());
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '2mb' }));

  // Check if a shared server-level Google Apps Script URL is configured
  app.get('/api/config', (_req, res) => {
    const envUrl = (process.env.GAS_WEB_APP_URL || '').trim();
    res.json({
      serverGasConfigured: isValidGasUrl(envUrl),
    });
  });

  // Proxy requests to Google Apps Script Web App (avoids browser CORS & supports server-wide secret URL)
  app.post('/api/gas', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const clientUrl =
        typeof body.gasUrl === 'string' ? body.gasUrl.trim() : '';
      const envUrl = (process.env.GAS_WEB_APP_URL || '').trim();

      const targetUrl = clientUrl || envUrl;

      if (!targetUrl) {
        res.status(400).json({
          success: false,
          message: 'ยังไม่ได้ตั้งค่า URL Google Apps Script',
        });
        return;
      }

      if (!isValidGasUrl(targetUrl)) {
        res.status(400).json({
          success: false,
          message:
            'รูปแบบ URL ไม่ถูกต้อง ต้องเป็นลิงก์ Google Apps Script Web App ที่ลงท้ายด้วย /exec',
        });
        return;
      }

      const forwardPayload: Record<string, unknown> = { ...body };
      delete forwardPayload.gasUrl;

      const gasRes = await fetch(targetUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(forwardPayload),
      });

      const rawText = await gasRes.text();

      // Detect Google login redirect HTML (happens when "Who has access" is not set to "Anyone")
      if (
        rawText.trim().startsWith('<!DOCTYPE') ||
        rawText.trim().startsWith('<html') ||
        rawText.includes('ServiceLogin') ||
        rawText.includes('accounts.google.com')
      ) {
        res.status(502).json({
          success: false,
          message:
            'Google Apps Script ตอบกลับเป็นหน้า Login กรุณาตรวจสอบการ Deploy ว่าตั้งค่า "Who has access" เป็น "Anyone (ทุกคน)" และ "Execute as" เป็น "Me (ฉัน)" แล้ว',
        });
        return;
      }

      try {
        const parsed = JSON.parse(rawText);
        res.json(parsed);
      } catch {
        res.status(502).json({
          success: false,
          message:
            'ไม่สามารถอ่านข้อมูล JSON จาก Google Apps Script ได้ กรุณาตรวจสอบโค้ด Code.gs และ Deploy เวอร์ชันล่าสุดใหม่',
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Google Sheets ได้';
      res.status(500).json({
        success: false,
        message: `เชื่อมต่อ Google Apps Script ล้มเหลว: ${msg}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`e-Saraban ERP server running on http://localhost:${PORT}`);
  });
}

startServer();
