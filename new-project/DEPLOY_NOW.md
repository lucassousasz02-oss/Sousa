# 🚀 DEPLOY AGORA - Instruções Passo a Passo

## ⚡ Deploy Imediato para AWS (30-45 minutos)

Siga estas instruções exatamente na ordem para fazer deploy da plataforma em produção na AWS.

---

## 📋 PASSO 1: Verificar Pré-requisitos (5 min)

### Instalar Ferramentas (Windows)

```powershell
# Verificar Node.js
node --version  # Deve ser 18+

# Verificar Docker
docker --version

# Instalar AWS CLI
# Baixe: https://awscli.amazonaws.com/AWSCLIV2.msi
# Instale e reinicie o terminal

# Verificar AWS CLI
aws --version

# Instalar Terraform
# Baixe: https://www.terraform.io/downloads
# Extraia e adicione ao PATH

# Verificar Terraform
terraform --version
```

### Configurar AWS

```powershell
# Configure suas credenciais AWS
aws configure

# Preencha:
# AWS Access Key ID: [Sua key]
# AWS Secret Access Key: [Sua secret]
# Default region: us-east-1
# Default output format: json

# Verificar
aws sts get-caller-identity
```

✅ **Checkpoint:** Você deve ver seu Account ID

---

## 🔐 PASSO 2: Preparar Credenciais de Produção (10 min)

### Copiar template de ambiente

```powershell
Copy-Item env-template.txt .env
notepad .env
```

### Preencher OBRIGATORIAMENTE:

```env
# AWS (do terraform)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=sua_key_aqui
AWS_SECRET_ACCESS_KEY=sua_secret_aqui

# Gerados automaticamente após Terraform
S3_BUCKET=video-saas-clips  # Será criado
CLOUDFRONT_DOMAIN=xxx.cloudfront.net  # Será criado
DATABASE_URL=postgresql://postgres:SUA_SENHA@RDS_ENDPOINT:5432/video_saas_prod

# Redis
REDIS_URL=redis://localhost:6379

# Secrets (GERE NOVOS!)
JWT_SECRET=GERE_STRING_ALEATORIA_32_CHARS
FINGERPRINT_SECRET=GERE_STRING_ALEATORIA_32_CHARS
RENDERER_API_KEY=GERE_STRING_ALEATORIA_32_CHARS

# Admin
ADMIN_EMAIL=seu_email@exemplo.com
ADMIN_PASSWORD=senha_segura_aqui

# APIs de Produção (obtenha nos dashboards)
GOOGLE_AD_MANAGER_NETWORK_ID=seu_network_id
GOOGLE_AD_MANAGER_CLIENT_EMAIL=service@project.iam.gserviceaccount.com
GOOGLE_AD_MANAGER_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

META_AUDIENCE_NETWORK_APP_ID=seu_app_id
META_AUDIENCE_NETWORK_SECRET=seu_secret

TIKTOK_CLIENT_KEY=seu_client_key
TIKTOK_CLIENT_SECRET=seu_client_secret
TIKTOK_REDIRECT_URI=https://seudominio.com/api/auth/tiktok/callback

KWAI_CLIENT_ID=seu_client_id
KWAI_CLIENT_SECRET=seu_client_secret
KWAI_REDIRECT_URI=https://seudominio.com/api/auth/kwai/callback

PAGARME_API_KEY=ak_live_seu_api_key_producao
PAGARME_ENCRYPTION_KEY=ek_live_seu_encryption_key
PAGARME_WEBHOOK_SECRET=seu_webhook_secret

IPQUALITYSCORE_API_KEY=seu_api_key
```

### Gerar Secrets

