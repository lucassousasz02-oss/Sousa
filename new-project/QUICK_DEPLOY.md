# Quick Deploy Guide - AWS Production

## 🚀 Deploy Rápido (Resumo)

### Pré-requisitos
```bash
# Instalar ferramentas
- AWS CLI: https://aws.amazon.com/cli/
- Terraform: https://www.terraform.io/
- Docker: https://www.docker.com/

# Configurar AWS
aws configure
```

### Deploy em 5 Comandos

```bash
# 1. Configurar variáveis
cp env-template.txt .env
# Edite o .env com credenciais reais

# 2. Executar deploy automatizado
node scripts/deploy-aws.js

# 3. Aguardar conclusão (~15 minutos)

# 4. SSH para EC2 e configurar app
ssh -i video-saas-key.pem ec2-user@<EC2_IP>

# 5. Verificar saúde
node scripts/health-check-prod.js
```

### Configuração Manual (se preferir)

#### 1. Infraestrutura Terraform
```bash
cd infrastructure/terraform
terraform init
terraform apply
cd ../..
```

#### 2. Build e Push Docker
```bash
# Login ECR
aws ecr get-login-password | docker login --username AWS --password-stdin <ECR_URL>

# Build e push
docker build -f infrastructure/docker/Dockerfile.backend -t <ECR_URL>/backend:latest ./backend
docker push <ECR_URL>/backend:latest
# Repetir para frontend e renderer
```

#### 3. Configurar EC2
```bash
# SSH para instância
ssh -i keypair.pem ec2-user@<IP>

# Clonar repo
git clone <repo-url> /opt/video-saas/app
cd /opt/video-saas/app

# Configurar .env
nano .env

# Executar
docker-compose -f infrastructure/docker/docker-compose.yml up -d
```

## 📊 Recursos Criados

- ✅ VPC + Subnets
- ✅ RDS PostgreSQL
- ✅ S3 + CloudFront
- ✅ Security Groups
- ✅ ECR Repositories

## 🔧 Configurações Pós-Deploy

1. **Domínio**: Aponte DNS para IP do EC2/ALB
2. **SSL**: Configure Let's Encrypt ou ACM
3. **Webhooks**: Configure URLs nas APIs externas
4. **OAuth**: Conecte TikTok e Kwai
5. **Monitoring**: Configure alarmes no CloudWatch

## ✅ Validação

```bash
# Health check completo
PRODUCTION_URL=https://yourdomain.com node scripts/health-check-prod.js

# Testes manuais
curl https://yourdomain.com
curl https://yourdomain.com/api/health
```

## 🚨 Troubleshooting Rápido

**Containers não iniciam?**
```bash
docker-compose logs
docker-compose ps
```

**RDS não conecta?**
```bash
# Verificar security group
aws ec2 describe-security-groups --group-ids <SG_ID>
```

**S3 falha?**
```bash
aws s3 ls s3://<bucket-name>
```

## 💰 Custos Estimados

- Desenvolvimento: ~$50/mês
- Produção Small: ~$90/mês
- Produção Medium: ~$200/mês

## 📞 Ajuda

- Documentação completa: `AWS_DEPLOYMENT.md`
- Troubleshooting: `TROUBLESHOOTING.md`
- APIs: `INTEGRATION_GUIDE.md`

---

**Tempo total estimado:** 30-45 minutos
