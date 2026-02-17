# Security Best Practices

## 🔒 Visão Geral

Este documento lista as melhores práticas de segurança implementadas e recomendações adicionais.

## ✅ Implementadas no Sistema

### 1. Autenticação

- ✅ JWT com expiração de 7 dias
- ✅ Passwords hasheados com bcrypt (10 rounds)
- ✅ Refresh token para renovação
- ✅ Tokens armazenados de forma segura

### 2. Autorização

- ✅ Guards do NestJS para proteger rotas
- ✅ Validação de permissões em cada endpoint
- ✅ Separation of concerns (Admin único)

### 3. Validação de Input

- ✅ Class-validator para DTOs
- ✅ Sanitização de inputs
- ✅ Validação de tipos com TypeScript
- ✅ Limites de tamanho de request

### 4. Proteção contra Fraude

- ✅ Device fingerprinting
- ✅ IP validation via IPQualityScore
- ✅ Detecção de VPN/Proxy/Tor
- ✅ Rate limiting por fingerprint
- ✅ Validação de impression_id único
- ✅ Fraud score por transação

### 5. Webhooks Seguros

- ✅ HMAC SHA-256 signature validation
- ✅ Timing-safe comparison
- ✅ Idempotência baseada em ID
- ✅ Raw body parsing para verificação

### 6. Banco de Dados

- ✅ Prepared statements (Prisma)
- ✅ Índices otimizados
- ✅ Audit logs imutáveis
- ✅ Cascade delete configurado

### 7. Logs e Auditoria

- ✅ Audit logs de todas ações sensíveis
- ✅ Fraud logs detalhados
- ✅ Timestamp em todas tabelas
- ✅ IP address logging

## 🔧 Recomendações Adicionais

### 1. HTTPS Obrigatório

```nginx
server {
    listen 80;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # ...
}
```

### 2. Headers de Segurança

```typescript
// backend/src/main.ts
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
```

### 3. Rate Limiting Avançado

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // limite de requests
  message: 'Muitas requisições deste IP',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
```

### 4. CORS Restritivo

```typescript
app.enableCors({
  origin: [
    'https://yourdomain.com',
    'https://www.yourdomain.com',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

### 5. Secrets Management

**Use AWS Secrets Manager ou similar:**

```typescript
import { SecretsManager } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManager({ region: 'us-east-1' });

async function getSecret(name: string) {
  const response = await client.getSecretValue({
    SecretId: name,
  });
  return JSON.parse(response.SecretString);
}
```

### 6. Database Encryption

```sql
-- Encriptar dados sensíveis
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Exemplo de coluna encriptada
ALTER TABLE "Withdrawal" 
ADD COLUMN pixKeyEncrypted BYTEA;

-- Inserir encriptado
INSERT INTO "Withdrawal" (pixKeyEncrypted) 
VALUES (pgp_sym_encrypt('chave-pix', 'secret-key'));

-- Ler decriptado
SELECT pgp_sym_decrypt(pixKeyEncrypted, 'secret-key') 
FROM "Withdrawal";
```

### 7. Backup Automático

```bash
#!/bin/bash
# scripts/backup-db.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup_$DATE.sql"

pg_dump $DATABASE_URL > /backups/$BACKUP_FILE

# Upload para S3
aws s3 cp /backups/$BACKUP_FILE s3://your-backup-bucket/

# Manter apenas últimos 7 dias
find /backups -type f -mtime +7 -delete
```

**Cron job:**
```bash
0 2 * * * /path/to/backup-db.sh
```

### 8. Monitoring & Alertas

**Sentry para erros:**

```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

**Alertas de fraude:**

```typescript
// Enviar alerta quando fraud score alto
if (fraudScore > 0.9) {
  await sendSlackAlert({
    text: `🚨 Fraude detectada! Score: ${fraudScore}`,
    ip: ipAddress,
    details: fraudData,
  });
}
```

### 9. Rotate Credentials

```bash
# Rotacionar JWT secret a cada 90 dias
NEW_SECRET=$(openssl rand -base64 32)

# Atualizar no ambiente
aws ssm put-parameter \
  --name "/prod/JWT_SECRET" \
  --value "$NEW_SECRET" \
  --overwrite

# Reiniciar aplicação
kubectl rollout restart deployment/backend
```

### 10. DDoS Protection

**Usar CloudFlare:**

1. Configure DNS para apontar para CloudFlare
2. Ative "Under Attack Mode" quando necessário
3. Configure firewall rules
4. Ative Bot Fight Mode

**Ou AWS Shield:**

```terraform
resource "aws_shield_protection" "api" {
  name         = "api-protection"
  resource_arn = aws_lb.main.arn
}
```

## 🧪 Security Testing

### 1. Dependency Scanning

```bash
# Verificar vulnerabilidades
npm audit

# Fix automático
npm audit fix

# Auditoria profunda
npm audit --production
```

### 2. OWASP ZAP

```bash
docker run -t owasp/zap2docker-stable zap-baseline.py \
  -t https://yourdomain.com
```

### 3. SQL Injection Test

Prisma protege automaticamente, mas teste:

```typescript
// Nunca faça isso (exemplo de código vulnerável)
const user = await prisma.$queryRaw(`
  SELECT * FROM users WHERE email = '${email}'
`); // ❌ VULNERÁVEL

// Sempre use (código seguro)
const user = await prisma.user.findUnique({
  where: { email },
}); // ✅ SEGURO
```

## 📋 Security Checklist

Antes de ir para produção:

- [ ] HTTPS configurado com certificado válido
- [ ] Headers de segurança implementados
- [ ] Rate limiting ativo
- [ ] CORS configurado corretamente
- [ ] Secrets em variáveis de ambiente (não hardcoded)
- [ ] Backup automático configurado
- [ ] Monitoring e alertas ativos
- [ ] Logs centralizados
- [ ] Firewall configurado
- [ ] DDoS protection ativo
- [ ] Dependências atualizadas
- [ ] Security audit realizado
- [ ] Testes de penetração executados
- [ ] Documentação de incidentes preparada
- [ ] Plano de resposta a incidentes definido

## 🚨 Incident Response

### Detectou uma vulnerabilidade?

1. **Isole o problema**
   - Desative feature afetada
   - Block IPs maliciosos
   - Revoke tokens comprometidos

2. **Notifique o time**
   - Slack/Discord/Email
   - Documente o incidente
   - Mantenha registro temporal

3. **Corrija**
   - Deploy emergency fix
   - Valide em staging
   - Deploy em produção

4. **Post-mortem**
   - Analise causa raiz
   - Implemente prevenção
   - Atualize documentação

## 📞 Reporting Security Issues

Se você encontrar uma vulnerabilidade de segurança, por favor **NÃO** abra uma issue pública.

Envie um email para: security@yourdomain.com

Inclua:
- Descrição da vulnerabilidade
- Passos para reproduzir
- Impacto potencial
- Sugestões de correção (se tiver)

Responderemos em até 48 horas.

## 📚 Referências

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [NestJS Security](https://docs.nestjs.com/security/helmet)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
