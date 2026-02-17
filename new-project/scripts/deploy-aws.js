const { exec } = require('child_process');
const util = require('util');
const fs = require('fs');
const execPromise = util.promisify(exec);

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

async function runCommand(command, description) {
  console.log(`${colors.cyan}▶${colors.reset} ${description}...`);
  try {
    const { stdout, stderr } = await execPromise(command);
    if (stdout) console.log(stdout);
    if (stderr && !stderr.includes('Warning')) console.error(stderr);
    console.log(`${colors.green}✓${colors.reset} ${description} - Concluído\n`);
    return stdout;
  } catch (error) {
    console.error(`${colors.red}✗${colors.reset} ${description} - Falhou`);
    console.error(error.message);
    throw error;
  }
}

async function checkPrerequisites() {
  console.log(`${colors.blue}═══════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}  AWS Production Deployment (Node.js)${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════════${colors.reset}\n`);

  console.log('Verificando pré-requisitos...\n');

  try {
    await runCommand('aws --version', 'Verificar AWS CLI');
  } catch {
    console.error(`${colors.red}❌ AWS CLI não encontrado. Instale: https://aws.amazon.com/cli/${colors.reset}`);
    process.exit(1);
  }

  try {
    await runCommand('terraform --version', 'Verificar Terraform');
  } catch {
    console.error(`${colors.red}❌ Terraform não encontrado. Instale: https://www.terraform.io/downloads${colors.reset}`);
    process.exit(1);
  }

  try {
    await runCommand('docker --version', 'Verificar Docker');
  } catch {
    console.error(`${colors.red}❌ Docker não encontrado. Instale: https://www.docker.com/${colors.reset}`);
    process.exit(1);
  }

  console.log(`${colors.green}✓ Todos os pré-requisitos atendidos${colors.reset}\n`);
}

async function getAWSInfo() {
  console.log('Obtendo informações da AWS...\n');

  const identity = await runCommand(
    'aws sts get-caller-identity --output json',
    'Verificar credenciais AWS'
  );

  const identityData = JSON.parse(identity);
  const region = await runCommand('aws configure get region', 'Obter região AWS');

  return {
    accountId: identityData.Account,
    region: region.trim(),
    userId: identityData.UserId,
  };
}

async function confirmDeploy(awsInfo) {
  console.log(`${colors.yellow}⚠️  Você está prestes a fazer deploy para PRODUÇÃO na AWS${colors.reset}`);
  console.log(`${colors.yellow}   Account: ${awsInfo.accountId}${colors.reset}`);
  console.log(`${colors.yellow}   Region: ${awsInfo.region}${colors.reset}\n`);

  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    readline.question('Confirma? (yes/no): ', (answer) => {
      readline.close();
      resolve(answer.toLowerCase() === 'yes');
    });
  });
}

async function provisionInfrastructure() {
  console.log(`\n${colors.blue}Passo 1: Provisionando infraestrutura com Terraform${colors.reset}\n`);

  process.chdir('infrastructure/terraform');

  await runCommand('terraform init', 'Inicializar Terraform');
  await runCommand('terraform plan -out=tfplan', 'Planejar infraestrutura');
  await runCommand('terraform apply tfplan', 'Aplicar infraestrutura');
  await runCommand('terraform output -json > ../../outputs.json', 'Salvar outputs');

  process.chdir('../..');

  const outputs = JSON.parse(fs.readFileSync('outputs.json', 'utf8'));

  return {
    s3Bucket: outputs.s3_bucket_name?.value,
    cloudFrontDomain: outputs.cloudfront_domain?.value,
    rdsEndpoint: outputs.rds_endpoint?.value,
  };
}

async function createECRRepositories(awsInfo) {
  console.log(`\n${colors.blue}Passo 2: Criando repositórios ECR${colors.reset}\n`);

  const repos = ['backend', 'frontend', 'renderer'];

  for (const repo of repos) {
    try {
      await execPromise(`aws ecr describe-repositories --repository-names video-saas/${repo}`);
      console.log(`${colors.yellow}⚠️  Repositório video-saas/${repo} já existe${colors.reset}`);
    } catch {
      await runCommand(
        `aws ecr create-repository --repository-name video-saas/${repo}`,
        `Criar repositório video-saas/${repo}`
      );
    }
  }

  return `${awsInfo.accountId}.dkr.ecr.${awsInfo.region}.amazonaws.com`;
}

