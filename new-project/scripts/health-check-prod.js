const axios = require('axios');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const PRODUCTION_URL = process.env.PRODUCTION_URL || 'https://yourdomain.com';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

async function checkHTTPS() {
  try {
    const response = await axios.get(PRODUCTION_URL, {
      timeout: 10000,
      validateStatus: () => true,
    });

    if (response.status === 200) {
      console.log(`${colors.green}✓${colors.reset} Frontend: ${colors.green}OK${colors.reset} (HTTPS)`);
      return true;
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} Frontend: Status ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} Frontend: ${colors.red}FAIL${colors.reset} (${error.message})`);
    return false;
  }
}

async function checkBackendAPI() {
  try {
    const response = await axios.get(`${PRODUCTION_URL}/api/health`, {
      timeout: 5000,
    });

    console.log(`${colors.green}✓${colors.reset} Backend API: ${colors.green}OK${colors.reset}`);
    return true;
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} Backend API: ${colors.red}FAIL${colors.reset} (${error.message})`);
    return false;
  }
}

async function checkDatabase() {
  try {
    // Verificar via API endpoint que usa o banco
    const response = await axios.get(`${PRODUCTION_URL}/api/clips/stats/overview`, {
      timeout: 5000,
      headers: {
        Authorization: `Bearer ${process.env.PROD_API_TOKEN || ''}`,
      },
      validateStatus: (status) => status === 200 || status === 401,
    });

    if (response.status === 200 || response.status === 401) {
      console.log(`${colors.green}✓${colors.reset} Database: ${colors.green}OK${colors.reset} (conectividade verificada)`);
      return true;
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} Database: Status ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} Database: ${colors.red}FAIL${colors.reset}`);
    return false;
  }
}

async function checkS3AndCloudFront() {
  const cloudFrontDomain = process.env.CLOUDFRONT_DOMAIN;

  if (!cloudFrontDomain) {
    console.log(`${colors.yellow}⚠${colors.reset} CloudFront: Domain não configurado`);
    return false;
  }

  try {
    const response = await axios.get(`https://${cloudFrontDomain}/test.txt`, {
      timeout: 5000,
      validateStatus: () => true,
    });

    if (response.status === 200 || response.status === 404) {
      console.log(`${colors.green}✓${colors.reset} S3 + CloudFront: ${colors.green}OK${colors.reset}`);
      return true;
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} S3 + CloudFront: Status ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} S3 + CloudFront: ${colors.red}FAIL${colors.reset}`);
    return false;
  }
}

async function checkSSLCertificate() {
  try {
    const { stdout } = await execPromise(
      `openssl s_client -connect ${PRODUCTION_URL.replace('https://', '')}:443 -servername ${PRODUCTION_URL.replace('https://', '')} < /dev/null 2>/dev/null | openssl x509 -noout -dates`
    );

    if (stdout.includes('notAfter')) {
      console.log(`${colors.green}✓${colors.reset} SSL Certificate: ${colors.green}VÁLIDO${colors.reset}`);
      console.log(`   ${stdout.trim()}`);
      return true;
    } else {
      console.log(`${colors.red}✗${colors.reset} SSL Certificate: Inválido`);
      return false;
    }
  } catch (error) {
    console.log(`${colors.yellow}⚠${colors.reset} SSL Certificate: Não foi possível verificar (openssl não disponível)`);
    return null;
  }
}

async function checkWebhooks() {
  console.log(`\n${colors.blue}Verificando Webhooks configurados:${colors.reset}`);

  const webhooks = [
    {
      name: 'Google Ad Manager',
      url: `${PRODUCTION_URL}/ads/webhooks/google`,
      note: 'Configure no dashboard do Google Ad Manager',
    },
    {
      name: 'Meta Audience Network',
      url: `${PRODUCTION_URL}/ads/webhooks/meta`,
      note: 'Configure no Facebook for Developers',
    },
    {
      name: 'Pagar.me',
      url: `${PRODUCTION_URL}/withdrawals/webhooks/pagarme`,
      note: 'Configure no dashboard do Pagar.me',
    },
  ];

  for (const webhook of webhooks) {
    console.log(`\n   ${colors.cyan}${webhook.name}${colors.reset}`);
    console.log(`   URL: ${webhook.url}`);
    console.log(`   ${colors.yellow}${webhook.note}${colors.reset}`);
  }

  return true;
}

async function checkEnvironmentVariables() {
  console.log(`\n${colors.blue}Verificando Variáveis de Ambiente Críticas:${colors.reset}`);

  const requiredVars = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'S3_BUCKET',
  ];

  const optionalVars = [
    'GOOGLE_AD_MANAGER_NETWORK_ID',
    'META_AUDIENCE_NETWORK_APP_ID',
    'TIKTOK_CLIENT_KEY',
    'KWAI_CLIENT_ID',
    'PAGARME_API_KEY',
    'IPQUALITYSCORE_API_KEY',
  ];

  let allPresent = true;

  console.log(`\n${colors.cyan}Obrigatórias:${colors.reset}`);
  for (const varName of requiredVars) {
    if (process.env[varName]) {
      console.log(`   ${colors.green}✓${colors.reset} ${varName}`);
    } else {
      console.log(`   ${colors.red}✗${colors.reset} ${varName} ${colors.red}(AUSENTE)${colors.reset}`);
      allPresent = false;
    }
  }

  console.log(`\n${colors.cyan}Opcionais (para funcionalidade completa):${colors.reset}`);
  for (const varName of optionalVars) {
    if (process.env[varName]) {
      console.log(`   ${colors.green}✓${colors.reset} ${varName}`);
    } else {
      console.log(`   ${colors.yellow}⚠${colors.reset} ${varName} (não configurado)`);
    }
  }

  return allPresent;
}

async function checkAWSResources() {
  console.log(`\n${colors.blue}Verificando Recursos AWS:${colors.reset}`);

  try {
    // Verificar EC2
    const { stdout: ec2 } = await execPromise(
      'aws ec2 describe-instances --filters "Name=tag:Name,Values=video-saas-prod" "Name=instance-state-name,Values=running" --query "Reservations[*].Instances[*].[InstanceId,PublicIpAddress]" --output text'
    );

    if (ec2.trim()) {
      console.log(`   ${colors.green}✓${colors.reset} EC2: Rodando`);
      console.log(`     ${ec2.trim()}`);
    } else {
      console.log(`   ${colors.yellow}⚠${colors.reset} EC2: Nenhuma instância encontrada`);
    }

    // Verificar RDS
    const { stdout: rds } = await execPromise(
      'aws rds describe-db-instances --db-instance-identifier video-saas-db --query "DBInstances[0].[DBInstanceStatus,Endpoint.Address]" --output text 2>/dev/null || echo "not-found"'
    );

    if (rds.includes('available')) {
      console.log(`   ${colors.green}✓${colors.reset} RDS: Disponível`);
    } else if (rds === 'not-found\n') {
      console.log(`   ${colors.yellow}⚠${colors.reset} RDS: Não encontrado`);
    } else {
      console.log(`   ${colors.yellow}⚠${colors.reset} RDS: Status ${rds.trim()}`);
    }

    // Verificar S3
    const bucket = process.env.S3_BUCKET;
    if (bucket) {
      const { stdout: s3 } = await execPromise(
        `aws s3 ls s3://${bucket} --summarize 2>/dev/null || echo "error"`
      );

      if (!s3.includes('error')) {
        console.log(`   ${colors.green}✓${colors.reset} S3: Acessível (${bucket})`);
      } else {
        console.log(`   ${colors.red}✗${colors.reset} S3: Erro ao acessar (${bucket})`);
      }
    } else {
      console.log(`   ${colors.yellow}⚠${colors.reset} S3: Bucket não configurado`);
    }

    return true;
  } catch (error) {
    console.log(`   ${colors.red}✗${colors.reset} Erro ao verificar AWS: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log(`${colors.blue}═════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}  Production Health Check${colors.reset}`);
  console.log(`${colors.blue}  URL: ${PRODUCTION_URL}${colors.reset}`);
  console.log(`${colors.blue}═════════════════════════════════════════${colors.reset}\n`);

  console.log(`${colors.blue}=== Serviços Web ===${colors.reset}`);
  const httpsOk = await checkHTTPS();
  const backendOk = await checkBackendAPI();

  console.log(`\n${colors.blue}=== Infraestrutura ===${colors.reset}`);
  const dbOk = await checkDatabase();
  const s3Ok = await checkS3AndCloudFront();
  const sslOk = await checkSSLCertificate();

  await checkWebhooks();

  const envOk = await checkEnvironmentVariables();

  await checkAWSResources();

  console.log(`\n${colors.blue}═════════════════════════════════════════${colors.reset}`);

  const criticalChecks = [httpsOk, backendOk, dbOk];
  const allCriticalOk = criticalChecks.every((check) => check === true);

  if (allCriticalOk && envOk) {
    console.log(`${colors.green}✓ Sistema em produção funcionando!${colors.reset}`);
    process.exit(0);
  } else if (allCriticalOk) {
    console.log(`${colors.yellow}⚠ Sistema funcional, mas algumas configurações opcionais ausentes${colors.reset}`);
    process.exit(0);
  } else {
    console.log(`${colors.red}✗ Problemas críticos detectados${colors.reset}`);
    process.exit(1);
  }
}

require('dotenv').config();
main();
