# 🔧 Guia de Solução de Problemas de Deploy

## Problema: Package.json Incorreto

Se você está vendo um `package.json` muito simples como:

```json
{
  "name": "backend",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  }
}
```

**Isso está ERRADO!** O projeto usa NestJS, não um servidor simples.

### Solução:

```powershell
# 1. Verificar se está no diretório correto
cd C:\Users\la048\OneDrive\Documentos\new-project

# 2. Executar script de verificação
node scripts/verify-setup.js

# 3. Se houver problemas, o script indicará
```

---

## ✅ Package.json CORRETO do Backend

O arquivo `backend/package.json` deve conter:

```json
{
  "name": "backend",
  "version": "1.0.0",
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "migrate": "prisma migrate deploy",
    "migrate:dev": "prisma migrate dev",
    "generate": "prisma generate"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    // ... outras dependências NestJS
  }
}
```

---

## 🔍 Verificação Rápida

### Executar Verificação Completa:

```powershell
# Windows PowerShell
node scripts/verify-setup.js
```

**O que será verificado:**
- ✅ Package.json do backend (NestJS)
- ✅ Package.json do frontend (Next.js)
- ✅ Requirements.txt do Python
- ✅ Estrutura de diretórios
- ✅ Arquivos de deploy
- ✅ Configurações Railway/Render/Heroku

---

## 🚀 Deploy por Plataforma

### Railway (Recomendado)

```powershell
# 1. Verificar setup
node scripts/verify-setup.js

# 2. Se tudo OK, fazer deploy
node scripts/deploy-railway.js
```

**Arquivos necessários (já criados):**
- ✅ `backend/railway.toml`
- ✅ `frontend/railway.toml`
- ✅ `python-renderer/railway.toml`

### Render

```powershell
# Arquivo necessário (já criado):
# render.yaml na raiz do projeto
```

**Deploy via website:**
1. Acesse: https://render.com
2. New → Web Service
3. Connect GitHub repo
4. Render detecta automaticamente o `render.yaml`

### Heroku

```powershell
# Arquivo necessário (já criado):
# app.json na raiz do projeto
```

**Deploy:**
```powershell
heroku create video-saas-app
git push heroku main
```

---

## 🐛 Problemas Comuns e Soluções

### 1. "Module not found"

**Problema:** Dependências não instaladas

**Solução:**
```powershell
# Backend
cd backend
Remove-Item node_modules -Recurse -Force
npm install

# Frontend
cd ../frontend
Remove-Item node_modules -Recurse -Force
npm install

# Python
cd ../python-renderer
pip install -r requirements.txt
```

### 2. "Cannot find @nestjs/core"

**Problema:** Package.json incorreto ou corrompido

**Solução:**
```powershell
cd backend

# Reinstalar dependências
Remove-Item package-lock.json
Remove-Item node_modules -Recurse -Force
npm install
```

### 3. "Prisma Client not found"

**Problema:** Prisma não foi gerado

**Solução:**
```powershell
cd backend
npx prisma generate
```

### 4. "Database connection failed"

**Problema:** DATABASE_URL incorreta ou banco não disponível

**Solução:**
```powershell
# Verificar .env
notepad .env

# Testar conexão (se PostgreSQL local)
psql -U postgres -d video_saas_prod

# Se usando Railway/Render, verificar variável DATABASE_URL no dashboard
```

### 5. "Port already in use"

**Problema:** Porta 3000/3001 ocupada

**Solução:**
```powershell
# Verificar processos
netstat -ano | findstr :3000

# Matar processo
taskkill /PID [numero_do_pid] /F
```

### 6. "Build failed on Railway"

**Problema:** Arquivo railway.toml ausente ou incorreto

**Solução:**
```powershell
# Verificar se arquivos existem
Test-Path backend/railway.toml
Test-Path frontend/railway.toml
Test-Path python-renderer/railway.toml

# Se não existem, o script verify-setup.js os criou
git add .
git commit -m "Add Railway config"
git push
```

### 7. "Python module not found"

**Problema:** Requirements não instalados

**Solução:**
```powershell
cd python-renderer
pip install --upgrade pip
pip install -r requirements.txt
```

### 8. "FFmpeg not found"

**Problema:** FFmpeg não instalado (necessário para renderização)

**Solução Windows:**
```powershell
# Download: https://ffmpeg.org/download.html
# Extrair e adicionar ao PATH

# Ou usar chocolatey:
choco install ffmpeg
```

---

## 📋 Checklist de Pré-Deploy

Execute antes de fazer deploy:

```powershell
# 1. Verificar estrutura
node scripts/verify-setup.js

# 2. Verificar .env
Test-Path .env

# 3. Verificar Git
git status

# 4. Commit tudo
git add .
git commit -m "Ready for deploy"

# 5. Push para GitHub (se usar Railway/Render)
git push origin main
```

---

## 🆘 Ainda com Problemas?

### Debug Completo:

```powershell
# 1. Verificar versões
node --version  # Deve ser 18+
npm --version
python --version  # Deve ser 3.11+

# 2. Verificar estrutura
tree /F /A

# 3. Verificar package.json
Get-Content backend/package.json
Get-Content frontend/package.json

# 4. Verificar logs
# Se rodando localmente:
# Terminal 1: cd backend; npm run start:dev
# Terminal 2: cd frontend; npm run dev
# Terminal 3: cd python-renderer; python -m uvicorn src.main:app --reload

# Ver erros nos terminais
```

### Logs de Deploy (Railway):

```powershell
railway logs
```

### Logs de Deploy (Render):

Ver no dashboard: https://dashboard.render.com → Seu serviço → Logs

---

## 📞 Recursos Úteis

- **Documentação NestJS:** https://docs.nestjs.com/
- **Documentação Next.js:** https://nextjs.org/docs
- **Railway Docs:** https://docs.railway.app/
- **Render Docs:** https://render.com/docs
- **Prisma Docs:** https://www.prisma.io/docs

---

## ✅ Comando Único para Verificar Tudo

```powershell
# Execute este comando para diagnóstico completo
node scripts/verify-setup.js
```

**Saída esperada:**
```
✓ Backend package.json correto
✓ Frontend package.json correto
✓ requirements.txt encontrado
✓ .env encontrado
✓ backend/
✓ frontend/
✓ python-renderer/
✓ infrastructure/
✓ scripts/
✓ backend/railway.toml
✓ frontend/railway.toml
✓ python-renderer/railway.toml
✓ render.yaml
✓ app.json

✅ Tudo pronto para deploy!
```

Se ver isso, pode fazer deploy com confiança! 🚀
