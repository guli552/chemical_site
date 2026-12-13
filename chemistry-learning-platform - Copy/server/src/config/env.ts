import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  sessionDays: Number(process.env.SESSION_DAYS || 7),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX || 50),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'chemistry_learning',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin_him',
    password: process.env.ADMIN_PASSWORD || '123123123',
    fullName: process.env.ADMIN_FULL_NAME || 'Administrator',
  },
};
