# AWS Production Deployment Guide

## 🚀 Deploy para Produção na AWS

Este guia fornece instruções passo a passo para fazer deploy da plataforma na AWS.

## 📋 Pré-requisitos

### Ferramentas Necessárias
- [x] AWS CLI instalado e configurado
- [x] Terraform instalado (v1.0+)
- [x] Docker instalado
- [x] Node.js 18+
- [x] Credenciais AWS com permissões adequadas

### Credenciais Necessárias
- [x] Google Ad Manager (production keys)
- [x] Meta Audience Network (production keys)
- [x] TikTok API (production credentials)
- [x] Kwai API (production credentials)
- [x] Pagar.me (production API key)
- [x] IPQualityScore API key
- [x] Domínio registrado

## 🔧 Passo 1: Configurar AWS CLI

```bash
# Instalar AWS CLI
# Windows: https://aws.amazon.com/cli/
# Linux/Mac: 
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configurar credenciais
aws configure

# Entrada esperada:
# AWS Access Key ID: AKIAIOSFODNN7EXAMPLE
# AWS Secret Access Key: wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
# Default region name: us-east-1
# Default output format: json

# Verificar configuração
aws sts get-caller-identity
```

## 🏗️ Passo 2: Provisionar Infraestrutura com Terraform

```bash
# Navegar para diretório Terraform
cd infrastructure/terraform

# Inicializar Terraform
terraform init

# Revisar o plano de execução
terraform plan -out=tfplan

# Aplicar (criar recursos AWS)
terraform apply tfplan

# Salvar outputs importantes
terraform output -json > outputs.json
```

### Recursos que serão criados:
- ✅ VPC com subnets públicas
- ✅ Internet Gateway e Route Tables
- ✅ Security Groups
- ✅ RDS PostgreSQL (db.t3.micro)
- ✅ S3 Bucket para vídeos
- ✅ CloudFront Distribution
- ✅ Load Balancer
- ✅ Auto Scaling Group (próximo passo)

**Tempo estimado:** 10-15 minutos

## 🔐 Passo 3: Configurar Secrets Manager

```bash
# Criar secrets no AWS Secrets Manager
aws secretsmanager create-secret \
  --name prod/video-saas/database \
  --secret-string '{
    "username": "postgres",
    "password": "SEU_PASSWORD_SEGURO_AQUI",
    "engine": "postgres",
    "host": "SEU_RDS_ENDPOINT",
    "port": 5432,
    "dbname": "video_saas_prod"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/jwt \
  --secret-string '{
    "secret": "SEU_JWT_SECRET_32_CHARS_AQUI"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/google-ad-manager \
  --secret-string '{
    "networkId": "SEU_NETWORK_ID",
    "clientEmail": "service-account@project.iam.gserviceaccount.com",
    "privateKey": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/meta \
  --secret-string '{
    "appId": "SEU_APP_ID",
    "secret": "SEU_APP_SECRET"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/tiktok \
  --secret-string '{
    "clientKey": "SEU_CLIENT_KEY",
    "clientSecret": "SEU_CLIENT_SECRET"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/kwai \
  --secret-string '{
    "clientId": "SEU_CLIENT_ID",
    "clientSecret": "SEU_CLIENT_SECRET"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/pagarme \
  --secret-string '{
    "apiKey": "ak_live_SEU_API_KEY",
    "encryptionKey": "ek_live_SEU_ENCRYPTION_KEY",
    "webhookSecret": "SEU_WEBHOOK_SECRET"
  }'

aws secretsmanager create-secret \
  --name prod/video-saas/ipqualityscore \
  --secret-string '{
    "apiKey": "SEU_API_KEY"
  }'
```

## 🐳 Passo 4: Configurar ECR (Elastic Container Registry)

```bash
# Criar repositórios ECR
aws ecr create-repository --repository-name video-saas/backend
aws ecr create-repository --repository-name video-saas/frontend
aws ecr create-repository --repository-name video-saas/renderer

# Fazer login no ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  123456789012.dkr.ecr.us-east-1.amazonaws.com

# Buildar imagens
docker build -f infrastructure/docker/Dockerfile.backend -t video-saas/backend ./backend
docker build -f infrastructure/docker/Dockerfile.frontend -t video-saas/frontend ./frontend
docker build -f infrastructure/docker/Dockerfile.renderer -t video-saas/renderer ./python-renderer

# Taguear imagens
docker tag video-saas/backend:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/backend:latest
docker tag video-saas/frontend:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/frontend:latest
docker tag video-saas/renderer:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/renderer:latest

# Push para ECR
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/backend:latest
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/frontend:latest
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/video-saas/renderer:latest
```

## 🖥️ Passo 5: Configurar EC2 / ECS

