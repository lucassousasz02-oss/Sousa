const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function deploy() {
  console.log('🚀 Iniciando deploy...');

  try {
    console.log('📦 Buildando imagens Docker...');
    await execPromise('docker-compose -f infrastructure/docker/docker-compose.yml build');

    console.log('🏗️  Aplicando migrações do banco...');
    await execPromise('cd backend && npx prisma migrate deploy');

    console.log('🌱 Executando seed...');
    await execPromise('node scripts/seed.js');

    console.log('🚀 Iniciando serviços...');
    await execPromise('docker-compose -f infrastructure/docker/docker-compose.yml up -d');

    console.log('✅ Deploy concluído com sucesso!');
    console.log('');
    console.log('Serviços rodando:');
    console.log('- Frontend: http://localhost:3001');
    console.log('- Backend: http://localhost:3000');
    console.log('- Renderer: http://localhost:8000');
    console.log('- Nginx: http://localhost:80');
  } catch (error) {
    console.error('❌ Erro no deploy:', error);
    process.exit(1);
  }
}

deploy();
