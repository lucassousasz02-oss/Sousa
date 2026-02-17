const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
};

console.log(`${colors.cyan}🚀 Deploy Automático - Railway${colors.reset}\n`);

async function deploy() {
  try {
    // 1. Verificar Railway CLI
    console.log(`${colors.cyan}📦 Verificando Railway CLI...${colors.reset}`);
    try {
      await execPromise('railway --version');
    } catch {
      console.log(`${colors.yellow}Instalando Railway CLI...${colors.reset}`);
      await execPromise('npm install -g @railway/cli');
    }

    // 2. Login
    console.log(`\n${colors.cyan}🔐 Fazendo login...${colors.reset}`);
    console.log(`${colors.yellow}Uma janela do navegador será aberta.${colors.reset}`);
    await execPromise('railway login');

    // 3. Criar projeto
    console.log(`\n${colors.cyan}📁 Criando projeto...${colors.reset}`);
    await execPromise('railway init');

    // 4. Adicionar PostgreSQL
    console.log(`\n${colors.cyan}🗄️  Adicionando PostgreSQL...${colors.reset}`);
    try {
      await execPromise('railway add --plugin postgresql');
    } catch (e) {
      console.log(`${colors.yellow}PostgreSQL já adicionado ou erro: ${e.message}${colors.reset}`);
    }

    // 5. Adicionar Redis
    console.log(`\n${colors.cyan}⚡ Adicionando Redis...${colors.reset}`);
    try {
      await execPromise('railway add --plugin redis');
    } catch (e) {
      console.log(`${colors.yellow}Redis já adicionado ou erro: ${e.message}${colors.reset}`);
    }

    // 6. Configurar variáveis
    console.log(`\n${colors.cyan}🔧 Configurando variáveis de ambiente...${colors.reset}`);
    await execPromise('railway variables set NODE_ENV=production');
    
    const crypto = require('crypto');
    const jwtSecret = crypto.randomBytes(32).toString('hex');
    await execPromise(`railway variables set JWT_SECRET=${jwtSecret}`);

    // 7. Deploy
    console.log(`\n${colors.cyan}🚀 Fazendo deploy (isso pode levar alguns minutos)...${colors.reset}`);
    await execPromise('railway up');

    // 8. Migrations
    console.log(`\n${colors.cyan}📊 Executando migrations...${colors.reset}`);
    await execPromise('railway run "cd backend && npx prisma migrate deploy"');
    await execPromise('railway run "node scripts/seed.js"');

    // 9. Obter URL
    console.log(`\n${colors.cyan}🌐 Obtendo URL...${colors.reset}`);
    const { stdout } = await execPromise('railway status --json');
    const status = JSON.parse(stdout);
    const url = status.url || 'https://railway.app/project/seu-projeto';

    // Resultado
    console.log(`\n${colors.green}✅ Deploy concluído com sucesso!${colors.reset}\n`);
    console.log(`${colors.green}🌐 Sua aplicação está rodando em:${colors.reset}`);
    console.log(`   ${colors.cyan}${url}${colors.reset}\n`);
    console.log(`${colors.green}📧 Login padrão:${colors.reset}`);
    console.log(`   Email: admin@example.com`);
    console.log(`   Senha: admin123\n`);
    console.log(`${colors.yellow}⚠️  Altere a senha após o primeiro login!${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}❌ Erro no deploy:${colors.reset}`, error.message);
    console.log(`\n${colors.yellow}💡 Dica: Tente executar manualmente:${colors.reset}`);
    console.log(`   1. railway login`);
    console.log(`   2. railway init`);
    console.log(`   3. railway up\n`);
    process.exit(1);
  }
}

deploy();
