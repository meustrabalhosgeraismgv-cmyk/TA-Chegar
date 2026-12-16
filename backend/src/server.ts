import path from 'path';
import { existsSync } from 'fs';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { seedInitialData } from './seed';
import { closeStore, initStore } from './store';
import authRoutes from './routes/authRoutes';
import publicRoutes from './routes/publicRoutes';
import clientRoutes from './routes/clientRoutes';
import opsRoutes from './routes/opsRoutes';
import courierRoutes from './routes/courierRoutes';
import { errorHandler, notFound } from './middleware/errorHandler';

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    const selfOrigin = `${req.protocol}://${req.get('host')}`;
    const allowed = !origin || origin === selfOrigin || env.clientOrigins.includes(origin);
    callback(null, {
      origin: allowed ? origin || true : false,
      credentials: true,
    });
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'tachegar-express-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/client', clientRoutes);
app.use('/api/ops', opsRoutes);
app.use('/api/courier', courierRoutes);
app.use('/api', publicRoutes);

const clientDist = path.resolve(__dirname, '../../frontend/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  await initStore();
  await seedInitialData();

  const server = app.listen(env.port, () => {
    console.log(`[api] Tá Chegar Express API em http://localhost:${env.port}`);
    console.log(
      `[api] Base de dados: ${
        env.mongoUri ? `MongoDB (${env.mongoDbName})` : path.resolve(__dirname, '../data/db.json')
      }`
    );
    console.log('[api] Contas de demonstração:');
    console.log(`      admin    -> ${env.adminEmail} / ${env.adminPassword}`);
    console.log(`      cliente  -> ${env.demoClientEmail} / ${env.demoClientPassword}`);
    console.log(`      estafeta -> ${env.courierEmail} / ${env.courierPassword}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[api] ${signal} recebido. A encerrar...`);
    server.close();
    try {
      await closeStore();
    } catch (error) {
      console.error('[api] Falha ao gravar estado antes de encerrar.', error);
    }
    process.exit(0);
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));
};

start().catch((error) => {
  console.error('[api] Falha ao iniciar o servidor.', error);
  process.exit(1);
});

export default app;
