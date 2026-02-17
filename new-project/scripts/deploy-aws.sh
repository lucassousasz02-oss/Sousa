#!/bin/bash

# AWS Production Deployment Script
# Este script automatiza o deploy completo na AWS

set -e

echo "🚀 Iniciando deploy para AWS Production..."
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Verificar se AWS CLI está instalado
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI não encontrado. Instale primeiro: https://aws.amazon.com/cli/${NC}"
    exit 1
fi

echo -e "${GREEN}✅ AWS CLI encontrado${NC}"

# Verificar se Terraform está instalado
if ! command -v terraform &> /dev/null; then
    echo -e "${RED}❌ Terraform não encontrado. Instale primeiro: https://www.terraform.io/downloads${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Terraform encontrado${NC}"

# Verificar credenciais AWS
echo ""
echo "Verificando credenciais AWS..."
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ Credenciais AWS inválidas. Execute: aws configure${NC}"
    exit 1
fi

AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region)

echo -e "${GREEN}✅ AWS Account: $AWS_ACCOUNT${NC}"
echo -e "${GREEN}✅ AWS Region: $AWS_REGION${NC}"

# Confirmar deploy
echo ""
echo -e "${YELLOW}⚠️  Você está prestes a fazer deploy para PRODUÇÃO na AWS${NC}"
echo -e "${YELLOW}   Account: $AWS_ACCOUNT${NC}"
echo -e "${YELLOW}   Region: $AWS_REGION${NC}"
echo ""
read -p "Confirma? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Deploy cancelado."
    exit 0
fi

# 1. Provisionar Infraestrutura com Terraform
echo ""
echo "📦 Passo 1: Provisionando infraestrutura com Terraform..."
cd infrastructure/terraform

terraform init
terraform plan -out=tfplan
terraform apply tfplan

# Salvar outputs
terraform output -json > ../../outputs.json
cd ../..

echo -e "${GREEN}✅ Infraestrutura provisionada${NC}"

# Obter outputs importantes
S3_BUCKET=$(cat outputs.json | jq -r '.s3_bucket_name.value')
CLOUDFRONT_DOMAIN=$(cat outputs.json | jq -r '.cloudfront_domain.value')
RDS_ENDPOINT=$(cat outputs.json | jq -r '.rds_endpoint.value')

echo ""
echo "Recursos criados:"
echo "  S3 Bucket: $S3_BUCKET"
echo "  CloudFront: $CLOUDFRONT_DOMAIN"
echo "  RDS: $RDS_ENDPOINT"

# 2. Criar repositórios ECR
echo ""
echo "🐳 Passo 2: Criando repositórios ECR..."

aws ecr describe-repositories --repository-names video-saas/backend &> /dev/null || \
  aws ecr create-repository --repository-name video-saas/backend

aws ecr describe-repositories --repository-names video-saas/frontend &> /dev/null || \
  aws ecr create-repository --repository-name video-saas/frontend

aws ecr describe-repositories --repository-names video-saas/renderer &> /dev/null || \
  aws ecr create-repository --repository-name video-saas/renderer

echo -e "${GREEN}✅ Repositórios ECR criados${NC}"

# 3. Build e Push de imagens
echo ""
echo "🔨 Passo 3: Buildando e fazendo push de imagens Docker..."

ECR_URL="$AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com"

# Login no ECR
aws ecr get-login-password --region $AWS_REGION | \
  docker login --username AWS --password-stdin $ECR_URL

# Build backend
echo "Building backend..."
docker build -f infrastructure/docker/Dockerfile.backend -t video-saas/backend ./backend
docker tag video-saas/backend:latest $ECR_URL/video-saas/backend:latest
docker push $ECR_URL/video-saas/backend:latest

# Build frontend
echo "Building frontend..."
docker build -f infrastructure/docker/Dockerfile.frontend -t video-saas/frontend ./frontend
docker tag video-saas/frontend:latest $ECR_URL/video-saas/frontend:latest
docker push $ECR_URL/video-saas/frontend:latest

# Build renderer
echo "Building renderer..."
docker build -f infrastructure/docker/Dockerfile.renderer -t video-saas/renderer ./python-renderer
docker tag video-saas/renderer:latest $ECR_URL/video-saas/renderer:latest
docker push $ECR_URL/video-saas/renderer:latest

echo -e "${GREEN}✅ Imagens Docker enviadas para ECR${NC}"

# 4. Criar Security Groups
echo ""
echo "🔒 Passo 4: Configurando Security Groups..."

VPC_ID=$(aws ec2 describe-vpcs --filters "Name=tag:Name,Values=video-saas-vpc" --query "Vpcs[0].VpcId" --output text)

# Security Group para EC2
SG_ID=$(aws ec2 create-security-group \
  --group-name video-saas-ec2-sg \
  --description "Security group for Video SaaS EC2" \
  --vpc-id $VPC_ID \
  --query 'GroupId' \
  --output text 2>/dev/null || \
  aws ec2 describe-security-groups \
    --filters "Name=group-name,Values=video-saas-ec2-sg" \
    --query "SecurityGroups[0].GroupId" \
    --output text)

# Adicionar regras
aws ec2 authorize-security-group-ingress \
  --group-id $SG_ID \
  --protocol tcp \
  --port 22 \
  --cidr 0.0.0.0/0 2>/dev/null || true

aws ec2 authorize-security-group-ingress \
  --group-id $SG_ID \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0 2>/dev/null || true

