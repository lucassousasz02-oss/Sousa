const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
};

console.log('🔍 Verificando configuração do projeto...\n');

let hasErrors = false;

// Verificar backend/package.json
console.log('📦 Verificando backend/package.json...');
const backendPkgPath = path.join(__dirname, '..', 'backend', 'package.json');
if (fs.existsSync(backendPkgPath)) {
  const backendPkg = JSON.parse(fs.readFileSync(backendPkgPath, 'utf8'));
  if (backendPkg.dependencies && backendPkg.dependencies['@nestjs/core']) {
    console.log(`${colors.green}✓ Backend package.json correto${colors.reset}`);
  } else {
    console.log(`${colors.red}✗ Backend package.json incorreto ou faltando dependências${colors.reset}`);
    hasErrors = true;
  }
} else {
  console.log(`${colors.red}✗ backend/package.json não encontrado${colors.reset}`);
  hasErrors = true;
}

// Verificar frontend/package.json
console.log('📦 Verificando frontend/package.json...');
const frontendPkgPath = path.join(__dirname, '..', 'frontend', 'package.json');
if (fs.existsSync(frontendPkgPath)) {
  const frontendPkg = JSON.parse(fs.readFileSync(frontendPkgPath, 'utf8'));
  if (frontendPkg.dependencies && frontendPkg.dependencies['next']) {
    console.log(`${colors.green}✓ Frontend package.json correto${colors.reset}`);
  } else {
    console.log(`${colors.red}✗ Frontend package.json incorreto${colors.reset}`);
    hasErrors = true;
  }
} else {
  console.log(`${colors.red}✗ frontend/package.json não encontrado${colors.reset}`);
  hasErrors = true;
}

// Verificar Python requirements
console.log('🐍 Verificando python-renderer/requirements.txt...');
const requirementsPath = path.join(__dirname, '..', 'python-renderer', 'requirements.txt');
if (fs.existsSync(requirementsPath)) {
  console.log(`${colors.green}✓ requirements.txt encontrado${colors.reset}`);
} else {
  console.log(`${colors.red}✗ requirements.txt não encontrado${colors.reset}`);
  hasErrors = true;
}

// Verificar .env
console.log('🔧 Verificando .env...');
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  console.log(`${colors.green}✓ .env encontrado${colors.reset}`);
} else {
  console.log(`${colors.yellow}⚠ .env não encontrado - crie a partir de env-template.txt${colors.reset}`);
}

// Verificar estrutura de diretórios
console.log('\n📁 Verificando estrutura...');
const requiredDirs = ['backend', 'frontend', 'python-renderer', 'infrastructure', 'scripts'];
requiredDirs.forEach((dir) => {
  const dirPath = path.join(__dirname, '..', dir);
  if (fs.existsSync(dirPath)) {
    console.log(`${colors.green}✓ ${dir}/${colors.reset}`);
  } else {
    console.log(`${colors.red}✗ ${dir}/ não encontrado${colors.reset}`);
    hasErrors = true;
  }
});

// Verificar arquivos de deploy
console.log('\n🚀 Verificando arquivos de deploy...');
const deployFiles = [
  'backend/railway.toml',
  'frontend/railway.toml',
  'python-renderer/railway.toml',
  'render.yaml',
  'app.json',
];
deployFiles.forEach((file) => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    console.log(`${colors.green}✓ ${file}${colors.reset}`);
  } else {
    console.log(`${colors.yellow}⚠ ${file} não encontrado${colors.reset}`);
  }
});

console.log('\n' + '='.repeat(50));
if (hasErrors) {
  console.log(`${colors.red}❌ Problemas encontrados!${colors.reset}`);
  console.log('\nPara corrigir, execute:');
  console.log('  node scripts/fix-setup.js');
  process.exit(1);
} else {
  console.log(`${colors.green}✅ Tudo pronto para deploy!${colors.reset}`);
  console.log('\nPróximos passos:');
  console.log('  1. Configure .env (se ainda não fez)');
  console.log('  2. Execute: node scripts/deploy-railway.js');
  process.exit(0);
}
