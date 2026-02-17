#!/bin/bash

echo "🚀 Setup da Plataforma Video SaaS"
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Instale Node.js 18+ primeiro."
    exit 1
fi

echo "✅ Node.js $(node -v) encontrado"

# Verificar Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python não encontrado. Instale Python 3.11+ primeiro."
    exit 1
fi

echo "✅ Python $(python3 --version) encontrado"

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker não encontrado. Instale Docker para usar containers."
else
    echo "✅ Docker $(docker --version) encontrado"
fi

# Verificar FFmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "⚠️  FFmpeg não encontrado. Instale FFmpeg para renderização de vídeos."
else
    echo "✅ FFmpeg encontrado"
fi

echo ""
echo "📦 Instalando dependências do backend..."
cd backend
npm install
npx prisma generate
cd ..

echo ""
echo "📦 Instalando dependências do frontend..."
cd frontend
npm install
cd ..

echo ""
echo "📦 Instalando dependências do Python renderer..."
cd python-renderer
python3 -m pip install -r requirements.txt
cd ..

echo ""
echo "✅ Setup concluído!"
echo ""
echo "📝 Próximos passos:"
echo ""
echo "1. Copie env-template.txt para .env e configure as variáveis"
echo "2. Configure o banco de dados:"
echo "   cd backend && npx prisma migrate deploy"
echo "3. Execute o seed:"
echo "   node scripts/seed.js"
echo "4. Inicie os serviços:"
echo "   npm run backend (terminal 1)"
echo "   npm run frontend (terminal 2)"
echo "   npm run renderer (terminal 3)"
echo ""
echo "Ou use Docker Compose:"
echo "   docker-compose -f infrastructure/docker/docker-compose.yml up"
echo ""
echo "📖 Leia INTEGRATION_GUIDE.md para configurar as integrações"
