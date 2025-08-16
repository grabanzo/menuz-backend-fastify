import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

interface Config {
  // Servidor
  PORT: number;
  HOST: string;
  NODE_ENV: string;

  // Base de datos
  DATABASE_URL: string;

  // JWT
  JWT_SECRET: string;

  // CORS
  CORS_ORIGIN: string;

  // Rate limiting
  RATE_LIMIT_MAX: number;
  RATE_LIMIT_TIMEWINDOW: number;
}

const requiredEnvVars = [
  'DATABASE_URL',
] as const;

// Validar variables de entorno requeridas
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Variable de entorno requerida no encontrada: ${envVar}`);
  }
}

export const config: Config = {
  // Servidor
  PORT: parseInt(process.env.PORT || '3000', 10),
  HOST: process.env.HOST || 'localhost',
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Base de datos
  DATABASE_URL: process.env.DATABASE_URL!,

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'default_secret_change_in_production',

  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',

  // Rate limiting
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  RATE_LIMIT_TIMEWINDOW: parseInt(process.env.RATE_LIMIT_TIMEWINDOW || '60000', 10),
};