async function buildAndPushImages(ecrUrl, awsInfo) {
  console.log(`\n${colors.blue}Passo 3: Buildando e enviando imagens Docker${colors.reset}\n`);

  await runCommand(
    `aws ecr get-login-password --region ${awsInfo.region} | docker login --username AWS --password-stdin ${ecrUrl}`,
    'Login no ECR'
  );

  const services = [
    { name: 'backend', dockerfile: 'infrastructure/docker/Dockerfile.backend', context: './backend' },
    { name: 'frontend', dockerfile: 'infrastructure/docker/Dockerfile.frontend', context: './frontend' },
    { name: 'renderer', dockerfile: 'infrastructure/docker/Dockerfile.renderer', context: './python-renderer' },
  ];

  for (const service of services) {
    await runCommand(
      `docker build -f ${service.dockerfile} -t video-saas/${service.name} ${service.context}`,
      `Build ${service.name}`
    );

    await runCommand(
      `docker tag video-saas/${service.name}:latest ${ecrUrl}/video-saas/${service.name}:latest`,
      `Tag ${service.name}`
    );

    await runCommand(
      `docker push ${ecrUrl}/video-saas/${service.name}:latest`,
      `Push ${service.name}`
    );
  }
}

async function createEC2KeyPair() {
  console.log(`\n${colors.blue}Passo 4: Configurando chave SSH${colors.reset}\n`);

  try {
    await execPromise('aws ec2 describe-key-pairs --key-names video-saas-key');
    console.log(`${colors.yellow}⚠️  Key pair já existe${colors.reset}`);
  } catch {
    const keyOutput = await runCommand(
      'aws ec2 create-key-pair --key-name video-saas-key --query "KeyMaterial" --output text',
      'Criar key pair'
    );

    fs.writeFileSync('video-saas-key.pem', keyOutput);
    if (process.platform !== 'win32') {
      fs.chmodSync('video-saas-key.pem', '400');
    }

    console.log(`${colors.green}✓ Key pair salvo em: video-saas-key.pem${colors.reset}`);
  }
}

async function printSummary(resources, awsInfo) {
  console.log(`\n${colors.green}═══════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.green}🎉 DEPLOY CONCLUÍDO COM SUCESSO!${colors.reset}`);
  console.log(`${colors.green}═══════════════════════════════════════════${colors.reset}\n`);

  console.log('📊 Recursos Criados:');
  console.log(`   • S3 Bucket: ${resources.s3Bucket}`);
  console.log(`   • CloudFront: ${resources.cloudFrontDomain}`);
  console.log(`   • RDS: ${resources.rdsEndpoint}`);
  console.log(`   • ECR URL: ${resources.ecrUrl}`);
  console.log(`   • Region: ${awsInfo.region}\n`);

  console.log('🔧 Próximos Passos Manuais:\n');
  console.log('1. Criar EC2 instance via console ou CLI');
  console.log('2. SSH para EC2 e configurar aplicação');
  console.log('3. Configurar domínio e SSL/TLS');
  console.log('4. Configurar webhooks das APIs externas');
  console.log('5. Executar health checks\n');

  console.log('📚 Documentação completa: AWS_DEPLOYMENT.md\n');
  console.log(`${colors.green}✅ Sistema pronto para configuração final!${colors.reset}`);
}

async function deploy() {
  try {
    await checkPrerequisites();

    const awsInfo = await getAWSInfo();

    const confirmed = await confirmDeploy(awsInfo);
    if (!confirmed) {
      console.log('Deploy cancelado.');
      process.exit(0);
    }

    const infraOutputs = await provisionInfrastructure();

    const ecrUrl = await createECRRepositories(awsInfo);

    await buildAndPushImages(ecrUrl, awsInfo);

    await createEC2KeyPair();

    const resources = {
      ...infraOutputs,
      ecrUrl,
    };

    await printSummary(resources, awsInfo);

    process.exit(0);
  } catch (error) {
    console.error(`\n${colors.red}❌ Deploy falhou:${colors.reset}`, error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  deploy();
}

module.exports = { deploy };