### Opção A: EC2 com Docker Compose (Mais Simples)

```bash
# Criar instância EC2
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --count 1 \
  --instance-type t3.medium \
  --key-name seu-keypair \
  --security-group-ids sg-xxxxxxxxx \
  --subnet-id subnet-xxxxxxxxx \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=video-saas-prod}]' \
  --user-data file://scripts/ec2-user-data.sh

# Aguardar instância estar pronta
aws ec2 wait instance-running --instance-ids i-xxxxxxxxx

# Obter IP público
aws ec2 describe-instances \
  --instance-ids i-xxxxxxxxx \
  --query 'Reservations[0].Instances[0].PublicIpAddress'

# SSH para a instância
ssh -i seu-keypair.pem ec2-user@IP_PUBLICO

# Na instância:
# 1. Instalar Docker e Docker Compose
# 2. Clonar repositório
# 3. Configurar .env
# 4. docker-compose up -d
```

### Opção B: ECS Fargate (Mais Escalável) - Ver seção avançada

## 🗄️ Passo 6: Configurar Banco de Dados

```bash
# Obter endpoint do RDS
RDS_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier video-saas-db \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text)

# Conectar ao RDS
psql -h $RDS_ENDPOINT -U postgres -d video_saas_prod

# Executar migrations (do EC2 ou localmente)
cd backend
export DATABASE_URL="postgresql://postgres:password@$RDS_ENDPOINT:5432/video_saas_prod"
npx prisma migrate deploy
npx prisma generate
node ../scripts/seed.js
```

## 🌐 Passo 7: Configurar Domínio e SSL

### Route 53

```bash
# Criar hosted zone
aws route53 create-hosted-zone \
  --name yourdomain.com \
  --caller-reference $(date +%s)

# Adicionar registros DNS
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890ABC \
  --change-batch file://dns-records.json
```

### Certificate Manager

```bash
# Solicitar certificado SSL
aws acm request-certificate \
  --domain-name yourdomain.com \
  --subject-alternative-names www.yourdomain.com \
  --validation-method DNS

# Validar via DNS (Route 53 pode fazer automaticamente)
aws acm describe-certificate \
  --certificate-arn arn:aws:acm:us-east-1:123456789012:certificate/xxxxx
```

### Load Balancer

```bash
# Criar Application Load Balancer
aws elbv2 create-load-balancer \
  --name video-saas-alb \
  --subnets subnet-xxxxxxxx subnet-yyyyyyyy \
  --security-groups sg-xxxxxxxx \
  --scheme internet-facing

# Criar target groups
aws elbv2 create-target-group \
  --name video-saas-backend \
  --protocol HTTP \
  --port 3000 \
  --vpc-id vpc-xxxxxxxx

# Criar listeners
aws elbv2 create-listener \
  --load-balancer-arn arn:aws:elasticloadbalancing:... \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=arn:aws:acm:... \
  --default-actions Type=forward,TargetGroupArn=arn:aws:elasticloadbalancing:...
```

## 📊 Passo 8: Configurar Monitoramento

### CloudWatch

```bash
# Criar alarmes
aws cloudwatch put-metric-alarm \
  --alarm-name video-saas-high-cpu \
  --alarm-description "CPU utilization > 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2

# Logs
aws logs create-log-group --log-group-name /aws/video-saas/backend
aws logs create-log-group --log-group-name /aws/video-saas/frontend
aws logs create-log-group --log-group-name /aws/video-saas/renderer
```

### SNS para Alertas

```bash
# Criar tópico SNS
aws sns create-topic --name video-saas-alerts

# Subscrever email
aws sns subscribe \
  --topic-arn arn:aws:sns:us-east-1:123456789012:video-saas-alerts \
  --protocol email \
  --notification-endpoint admin@yourdomain.com
```

## 🔄 Passo 9: Configurar Backup

```bash
# Habilitar backup automático do RDS
aws rds modify-db-instance \
  --db-instance-identifier video-saas-db \
  --backup-retention-period 7 \
  --preferred-backup-window "03:00-04:00"

# Configurar S3 versioning
aws s3api put-bucket-versioning \
  --bucket video-saas-clips \
  --versioning-configuration Status=Enabled

# Criar política de lifecycle
aws s3api put-bucket-lifecycle-configuration \
  --bucket video-saas-clips \
  --lifecycle-configuration file://s3-lifecycle.json
```

## 🚀 Passo 10: Deploy Inicial

Execute o script automatizado:

```bash
node scripts/deploy-aws.js
```

Ou manualmente:

```bash
# 1. SSH para EC2
ssh -i keypair.pem ec2-user@IP

# 2. Clonar repositório
git clone https://github.com/seu-usuario/video-saas.git
cd video-saas

# 3. Configurar ambiente
cp env-template.txt .env
nano .env  # Configure todas as variáveis

# 4. Deploy com Docker Compose
docker-compose -f infrastructure/docker/docker-compose.yml pull
docker-compose -f infrastructure/docker/docker-compose.yml up -d

# 5. Verificar saúde
docker-compose ps
curl http://localhost:3000/health
curl http://localhost:3001
curl http://localhost:8000/health

# 6. Ver logs
docker-compose logs -f
```

## ✅ Passo 11: Validação Pós-Deploy

```bash
# Executar health check
node scripts/health-check-prod.js

# Testar endpoints
curl https://yourdomain.com/api/health
curl https://yourdomain.com

# Testar webhooks
# Configure URLs nos dashboards das APIs:
# - Google Ad Manager: https://yourdomain.com/ads/webhooks/google
# - Meta: https://yourdomain.com/ads/webhooks/meta
# - Pagar.me: https://yourdomain.com/withdrawals/webhooks/pagarme

# Testar OAuth flows
# - TikTok: https://yourdomain.com/api/auth/tiktok
# - Kwai: https://yourdomain.com/api/auth/kwai
```

## 🔧 Passo 12: Configuração Final

### Nginx SSL

```bash
# Atualizar nginx.conf para produção
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # Rest of configuration...
}
```

### Variáveis de Ambiente

```bash
# Em produção, use AWS Systems Manager Parameter Store
aws ssm put-parameter \
  --name "/prod/video-saas/NODE_ENV" \
  --value "production" \
  --type String

# Ou use .env com valores de produção
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
# etc...
```

## 📈 Passo 13: Monitoramento Contínuo

1. **CloudWatch Dashboards**
   - CPU, Memory, Network
   - Request count, latency
   - Error rates

2. **Application Monitoring**
   - Sentry para erros
   - New Relic / DataDog para APM

3. **Business Metrics**
   - Receita total
   - Saques processados
   - Clipes gerados
   - Taxa de fraude

## 🔄 Updates e Rollbacks

### Deploy de atualizações

```bash
# Buildar novas imagens
docker build -t video-saas/backend:v1.1.0 ./backend
docker tag video-saas/backend:v1.1.0 ECR_URL/backend:v1.1.0
docker push ECR_URL/backend:v1.1.0

# Atualizar EC2
ssh ec2-user@IP
docker-compose pull
docker-compose up -d

# Verificar
docker-compose ps
```

### Rollback

```bash
# Reverter para versão anterior
docker tag ECR_URL/backend:v1.0.0 video-saas/backend:latest
docker-compose up -d
```

## 💰 Custos Estimados (us-east-1)

| Serviço | Especificação | Custo/mês |
|---------|--------------|-----------|
| EC2 t3.medium | 24/7 | $30 |
| RDS db.t3.micro | 24/7 | $15 |
| S3 + CloudFront | 100GB storage + 1TB transfer | $15 |
| Load Balancer | Application LB | $20 |
| Data Transfer | Estimado | $10 |
| **Total** | | **~$90/mês** |

Para produção real, considere:
- EC2 t3.large ou maior
- RDS db.t3.small ou maior
- Múltiplas AZs
- Auto Scaling

**Custo estimado produção:** $200-500/mês

## 🚨 Troubleshooting

### Problema: Containers não iniciam

```bash
# Ver logs
docker-compose logs backend

# Verificar variáveis de ambiente
docker-compose config

# Verificar conectividade
docker exec backend-container ping postgres
```

### Problema: RDS não conecta

```bash
# Verificar security group
aws ec2 describe-security-groups --group-ids sg-xxxxx

# Testar conexão
telnet RDS_ENDPOINT 5432
```

### Problema: S3 upload falha

```bash
# Verificar IAM role/permissions
aws s3 ls s3://video-saas-clips

# Testar upload
aws s3 cp test.txt s3://video-saas-clips/test.txt
```

## 📞 Suporte

- AWS Support: https://console.aws.amazon.com/support/
- Documentação: Ver arquivos *.md no repositório

## ✅ Checklist Final

- [ ] Terraform aplicado com sucesso
- [ ] RDS PostgreSQL rodando
- [ ] S3 + CloudFront configurados
- [ ] ECR com imagens
- [ ] EC2 com containers rodando
- [ ] Domínio apontado
- [ ] SSL configurado
- [ ] Secrets Manager configurado
- [ ] Webhooks testados
- [ ] OAuth flows funcionando
- [ ] Backup automático ativo
- [ ] Monitoramento configurado
- [ ] Alertas configurados
- [ ] Health checks passando
- [ ] Documentação atualizada

**Parabéns! Sistema em produção! 🎉**
