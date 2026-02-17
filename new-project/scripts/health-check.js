const axios = require('axios');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';
const RENDERER_URL = process.env.RENDERER_URL || 'http://localhost:8000';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

async function checkService(name, url, path = '/') {
  try {
    const response = await axios.get(`${url}${path}`, { timeout: 5000 });
    console.log(`${colors.green}✓${colors.reset} ${name}: ${colors.green}OK${colors.reset} (${response.status})`);
    return true;
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} ${name}: ${colors.red}FAIL${colors.reset} (${error.message})`);
    return false;
  }
}

async function checkDatabase() {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();

  try {
    await prisma.$connect();
    await prisma.admin.findFirst();
    console.log(`${colors.green}✓${colors.reset} Database: ${colors.green}OK${colors.reset}`);
    await prisma.$disconnect();
    return true;
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} Database: ${colors.red}FAIL${colors.reset} (${error.message})`);
    return false;
  }
}

async function checkRedis() {
  const Redis = require('ioredis');
  const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  try {
    await redis.ping();
    console.log(`${colors.green}✓${colors.reset} Redis: ${colors.green}OK${colors.reset}`);
    redis.disconnect();
    return true;
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} Redis: ${colors.red}FAIL${colors.reset} (${error.message})`);
    return false;
  }
}

async function checkEnvVars() {
  const required = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'S3_BUCKET',
  ];

  const optional = [
    'GOOGLE_AD_MANAGER_NETWORK_ID',
    'META_AUDIENCE_NETWORK_APP_ID',
    'TIKTOK_CLIENT_KEY',
    'KWAI_CLIENT_ID',
    'PAGARME_API_KEY',
  ];

  console.log(`\n${colors.blue}=== Environment Variables ===${colors.reset}`);

  let allPresent = true;

  required.forEach((key) => {
    if (process.env[key]) {
      console.log(`${colors.green}✓${colors.reset} ${key}: Configurado`);
    } else {
      console.log(`${colors.red}✗${colors.reset} ${key}: ${colors.red}AUSENTE (obrigatório)${colors.reset}`);
      allPresent = false;
    }
  });

  console.log(`\n${colors.yellow}Opcionais (para produção):${colors.reset}`);

  optional.forEach((key) => {
    if (process.env[key]) {
      console.log(`${colors.green}✓${colors.reset} ${key}: Configurado`);
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} ${key}: Não configurado`);
    }
  });

  return allPresent;
}

async function main() {
  console.log(`${colors.blue}==================================${colors.reset}`);
  console.log(`${colors.blue}  Video SaaS - Health Check${colors.reset}`);
  console.log(`${colors.blue}==================================${colors.reset}\n`);

  console.log(`${colors.blue}=== Services ===${colors.reset}`);

  const results = await Promise.all([
    checkService('Backend', BACKEND_URL),
    checkService('Frontend', FRONTEND_URL),
    checkService('Renderer', RENDERER_URL, '/health'),
  ]);

  console.log(`\n${colors.blue}=== Infrastructure ===${colors.reset}`);

  const infraResults = await Promise.all([
    checkDatabase(),
    checkRedis(),
  ]);

  const envCheck = await checkEnvVars();

  console.log(`\n${colors.blue}==================================${colors.reset}`);

  const allOk = [...results, ...infraResults, envCheck].every((r) => r === true);

  if (allOk) {
    console.log(`${colors.green}✓ Sistema pronto para uso!${colors.reset}`);
    process.exit(0);
  } else {
    console.log(`${colors.red}✗ Alguns componentes precisam de atenção${colors.reset}`);
    process.exit(1);
  }
}

require('dotenv').config();
main();
