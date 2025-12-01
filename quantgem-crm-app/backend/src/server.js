import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crmRoutes from './routes/crm.js';

const app = express();

const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'quantgem-crm', port: PORT });
});

app.use('/api/crm', crmRoutes);

app.use((err, _req, res, _next) => {
  console.error('[CRM] Unhandled error:', err);
  res.status(500).json({ success: false, message: '伺服器錯誤' });
});

app.listen(PORT, () => {
  console.log(`[CRM] Server listening on http://localhost:${PORT}`);
});
