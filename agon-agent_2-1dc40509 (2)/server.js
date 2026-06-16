// ============================================================================
// NeonSerpent — Birleşik Üretim Sunucusu (Hostinger Node.js Hosting için)
//
// Bu sunucu:
//   1) Vite ile derlenmiş statik dosyaları (dist/) sunar
//   2) api/ klasöründeki tüm Vercel-tarzı serverless fonksiyonları otomatik
//      yükler ve /api/* altında Express rotaları olarak çalıştırır
//
// Hostinger'da çalıştırma:  node server.js   (veya npm start)
// Port, Hostinger panelinin verdiği PORT ortam değişkeninden alınır.
// ============================================================================
import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { readdirSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.use(compression());

// CoinPayments IPN webhook ham gövde (raw body) gerektirir; onu JSON parse
// ETMEDEN önce yakalıyoruz. Diğer tüm rotalar normal JSON kullanır.
app.use('/api/coinpayments-ipn', express.raw({ type: '*/*', limit: '1mb' }));
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));

// ---- Vercel handler -> Express adaptörü --------------------------------------
function adapt(handler) {
  return async (req, res) => {
    // Vercel handler'ları res.status().json() ve req.query/req.body bekler.
    // Express bunların hepsini zaten sağlıyor. IPN için raw gövdeyi tekrar
    // okunabilir hale getiriyoruz.
    if (req.originalUrl.startsWith('/api/coinpayments-ipn') && Buffer.isBuffer(req.body)) {
      const raw = req.body.toString('utf8');
      req.rawBody = raw;
      // handler ham gövdeyi kendi req.on('data') akışından okuyabilsin diye
      // basit bir yeniden-yayma sağlıyoruz.
      req.on = (event, cb) => {
        if (event === 'data') cb(raw);
        if (event === 'end') cb();
        return req;
      };
    }
    try {
      await handler(req, res);
    } catch (err) {
      console.error('API hata:', req.originalUrl, err);
      if (!res.headersSent) res.status(500).json({ error: err.message || 'Sunucu hatası' });
    }
  };
}

// ---- api/ klasöründeki tüm rotaları otomatik yükle --------------------------
async function mountApiRoutes() {
  const apiDir = path.join(__dirname, 'api');
  if (!existsSync(apiDir)) { console.warn('api/ klasörü bulunamadı'); return; }

  const files = readdirSync(apiDir).filter(
    (f) => f.endsWith('.js') && !f.startsWith('_') && f !== 'db-client.js' && f !== 'db-wake.js'
  );

  for (const file of files) {
    const routeName = file.replace(/\.js$/, '');
    try {
      const mod = await import(pathToFileURL(path.join(apiDir, file)).href);
      const handler = mod.default;
      if (typeof handler !== 'function') continue;
      const route = `/api/${routeName}`;
      app.all(route, adapt(handler));
      console.log(`  ✓ ${route}`);
    } catch (err) {
      console.error(`  ✗ ${routeName} yüklenirken hata oluştu:`, err.message);
    }
  }
}

// ---- Statik dosyalar + SPA fallback -----------------------------------------
function serveStatic() {
  const distDir = path.join(__dirname, 'dist');
  if (!existsSync(distDir)) {
    console.error('HATA: dist/ klasörü yok. Önce "npm run build" çalıştırın.');
    return;
  }
  app.use(express.static(distDir, { maxAge: '1h', index: false }));

  // API dışındaki tüm yolları index.html'e yönlendir (React Router için)
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function start() {
  console.log('NeonSerpent sunucusu başlatılıyor...');
  console.log('API rotaları yükleniyor:');
  await mountApiRoutes();
  serveStatic();
  app.listen(PORT, () => {
    console.log(`\n✅ NeonSerpent http://localhost:${PORT} adresinde çalışıyor`);
  });
}

start();
