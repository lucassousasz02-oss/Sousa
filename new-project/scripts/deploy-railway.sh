#!/bin/bash

echo "🚀 Deploy Automático - Railway"
echo ""

# Verificar se Railway CLI está instalado
if ! command -v railway &> /dev/null; then
    echo "📦 Instalando Railway CLI..."
    npm install -g @railway/cli
fi

# Login (abre navegador)
echo "🔐 Fazendo login no Railway..."
railway login

# Criar novo projeto
echo "📁 Criando projeto..."
railway init

# Link projeto
railway link

# Adicionar PostgreSQL
echo "🗄️  Adicionando PostgreSQL..."
railway add --plugin postgresql

# Adicionar Redis
echo "⚡ Adicionando Redis..."
railway add --plugin redis

# Fazer upload das variáveis de ambiente
echo "🔧 Configurando variáveis..."
railway variables set NODE_ENV=production
railway variables set JWT_SECRET=$(openssl rand -hex 32)

# Deploy!
echo "🚀 Fazendo deploy..."
railway up

# Executar migrations
echo "📊 Executando migrations..."
railway run npx prisma migrate deploy
railway run node scripts/seed.js

# Obter URL
URL=$(railway status --json | jq -r '.url')

echo ""
echo "✅ Deploy concluído!"
echo ""
echo "🌐 Sua aplicação está rodando em:"
echo "   $URL"
echo ""
echo "📧 Login padrão:"
echo "   Email: admin@example.com"
echo "   Senha: admin123"
echo ""