```powershell
# Gerar JWT Secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Gerar Fingerprint Secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Gerar Renderer API Key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

✅ **Checkpoint:** Arquivo `.env` preenchido com TODOS os valores reais

---

## 🏗️ PASSO 3: Deploy Automatizado (15 min)

### Opção A: Script Automatizado (RECOMENDADO)

```powershell
# Execute o script de deploy
node scripts/deploy-aws.js
```

O script irá:
1. ✅ Verificar pré-requisitos
2. ✅ Provisionar infraestrutura AWS (Terraform)
3. ✅ Criar repositórios ECR
4. ✅ Buildar e enviar imagens Docker
5. ✅ Criar key pair SSH
6. ✅ Exibir resumo

**Aguarde a conclusão (10-15 minutos)**

### Opção B: Manual (se preferir controle total)

```powershell
# 1. Terraform
cd infrastructure/terraform
terraform init
terraform plan
terraform apply

# Salvar outputs
terraform output -json > ../../outputs.json
cd ../..

# 2. Obter informações
$AWS_ACCOUNT = aws sts get-caller-identity --query Account --output text
$AWS_REGION = aws configure get region
$ECR_URL = "$AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com"

# 3. Criar ECR repos
aws ecr create-repository --repository-name video-saas/backend
aws ecr create-repository --repository-name video-saas/frontend
aws ecr create-repository --repository-name video-saas/renderer

# 4. Login ECR
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_URL

# 5. Build e Push
docker build -f infrastructure/docker/Dockerfile.backend -t $ECR_URL/video-saas/backend:latest ./backend
docker push $ECR_URL/video-saas/backend:latest

docker build -f infrastructure/docker/Dockerfile.frontend -t $ECR_URL/video-saas/frontend:latest ./frontend
docker push $ECR_URL/video-saas/frontend:latest

docker build -f infrastructure/docker/Dockerfile.renderer -t $ECR_URL/video-saas/renderer:latest ./python-renderer
docker push $ECR_URL/video-saas/renderer:latest

# 6. Criar key pair
aws ec2 create-key-pair --key-name video-saas-key --query "KeyMaterial" --output text > video-saas-key.pem
```

✅ **Checkpoint:** Infraestrutura AWS criada, imagens no ECR

---

## 🖥️ PASSO 4: Configurar EC2 e Aplicação (10 min)

### Criar EC2 via Console AWS

1. Acesse: https://console.aws.amazon.com/ec2/
2. Click "Launch Instance"
3. Configurar:
   - **Nome**: video-saas-prod
   - **AMI**: Amazon Linux 2023
   - **Instance type**: t3.medium
   - **Key pair**: video-saas-key
   - **VPC**: video-saas-vpc (criada pelo Terraform)
   - **Security group**: Permitir 22, 80, 443
   - **Storage**: 30 GB gp3
4. Launch

### SSH para EC2

```powershell
# Obter IP público
$EC2_IP = aws ec2 describe-instances --filters "Name=tag:Name,Values=video-saas-prod" "Name=instance-state-name,Values=running" --query "Reservations[0].Instances[0].PublicIpAddress" --output text

# Conectar
ssh -i video-saas-key.pem ec2-user@$EC2_IP
```

### No EC2: Configurar Aplicação

```bash
# 1. Instalar Docker
sudo yum update -y
sudo yum install -y docker
sudo service docker start
sudo usermod -a -G docker ec2-user

# Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Instalar Git e Node
sudo yum install -y git
curl -sL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# 2. Clonar repositório
cd /opt
sudo mkdir video-saas
sudo chown ec2-user:ec2-user video-saas
git clone https://github.com/SEU_USUARIO/video-saas.git video-saas/app
cd video-saas/app

# 3. Copiar .env (do seu PC para EC2)
# No seu PC:
# scp -i video-saas-key.pem .env ec2-user@$EC2_IP:/opt/video-saas/app/

# 4. Atualizar .env com valores AWS
nano .env
# Atualizar:
# - DATABASE_URL com endpoint do RDS
# - S3_BUCKET com nome do bucket
# - CLOUDFRONT_DOMAIN com domínio do CloudFront

# 5. Login ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $ECR_URL

# 6. Executar migrations
cd backend
DATABASE_URL="postgresql://postgres:SUA_SENHA@RDS_ENDPOINT:5432/video_saas_prod" npx prisma migrate deploy
npx prisma generate
node ../scripts/seed.js
cd ..

# 7. Iniciar aplicação
docker-compose -f infrastructure/docker/docker-compose.yml up -d