aws ec2 authorize-security-group-ingress \
  --group-id $SG_ID \
  --protocol tcp \
  --port 443 \
  --cidr 0.0.0.0/0 2>/dev/null || true

echo -e "${GREEN}✅ Security Groups configurados${NC}"

# 5. Criar EC2 Instance
echo ""
echo "🖥️  Passo 5: Criando instância EC2..."

# Obter subnet ID
SUBNET_ID=$(aws ec2 describe-subnets \
  --filters "Name=vpc-id,Values=$VPC_ID" \
  --query "Subnets[0].SubnetId" \
  --output text)

# Criar user data script
cat > /tmp/user-data.sh << 'EOF'
#!/bin/bash
yum update -y
amazon-linux-extras install docker -y
service docker start
usermod -a -G docker ec2-user

curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Instalar Git
yum install -y git

# Instalar Node.js
curl -sL https://rpm.nodesource.com/setup_18.x | bash -
yum install -y nodejs

echo "✅ Setup completo!"
EOF

# Lançar instância
INSTANCE_ID=$(aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --count 1 \
  --instance-type t3.medium \
  --key-name video-saas-key \
  --security-group-ids $SG_ID \
  --subnet-id $SUBNET_ID \
  --user-data file:///tmp/user-data.sh \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=video-saas-prod}]' \
  --query 'Instances[0].InstanceId' \
  --output text)

echo "Aguardando instância $INSTANCE_ID estar pronta..."
aws ec2 wait instance-running --instance-ids $INSTANCE_ID

PUBLIC_IP=$(aws ec2 describe-instances \
  --instance-ids $INSTANCE_ID \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text)

echo -e "${GREEN}✅ EC2 criado: $INSTANCE_ID${NC}"
echo -e "${GREEN}   IP Público: $PUBLIC_IP${NC}"

# 6. Configurar Database
echo ""
echo "🗄️  Passo 6: Configurando banco de dados..."

# Extrair password do endpoint (ou use Secrets Manager)
DB_PASSWORD="ChangeMeInProduction123!"

echo "Aguardando RDS estar disponível..."
aws rds wait db-instance-available --db-instance-identifier video-saas-db

# Executar migrations (será feito via SSH depois)
echo -e "${YELLOW}⚠️  Execute migrations manualmente:${NC}"
echo "   ssh -i video-saas-key.pem ec2-user@$PUBLIC_IP"
echo "   cd /path/to/app/backend"
echo "   DATABASE_URL=\"postgresql://postgres:$DB_PASSWORD@$RDS_ENDPOINT:5432/video_saas_prod\" npx prisma migrate deploy"

echo -e "${GREEN}✅ RDS disponível${NC}"

# 7. Criar Load Balancer (opcional)
echo ""
echo "⚖️  Passo 7: Criando Application Load Balancer..."

# Obter subnets
SUBNET_IDS=$(aws ec2 describe-subnets \
  --filters "Name=vpc-id,Values=$VPC_ID" \
  --query "Subnets[*].SubnetId" \
  --output text)

ALB_ARN=$(aws elbv2 create-load-balancer \
  --name video-saas-alb \
  --subnets $SUBNET_IDS \
  --security-groups $SG_ID \
  --scheme internet-facing \
  --query 'LoadBalancers[0].LoadBalancerArn' \
  --output text 2>/dev/null || echo "exists")

if [ "$ALB_ARN" != "exists" ]; then
    echo -e "${GREEN}✅ Load Balancer criado${NC}"
else
    echo -e "${YELLOW}⚠️  Load Balancer já existe${NC}"
fi

# Resumo Final
echo ""
echo "═══════════════════════════════════════════"
echo "🎉 DEPLOY CONCLUÍDO COM SUCESSO!"
echo "═══════════════════════════════════════════"
echo ""
echo "📊 Recursos Criados:"
echo "   • S3 Bucket: $S3_BUCKET"
echo "   • CloudFront: $CLOUDFRONT_DOMAIN"
echo "   • RDS: $RDS_ENDPOINT"
echo "   • EC2: $INSTANCE_ID ($PUBLIC_IP)"
echo ""
echo "🔧 Próximos Passos Manuais:"
echo ""
echo "1. SSH para EC2:"
echo "   ssh -i video-saas-key.pem ec2-user@$PUBLIC_IP"
echo ""
echo "2. Clonar repositório:"
echo "   git clone https://github.com/seu-usuario/video-saas.git"
echo "   cd video-saas"
echo ""
echo "3. Configurar .env com as credenciais de produção"
echo ""
echo "4. Executar migrations:"
echo "   cd backend"
echo "   DATABASE_URL=\"postgresql://postgres:$DB_PASSWORD@$RDS_ENDPOINT:5432/video_saas_prod\" npx prisma migrate deploy"
echo "   node ../scripts/seed.js"
echo ""
echo "5. Iniciar containers:"
echo "   docker-compose -f infrastructure/docker/docker-compose.yml up -d"
echo ""
echo "6. Configurar domínio:"
echo "   • Aponte DNS para: $PUBLIC_IP"
echo "   • Configure SSL/TLS"
echo ""
echo "7. Configurar webhooks nas APIs externas:"
echo "   • Google Ad Manager: https://seu-dominio.com/ads/webhooks/google"
echo "   • Meta: https://seu-dominio.com/ads/webhooks/meta"
echo "   • Pagar.me: https://seu-dominio.com/withdrawals/webhooks/pagarme"
echo ""
echo "📚 Documentação completa: AWS_DEPLOYMENT.md"
echo ""
echo "✅ Sistema pronto para configuração final!"
