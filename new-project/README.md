# Video SaaS Platform - Geração Automatizada de Vídeos

Plataforma SaaS 100% funcional de geração automatizada de vídeos curtos com monetização real baseada em anúncios, publicação automática e saque via PIX.

## 🎯 Características Principais

- ✅ **Monetização Real**: Google Ad Manager + Meta Audience Network
- ✅ **Header Bidding**: Leilão em tempo real entre redes de anúncios
- ✅ **Publicação Automática**: TikTok + Kwai via APIs oficiais
- ✅ **Saque via PIX Real**: Integração com Pagar.me
- ✅ **Sistema Antifraude**: Validação de IP, device fingerprint, rate limiting
- ✅ **WebSocket**: Atualizações em tempo real
- ✅ **Dashboard Completo**: Métricas reais de receita e performance

## 🏗️ Arquitetura

### Backend
- **NestJS** (Node.js) - API REST + WebSocket
- **PostgreSQL** - Banco de dados principal
- **Redis + BullMQ** - Filas de processamento
- **Prisma ORM** - Migrations e queries

### Frontend
- **Next.js 14** - React com App Router
- **TailwindCSS** - Estilização
- **Recharts** - Gráficos e visualizações
- **Socket.io** - WebSocket client

### Renderização
- **Python FastAPI** - Serviço de renderização
- **MoviePy** - Geração de vídeos

### Infraestrutura
- **Docker + Docker Compose**
- **Nginx** - Reverse proxy
- **AWS** (S3, CloudFront, RDS, EC2)
- **Terraform** - Infraestrutura como código

## 📋 Pré-requisitos

- Node.js 18+
- Python 3.11+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose
- FFmpeg (para renderização de vídeos)

## 🚀 Instalação

### 1. Clone o repositório

```bash
git clone <repo-url>
cd new-project
```

### 2. Configure as variáveis de ambiente

Copie `env-template.txt` para `.env` e preencha:

```bash
cp env-template.txt .env
```

**Variáveis obrigatórias:**

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/video_saas_prod
REDIS_URL=redis://localhost:6379

# AWS
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
S3_BUCKET=your-bucket
CLOUDFRONT_DOMAIN=your-domain.cloudfront.net

# Google Ad Manager
GOOGLE_AD_MANAGER_NETWORK_ID=your_id
GOOGLE_AD_MANAGER_CLIENT_EMAIL=your_email
GOOGLE_AD_MANAGER_PRIVATE_KEY=your_key

# Meta Audience Network
META_AUDIENCE_NETWORK_APP_ID=your_app_id
META_AUDIENCE_NETWORK_SECRET=your_secret

# TikTok
TIKTOK_CLIENT_KEY=your_key
TIKTOK_CLIENT_SECRET=your_secret

# Kwai
KWAI_CLIENT_ID=your_id
KWAI_CLIENT_SECRET=your_secret

# Pagar.me (PIX)
PAGARME_API_KEY=your_api_key
PAGARME_WEBHOOK_SECRET=your_secret

# Fraud Detection
IPQUALITYSCORE_API_KEY=your_key
```

### 3. Instale dependências

```bash
npm run setup
```

### 4. Configure o banco de dados

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
node ../scripts/seed.js
cd ..
```

### 5. Inicie os serviços

**Opção A: Docker Compose (Recomendado para produção)**

```bash
docker-compose -f infrastructure/docker/docker-compose.yml up -d
```

**Opção B: Desenvolvimento local**

Terminal 1 - Backend:
```bash
npm run backend
```

Terminal 2 - Frontend:
```bash
npm run frontend
```

Terminal 3 - Renderer:
```bash
npm run renderer
```

## 🔑 Acesso

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Renderer**: http://localhost:8000

**Credenciais padrão:**
- Email: admin@example.com
- Senha: admin123

⚠️ **IMPORTANTE**: Altere as credenciais em produção!

## 📊 Fluxo de Funcionamento