# 8. Verificar
docker-compose ps
docker-compose logs -f
```

✅ **Checkpoint:** Aplicação rodando no EC2

---

## 🌐 PASSO 5: Configurar Domínio e SSL (5 min)

### Opção A: Sem domínio (usar IP público)

Acesse: `http://$EC2_IP:3001`

### Opção B: Com domínio (RECOMENDADO)

1. **Aponte DNS:**
   - Registro A: `yourdomain.com` → `IP_DO_EC2`
   - Registro A: `www.yourdomain.com` → `IP_DO_EC2`

2. **Configurar SSL (Let's Encrypt):**

```bash
# No EC2
sudo yum install -y certbot python3-certbot-nginx

# Obter certificado
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Configurar Nginx
sudo cp infrastructure/nginx/nginx.conf /etc/nginx/nginx.conf
sudo nano /etc/nginx/nginx.conf
# Atualizar server_name e caminhos SSL

sudo systemctl start nginx
sudo systemctl enable nginx
```

✅ **Checkpoint:** Domínio acessível via HTTPS

---

## 🔌 PASSO 6: Configurar Webhooks (5 min)

Configure as URLs nos dashboards das APIs:

### Google Ad Manager
- Dashboard: https://admanager.google.com/
- Webhook URL: `https://seudominio.com/ads/webhooks/google`

### Meta Audience Network
- Dashboard: https://developers.facebook.com/
- Webhook URL: `https://seudominio.com/ads/webhooks/meta`

### Pagar.me
- Dashboard: https://dashboard.pagar.me/
- Webhook URL: `https://seudominio.com/withdrawals/webhooks/pagarme`
- Eventos: `transfer.paid`, `transfer.failed`

### OAuth TikTok/Kwai
- Acesse: `https://seudominio.com/api/auth/tiktok`
- Autorize e conecte

✅ **Checkpoint:** Webhooks configurados

---

## ✅ PASSO 7: Validação Final (5 min)

### Health Check Completo

```powershell
# No seu PC
$env:PRODUCTION_URL = "https://seudominio.com"
node scripts/health-check-prod.js
```

### Testes Manuais

```powershell
# Frontend
curl https://seudominio.com

# Backend
curl https://seudominio.com/api/health

# Criar um clipe de teste via interface
# Verificar se:
# - Renderização completa
# - Upload S3 funciona
# - Publicação automática executa
```

✅ **Checkpoint:** Todos os testes passaram

---

## 🎉 DEPLOY CONCLUÍDO!

### Sistema em Produção:

- ✅ Frontend: `https://seudominio.com`
- ✅ Backend: `https://seudominio.com/api`
- ✅ Banco de dados: RDS PostgreSQL
- ✅ Storage: S3 + CloudFront
- ✅ Containers: Rodando no EC2

### Próximos Passos:

1. **Monitorar** (24-48h críticas)
   - CloudWatch Logs
   - CloudWatch Metrics
   - Application logs

2. **Configurar Alertas**
   - CPU > 80%
   - Memory > 80%
   - HTTP errors
   - Fraude detectada

3. **Backup**
   - Verificar RDS automated backups
   - Testar restore

4. **Documentar**
   - URLs de produção
   - Credenciais (em cofre seguro)
   - Contatos de emergência

---

## 📞 Precisa de Ajuda?

- **Documentação completa**: `AWS_DEPLOYMENT.md`
- **Quick start**: `QUICK_DEPLOY.md`
- **Troubleshooting**: `TROUBLESHOOTING.md`
- **Checklist**: `DEPLOYMENT_CHECKLIST.md`

---

## 💰 Custos AWS (Estimativa)

**Setup atual:** ~$90/mês
- EC2 t3.medium: $30
- RDS db.t3.micro: $15
- S3 + CloudFront: $15
- Load Balancer: $20
- Data Transfer: $10

**Para escalar:**
- Upgrade para t3.large: +$30/mês
- Upgrade RDS: +$20/mês
- Multi-AZ: +$50/mês

---

**🎊 Parabéns! Seu sistema está em produção gerando receita real!**
