const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const requireEnv = (name) => {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 3000),
  serviceName: process.env.SERVICE_NAME || 'ai-knowledge-api',
  databaseUrl: requireEnv('DATABASE_URL'),
  cerebrasApiKey: process.env.CEREBRAS_API_KEY || '',
  cerebrasBaseUrl: process.env.CEREBRAS_BASE_URL || 'https://api.cerebras.ai/v1',
  cerebrasModel: process.env.CEREBRAS_MODEL || 'llama3.1-8b',
  cerebrasTimeoutMs: toInt(process.env.CEREBRAS_TIMEOUT_MS, 20000)
};

module.exports = { env };