1. **Admin cria clipe** via interface
2. **Sistema enfileira** job de renderização
3. **Serviço Python** renderiza o vídeo
4. **Upload para S3** com CDN CloudFront
5. **Header bidding** executa leilão de anúncios
6. **Anúncios são exibidos** durante o fluxo
7. **Callbacks das redes** confirmam impressões
8. **Receita é calculada** e registrada
9. **Publicação automática** no TikTok e Kwai
10. **Dashboard atualizado** via WebSocket

## 🔒 Segurança e Antifraude

- Validação de IP via IPQualityScore
- Detecção de VPN, proxy e Tor
- Device fingerprinting
- Rate limiting por dispositivo
- Validação de impression_id único
- Verificação de assinatura de webhooks
- Audit logs imutáveis

## 💰 Monetização

### Header Bidding

O sistema executa leilão em tempo real entre:
- Google Ad Manager
- Meta Audience Network

O maior lance vence e o anúncio é exibido.

### Cálculo de Receita

```
Receita = (CPM_real / 1000) × Impressões_confirmadas
```

Apenas impressões validadas pelas redes são contabilizadas.

### Saque via PIX

- Valor mínimo: R$ 10,00
- Gateway: Pagar.me
- Liquidação real via webhook
- Transação auditável

## 🔧 APIs Principais

### Clips

```
POST   /clips              # Criar novo clipe
GET    /clips              # Listar clipes
GET    /clips/:id          # Detalhes do clipe
GET    /clips/stats/overview  # Estatísticas gerais
```

### Ads

```
POST   /ads/request-ad     # Requisitar anúncio (header bidding)
POST   /ads/impression     # Registrar impressão
POST   /ads/webhooks/google   # Webhook Google Ad Manager
POST   /ads/webhooks/meta     # Webhook Meta Audience Network
```

### Withdrawals

```
POST   /withdrawals        # Solicitar saque
GET    /withdrawals        # Histórico de saques
GET    /withdrawals/balance   # Saldo disponível
POST   /withdrawals/webhooks/pagarme  # Webhook Pagar.me
```

## 🌐 Deploy em Produção (AWS)

### 1. Configurar Terraform

```bash
cd infrastructure/terraform
terraform init
terraform plan
terraform apply
```

### 2. Configurar variáveis de ambiente no EC2

### 3. Buildar e deployar

```bash
npm run deploy
```

### 4. Configurar DNS

Aponte seu domínio para o Load Balancer criado pelo Terraform.

### 5. Configurar SSL/TLS

Use AWS Certificate Manager ou Let's Encrypt.

## 📈 Monitoramento

- Logs centralizados via CloudWatch
- Métricas de receita em tempo real
- Alertas de fraude
- Performance de anúncios
- Taxa de conversão de publicação

## 🔐 Webhooks

### Configurar URLs de Webhook

**Google Ad Manager:**
```
https://yourdomain.com/ads/webhooks/google
```

**Meta Audience Network:**
```
https://yourdomain.com/ads/webhooks/meta
```

**Pagar.me:**
```
https://yourdomain.com/withdrawals/webhooks/pagarme
```

### Validação de Assinatura

Todos os webhooks são validados com HMAC SHA-256.

## 🧪 Testes

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## 📝 Licença

Proprietary - Todos os direitos reservados

## 🤝 Suporte

Para suporte técnico, entre em contato via admin@yourdomain.com

---

**⚠️ IMPORTANTE:**

Este sistema trabalha com dinheiro real. Certifique-se de:

1. ✅ Configurar corretamente todas as chaves de API
2. ✅ Validar webhooks em ambiente de teste primeiro
3. ✅ Monitorar logs de fraude constantemente
4. ✅ Ter backup automático do banco de dados
5. ✅ Implementar sistema de alertas para transações suspeitas
6. ✅ Revisar compliance com termos das redes de anúncios
7. ✅ Seguir regulamentações locais de pagamento

**Nenhum dado simulado ou fictício é usado neste sistema.**
