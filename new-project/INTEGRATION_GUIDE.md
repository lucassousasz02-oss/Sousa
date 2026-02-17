# Guia de Configuração das Integrações

Este documento descreve como configurar todas as integrações reais necessárias para a plataforma.

## 📋 Índice

1. [Google Ad Manager](#google-ad-manager)
2. [Meta Audience Network](#meta-audience-network)
3. [TikTok API](#tiktok-api)
4. [Kwai API](#kwai-api)
5. [Pagar.me (PIX)](#pagarme-pix)
6. [IPQualityScore](#ipqualityscore)
7. [AWS Services](#aws-services)

---

## 🎯 Google Ad Manager

### 1. Criar Conta

1. Acesse [Google Ad Manager](https://admanager.google.com/)
2. Crie uma conta de publisher
3. Configure sua rede de anúncios

### 2. Criar Service Account

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um novo projeto
3. Ative a API "DoubleClick for Publishers API"
4. Crie uma Service Account:
   - IAM & Admin > Service Accounts > Create Service Account
   - Dê permissões de "Ad Manager API Access"
5. Crie uma chave JSON
6. Baixe o arquivo JSON

### 3. Configurar no .env

```env
GOOGLE_AD_MANAGER_NETWORK_ID=seu_network_id
GOOGLE_AD_MANAGER_CLIENT_EMAIL=account@project.iam.gserviceaccount.com
GOOGLE_AD_MANAGER_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

### 4. Configurar Webhook

No Ad Manager, configure a URL de webhook:
```
https://seudominio.com/ads/webhooks/google
```

---

## 📱 Meta Audience Network

### 1. Criar App no Facebook

1. Acesse [Facebook for Developers](https://developers.facebook.com/)
2. Crie um novo app
3. Adicione o produto "Audience Network"

### 2. Configurar Placement

1. No dashboard do Audience Network
2. Crie um novo Placement
3. Configure tipo: Interstitial ou Rewarded Video
4. Anote o Placement ID

### 3. Configurar no .env

```env
META_AUDIENCE_NETWORK_APP_ID=seu_app_id
META_AUDIENCE_NETWORK_SECRET=seu_app_secret
```

### 4. Configurar Webhook

Configure a URL de webhook no Facebook:
```
https://seudominio.com/ads/webhooks/meta
```

---

## 🎵 TikTok API

### 1. Criar App no TikTok for Developers

1. Acesse [TikTok for Developers](https://developers.tiktok.com/)
2. Crie uma conta de developer
3. Crie um novo app
4. Solicite acesso à API "Content Posting API"

### 2. Obter Credenciais

1. No dashboard do app
2. Copie Client Key e Client Secret
3. Configure Redirect URI

### 3. Configurar no .env

```env
TIKTOK_CLIENT_KEY=seu_client_key
TIKTOK_CLIENT_SECRET=seu_client_secret
TIKTOK_REDIRECT_URI=https://seudominio.com/api/auth/tiktok/callback
```

### 4. Implementar OAuth Flow

O sistema já possui o fluxo OAuth implementado. Você precisa:

1. Acessar `/api/auth/tiktok` para iniciar autenticação
2. Autorizar o app no TikTok
3. O token será salvo automaticamente

---

## 🎬 Kwai API

### 1. Criar App no Kwai for Developers

1. Acesse [Kwai for Developers](https://developers.kuaishou.com/)
2. Registre uma conta
3. Crie um novo app
4. Solicite permissões de upload de vídeo

### 2. Obter Credenciais

1. No dashboard do app
2. Copie App ID e App Secret

### 3. Configurar no .env

```env
KWAI_CLIENT_ID=seu_app_id
KWAI_CLIENT_SECRET=seu_app_secret
KWAI_REDIRECT_URI=https://seudominio.com/api/auth/kwai/callback
```

### 4. Implementar OAuth Flow

Similar ao TikTok:

1. Acessar `/api/auth/kwai`
2. Autorizar
3. Token salvo automaticamente

---

## 💳 Pagar.me (PIX)

### 1. Criar Conta

1. Acesse [Pagar.me](https://pagar.me/)
2. Crie uma conta de merchant
3. Complete o processo de verificação KYC

### 2. Obter Chaves de API

1. No dashboard > Configurações > API Keys
2. Copie:
   - API Key de produção
   - Encryption Key
3. Configure o webhook secret

### 3. Configurar no .env

```env
PAGARME_API_KEY=ak_live_seu_api_key
PAGARME_ENCRYPTION_KEY=ek_live_seu_encryption_key
PAGARME_WEBHOOK_SECRET=seu_webhook_secret
```

### 4. Configurar Webhook

No dashboard do Pagar.me:

URL: `https://seudominio.com/withdrawals/webhooks/pagarme`

Eventos:
- `transfer.paid`
- `transfer.failed`

### 5. Habilitar PIX

1. No dashboard > Meios de Pagamento
2. Ative o PIX
3. Configure conta de destino para recebimentos

---

## 🔒 IPQualityScore

### 1. Criar Conta

1. Acesse [IPQualityScore](https://www.ipqualityscore.com/)
2. Crie uma conta gratuita (ou paga para mais requests)

### 2. Obter API Key

1. No dashboard
2. Copie sua API key

### 3. Configurar no .env

```env
IPQUALITYSCORE_API_KEY=sua_api_key
```

### Uso

O sistema usa automaticamente para:
- Detectar VPN/Proxy
- Calcular fraud score
- Validar IPs suspeitos

---

## ☁️ AWS Services

### 1. S3 Bucket

```bash
aws s3 mb s3://video-saas-clips
aws s3api put-bucket-acl --bucket video-saas-clips --acl public-read
```

### 2. CloudFront

Criar distribuição:

```bash
aws cloudfront create-distribution \
  --origin-domain-name video-saas-clips.s3.amazonaws.com \
  --default-root-object index.html
```

### 3. RDS PostgreSQL

```bash
aws rds create-db-instance \
  --db-instance-identifier video-saas-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username postgres \
  --master-user-password SEU_PASSWORD \
  --allocated-storage 20
```

### 4. Configurar no .env

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
S3_BUCKET=video-saas-clips
CLOUDFRONT_DOMAIN=d1234567890.cloudfront.net
```

---

## 🔐 Segredos e Senhas

### Gerar JWT Secret

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Gerar Fingerprint Secret

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Configurar no .env

```env
JWT_SECRET=seu_jwt_secret_gerado
FINGERPRINT_SECRET=seu_fingerprint_secret_gerado
```

---

## ✅ Checklist de Configuração

Antes de ir para produção, verifique:

- [ ] Google Ad Manager configurado e testado
- [ ] Meta Audience Network configurado
- [ ] TikTok OAuth funcionando
- [ ] Kwai OAuth funcionando
- [ ] Pagar.me com PIX habilitado
- [ ] Webhooks configurados e testados
- [ ] IPQualityScore ativo
- [ ] AWS S3 + CloudFront funcionando
- [ ] RDS PostgreSQL provisionado
- [ ] Todos os secrets configurados
- [ ] SSL/TLS configurado no domínio
- [ ] Testes de integração passando
- [ ] Monitoramento configurado
- [ ] Backup automático ativo

---

## 🧪 Ambiente de Testes

Todas as redes possuem ambiente de sandbox/teste:

- **Pagar.me**: Use API keys de teste (começam com `ak_test_`)
- **Google Ad Manager**: Use network de teste
- **Meta**: Use modo de desenvolvimento do app
- **TikTok/Kwai**: Use apps em modo sandbox

**Configure variáveis separadas para teste:**

```env
NODE_ENV=development
# Use chaves de teste aqui
```

---

## 📞 Suporte das Plataformas

- **Google Ad Manager**: [Support](https://support.google.com/admanager)
- **Meta**: [Business Help Center](https://www.facebook.com/business/help)
- **TikTok**: [Developer Support](https://developers.tiktok.com/support/)
- **Kwai**: [Developer Docs](https://developers.kuaishou.com/docs)
- **Pagar.me**: [Suporte](https://suporte.pagar.me/)
- **IPQualityScore**: [Support](https://www.ipqualityscore.com/contact-us)
- **AWS**: [Support Center](https://console.aws.amazon.com/support/)

---

## ⚠️ Importantes

1. **Nunca commite** as chaves de API no repositório
2. **Use .env** apenas localmente
3. **Em produção** use variáveis de ambiente do servidor
4. **Rotacione** as chaves periodicamente
5. **Monitore** os webhooks constantemente
6. **Teste** em sandbox antes de produção
7. **Mantenha** backup das configurações
