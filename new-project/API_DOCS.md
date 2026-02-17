# API Documentation

## Base URL

```
Production: https://api.yourdomain.com
Development: http://localhost:3000
```

## Authentication

Todas as rotas (exceto login) requerem token JWT no header:

```
Authorization: Bearer <token>
```

---

## 🔐 Admin

### POST /admin/login

Login do administrador

**Request:**
```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "admin": {
    "id": "uuid",
    "email": "admin@example.com"
  }
}
```

### GET /admin/profile

Obter perfil do admin autenticado

**Response:**
```json
{
  "id": "uuid",
  "email": "admin@example.com"
}
```

### GET /admin/metrics

Obter métricas gerais

**Response:**
```json
{
  "totalClips": 150,
  "totalRevenueReal": 1234.56,
  "availableBalanceReal": 890.12,
  "totalWithdrawnReal": 344.44,
  "avgRevenuePerClip": 8.23,
  "avgEcpm": 5.67,
  "totalImpressionsValid": 25000,
  "totalImpressionsFraud": 150
}
```

---

## 🎬 Clips

### POST /clips

Criar novo clipe

**Request:**
```json
{
  "script": "Texto do vídeo aqui",
  "duration": 15,
  "style": "minimal",
  "title": "Meu vídeo incrível"
}
```

**Response:**
```json
{
  "id": "uuid",
  "status": "queued",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

### GET /clips

Listar todos os clipes

**Query params:**
- `limit` (opcional): Número máximo de resultados (padrão: 50)
- `offset` (opcional): Paginação

**Response:**
```json
[
  {
    "id": "uuid",
    "status": "published",
    "videoUrl": "https://cdn.example.com/video.mp4",
    "tiktokUrl": "https://tiktok.com/@user/video/123",
    "kwaiUrl": "https://kwai.com/@user/video/456",
    "impressionsConfirmed": 1234,
    "totalRevenueConfirmed": 45.67,
    "ecpmReal": 6.78,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /clips/:id

Obter detalhes de um clipe específico

**Response:**
```json
{
  "id": "uuid",
  "status": "published",
  "videoUrl": "https://cdn.example.com/video.mp4",
  "tiktokUrl": "https://tiktok.com/@user/video/123",
  "kwaiUrl": "https://kwai.com/@user/video/456",
  "impressionsConfirmed": 1234,
  "totalRevenueConfirmed": 45.67,
  "ecpmReal": 6.78,
  "fraudScore": 0.12,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "adEvents": [
    {
      "id": "uuid",
      "network": "google",
      "revenue": 0.05,
      "timestamp": "2024-01-01T00:01:00.000Z",
      "validated": true
    }
  ]
}
```

### GET /clips/stats/overview

Obter estatísticas gerais dos clipes

**Response:**
```json
{
  "totalClips": 150,
  "completedClips": 142,
  "totalRevenue": 1234.56,
  "totalImpressions": 25000,
  "avgRevenuePerClip": 8.23,
  "avgEcpm": 5.67,
  "totalWithdrawn": 344.44,
  "availableBalance": 890.12
}
```

---

## 💰 Ads

### POST /ads/request-ad

Requisitar anúncio (header bidding)

**Request:**
```json
{
  "clipId": "uuid",
  "context": {
    "country": "BR",
    "device": "mobile"
  }
}
```

**Response:**
```json
{
  "network": "google",
  "adUnit": "ca-pub-1234567890",
  "impressionId": "gam_1234567890_abc123",
  "estimatedCpm": 7.50
}
```

### POST /ads/impression

Registrar impressão de anúncio

**Request:**
```json
{
  "clipId": "uuid",
  "impressionId": "gam_1234567890_abc123",
  "network": "google",
  "revenue": 0.0075,
  "country": "BR",
  "device": "mobile"
}
```

**Response:**
```json
{
  "success": true,
  "eventId": "uuid"
}
```

### POST /ads/webhooks/google

Webhook do Google Ad Manager (uso interno)

### POST /ads/webhooks/meta

Webhook do Meta Audience Network (uso interno)

---

## 💳 Withdrawals

### POST /withdrawals

Solicitar saque via PIX

**Request:**
```json
{
  "amount": 100.50,
  "pixKey": "12345678900",
  "pixKeyType": "cpf"
}
```

**Response:**
```json
{
  "id": "uuid",
  "amount": 100.50,
  "pixKey": "12345678900",
  "pixKeyType": "cpf",
  "status": "processing",
  "transactionId": "tran_abc123xyz",
  "requestedAt": "2024-01-01T00:00:00.000Z"
}
```

### GET /withdrawals

Listar histórico de saques

**Response:**
```json
[
  {
    "id": "uuid",
    "amount": 100.50,
    "pixKey": "12345678900",
    "pixKeyType": "cpf",
    "status": "paid",
    "requestedAt": "2024-01-01T00:00:00.000Z",
    "paidAt": "2024-01-01T00:05:00.000Z",
    "transactionIdReal": "tran_abc123xyz"
  }
]
```

### GET /withdrawals/balance

Obter saldo disponível para saque

**Response:**
```json
{
  "totalRevenue": 1234.56,
  "totalWithdrawn": 344.44,
  "available": 890.12
}
```

### POST /withdrawals/webhooks/pagarme

Webhook do Pagar.me (uso interno)

---

## 🔌 WebSocket Events

Conecte-se em `ws://localhost:3000` (ou sua URL de produção)

### Server -> Client

#### `clip:update`

Emitido quando um clipe muda de status

```json
{
  "clipId": "uuid",
  "status": "published",
  "videoUrl": "https://cdn.example.com/video.mp4"
}
```

#### `revenue:update`

Emitido quando receita é confirmada

```json
{
  "clipId": "uuid",
  "totalRevenue": 45.67,
  "totalImpressions": 1234,
  "ecpm": 6.78
}
```

#### `withdrawal:update`

Emitido quando status de saque muda

```json
{
  "withdrawalId": "uuid",
  "status": "paid",
  "paidAt": "2024-01-01T00:05:00.000Z"
}
```

---

## 📊 Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Error Response

```json
{
  "statusCode": 400,
  "message": "Descrição do erro",
  "error": "Bad Request"
}
```

---

## Rate Limiting

- Requisições: 100/min por IP
- Webhooks: Sem limite (validados por assinatura)

---

## Exemplos com cURL

### Login

```bash
curl -X POST http://localhost:3000/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

### Criar Clipe

```bash
curl -X POST http://localhost:3000/clips \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "script": "Meu vídeo",
    "duration": 15,
    "style": "minimal"
  }'
```

### Solicitar Saque

```bash
curl -X POST http://localhost:3000/withdrawals \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.50,
    "pixKey": "12345678900",
    "pixKeyType": "cpf"
  }'
```
