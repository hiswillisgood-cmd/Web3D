import express from 'express';
import cors from 'cors';
import { initDB } from './db.js';
import productsRouter from './routes/products.js';

const app = express();
const PORT = parseInt(process.env.API_PORT || '3005');

app.use(cors());
app.use(express.json());

// API 라우트
app.use('/api/products', productsRouter);

// 헬스체크
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`[API] http://localhost:${PORT} 에서 실행 중`);
    });
  } catch (err) {
    console.error('[API] 시작 실패:', err);
    process.exit(1);
  }
}

start();
