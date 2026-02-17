# Troubleshooting Guide

## Problemas Comuns e Soluções

### 🔴 Backend não inicia

#### Erro: "Cannot connect to database"

**Causa**: PostgreSQL não está rodando ou credenciais incorretas

**Solução**:
```bash
# Verificar se PostgreSQL está rodando
docker ps | grep postgres

# Ou se estiver instalado localmente
sudo service postgresql status

# Testar conexão
psql -h localhost -U postgres -d video_saas_prod
```

#### Erro: "Redis connection refused"

**Causa**: Redis não está rodando

**Solução**:
```bash
# Verificar Redis
docker ps | grep redis

# Ou localmente
redis-cli ping

# Deve retornar PONG
```

---

### 🟡 Renderização de vídeos falha

#### Erro: "FFmpeg not found"

**Causa**: FFmpeg não está instalado

**Solução**:
```bash
# Ubuntu/Debian
sudo apt-get install ffmpeg

# macOS
brew install ffmpeg

# Windows
# Baixe de https://ffmpeg.org/download.html
# Adicione ao PATH
```

#### Erro: "Python module not found"

**Causa**: Dependências Python não instaladas

**Solução**:
```bash
cd python-renderer
pip install -r requirements.txt
```

---

### 🟠 Anúncios não aparecem

#### Problema: Header bidding retorna vazio

**Verificações**:

1. Chaves de API corretas?
```bash
# Testar Google Ad Manager
curl -H "Authorization: Bearer $GOOGLE_TOKEN" \
  https://admanager.googleapis.com/v1/networks

# Testar Meta
curl -X GET \
  "https://graph.facebook.com/v18.0/$META_APP_ID?access_token=$META_SECRET"
```

2. Rede está aprovada?
- Google: Verifique status no Ad Manager
- Meta: App precisa estar aprovado

3. Placement IDs configurados?

---

### 🔵 Publicação no TikTok/Kwai falha

#### Erro: "401 Unauthorized"

**Causa**: Token expirado ou inválido

**Solução**:
```sql
-- Verificar tokens no banco
SELECT platform, expiresAt FROM "SocialPlatformToken";

-- Se expirado, delete e refaça OAuth
DELETE FROM "SocialPlatformToken" WHERE platform = 'tiktok';
```

Depois acesse: `/api/auth/tiktok` para reconectar

#### Erro: "Video format not supported"

**Causa**: Formato de vídeo incompatível

**Solução**:
- TikTok aceita: MP4, MOV, WebM
- Resolução recomendada: 1080x1920 (9:16)
- Duração: 3-60 segundos
- Codec: H.264

---

### 💳 Saque PIX não processa

#### Erro: "Insufficient balance"

**Verificação**:
```bash
# Via API
curl http://localhost:3000/withdrawals/balance

# Via banco
SELECT 
  SUM(revenue) as total_revenue,
  (SELECT SUM(amount) FROM "Withdrawal" WHERE status = 'paid') as withdrawn
FROM "AdEvent" 
WHERE validated = true;
```

#### Webhook não chega

**Verificações**:

1. URL pública acessível?
```bash
curl -X POST https://seudominio.com/withdrawals/webhooks/pagarme \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

2. Webhook configurado no Pagar.me?
- Dashboard > Webhooks > Verificar URL

3. Assinatura válida?
- Verifique logs do servidor

---

### 🚨 Sistema Antifraude bloqueia legítimo

#### Muitos falsos positivos

**Ajustes**:

```typescript
// backend/src/modules/fraud/fraud.service.ts

// Aumentar threshold
const fraudScore = checks.reduce(...) / checks.length;
const isFraud = fraudScore > 0.85; // Era 0.7

// Reduzir rate limit
if (recentImpressions > 10) { // Era 5
  // ...
}
```

---

### 🔗 WebSocket não conecta

#### Erro: "WebSocket connection failed"

**Verificações**:

1. URL correta no frontend?
```typescript
// frontend/src/hooks/useWebSocket.ts
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3000'
```

2. CORS configurado?
```typescript
// backend/src/main.ts
app.enableCors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
});
```

3. Firewall bloqueando?
```bash
# Testar porta
nc -zv localhost 3000
```

---

### 📊 Dashboard não atualiza

#### Dados desatualizados

**Soluções**:

1. Force atualização das métricas:
```bash
# Via API
curl -X POST http://localhost:3000/admin/metrics/refresh

# Via banco
UPDATE "AdminMetrics" 
SET "updatedAt" = NOW()
WHERE id = 'main';
```

2. Limpar cache do Redis:
```bash
redis-cli FLUSHALL
```

---

### 🐳 Docker Compose problemas

#### Erro: "Port already in use"

**Solução**:
```bash
# Verificar o que está usando a porta
lsof -i :3000
# ou no Windows
netstat -ano | findstr :3000

# Matar processo
kill -9 PID
```

#### Erro: "No space left on device"

**Solução**:
```bash
# Limpar containers antigos
docker system prune -a

# Limpar volumes
docker volume prune
```

---

### 🗄️ Migrações do Prisma

#### Erro: "Migration failed"

**Soluções**:

1. Reset database (⚠️ apaga dados):
```bash
cd backend
npx prisma migrate reset
```

2. Forçar schema:
```bash
npx prisma db push
```

3. Gerar apenas o client:
```bash
npx prisma generate
```

---

### ⚡ Performance Issues

#### Backend lento

**Verificações**:

1. Índices no banco?
```sql
-- Verificar índices
SELECT tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public';
```

2. Queries N+1?
- Use `.include()` do Prisma para eager loading

3. Redis funcionando?
```bash
redis-cli INFO stats
```

#### Renderização lenta

**Otimizações**:

1. Usar preset mais rápido:
```python
# python-renderer/src/services/video_renderer.py
video.write_videofile(
    output_path,
    preset='ultrafast',  # Era 'medium'
    threads=8  # Era 4
)
```

2. Menor resolução:
```python
background = ColorClip(
    size=(720, 1280),  # Era 1080x1920
    # ...
)
```

---

### 🔍 Debug Avançado

#### Habilitar logs detalhados

```env
LOG_LEVEL=debug
NODE_ENV=development
```

#### Ver logs em tempo real

```bash
# Backend
docker logs -f video-saas-backend

# Renderer
docker logs -f video-saas-renderer

# Postgres
docker logs -f video-saas-postgres
```

#### Monitorar filas

```bash
# Redis CLI
redis-cli
> KEYS bull:clips:*
> HGETALL bull:clips:active
```

---

### 📞 Ainda precisa de ajuda?

1. Verifique os logs do servidor
2. Consulte documentação das APIs externas
3. Teste em ambiente isolado
4. Entre em contato com suporte

---

### 🛠️ Ferramentas Úteis

**Teste de APIs**:
- [Postman](https://www.postman.com/)
- [Insomnia](https://insomnia.rest/)

**Monitoramento**:
- [Sentry](https://sentry.io/) - Erros
- [DataDog](https://www.datadoghq.com/) - Métricas
- [LogRocket](https://logrocket.com/) - Frontend

**Banco de Dados**:
- [pgAdmin](https://www.pgadmin.org/)
- [DBeaver](https://dbeaver.io/)

**Redis**:
- [RedisInsight](https://redis.com/redis-enterprise/redis-insight/)
