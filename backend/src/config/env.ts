import dotenv from 'dotenv';

dotenv.config();

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET tem de estar definido em produção.');
  }
  console.warn('[env] JWT_SECRET não definido. A usar valor de desenvolvimento.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4100),
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  mongoDbName: process.env.MONGODB_DB?.trim() || 'tachegar_express',
  jwtSecret: process.env.JWT_SECRET || 'tachegar-express-development-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminName: process.env.ADMIN_NAME || 'Gestor de Operações',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@tachegarexpress.ao',
  adminPassword: process.env.ADMIN_PASSWORD || 'tce-admin-2026',
  demoClientEmail: process.env.DEMO_CLIENT_EMAIL || 'cliente@demo.ao',
  demoClientPassword: process.env.DEMO_CLIENT_PASSWORD || 'cliente123',
  courierEmail: process.env.COURIER_EMAIL || 'estafeta@tachegarexpress.ao',
  courierPassword: process.env.COURIER_PASSWORD || 'estafeta123',
  brevoApiKey: process.env.BREVO_API_KEY?.trim() || '',
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL?.trim() || 'meustrabalhosgeraismgv@gmail.com',
  brevoSenderName: process.env.BREVO_SENDER_NAME?.trim() || 'Tá Chegar',
  brevoListId: Number(process.env.BREVO_LIST_ID || 0) || 0,
  appUrl: process.env.APP_URL?.trim() || 'https://ta-chegar-express.netlify.app',
  clientOrigins: (
    process.env.CLIENT_ORIGIN ||
    'http://localhost:5173,http://localhost:4173,http://localhost:5174,http://localhost:4174'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
