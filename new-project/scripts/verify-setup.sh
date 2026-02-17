#!/bin/bash

# Script de Verificação Rápida
echo "🔍 Verificando configuração do projeto..."
echo ""

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Verificar package.json do backend
echo "📦 Verificando backend/package.json..."
if [ -f "backend/package.json" ]; then
    if grep -q "@nestjs/core" backend/package.json; then
        echo -e "${GREEN}✓ Backend package.json correto${NC}"
    else
        echo -e "${RED}✗ Backend package.json incorreto${NC}"
        echo "Corrigindo..."
        # Aqui poderia copiar o correto
    fi
else
    echo -e "${RED}✗ backend/package.json não encontrado${NC}"
fi

# Verificar package.json do frontend
echo "📦 Verificando frontend/package.json..."
if [ -f "frontend/package.json" ]; then
    if grep -q "next" frontend/package.json; then
        echo -e "${GREEN}✓ Frontend package.json correto${NC}"
    else
        echo -e "${RED}✗ Frontend package.json incorreto${NC}"
    fi
else
    echo -e "${RED}✗ frontend/package.json não encontrado${NC}"
fi

# Verificar Python requirements
echo "🐍 Verificando python-renderer/requirements.txt..."
if [ -f "python-renderer/requirements.txt" ]; then
    echo -e "${GREEN}✓ Requirements.txt encontrado${NC}"
else
    echo -e "${RED}✗ requirements.txt não encontrado${NC}"
fi

# Verificar .env
echo "🔧 Verificando .env..."
if [ -f ".env" ]; then
    echo -e "${GREEN}✓ .env encontrado${NC}"
else
    echo -e "${YELLOW}⚠ .env não encontrado - crie a partir de env-template.txt${NC}"
fi

# Verificar estrutura de diretórios
echo ""
echo "📁 Verificando estrutura..."
REQUIRED_DIRS=("backend" "frontend" "python-renderer" "infrastructure" "scripts")
for dir in "${REQUIRED_DIRS[@]}"; do
    if [ -d "$dir" ]; then
        echo -e "${GREEN}✓ $dir/${NC}"
    else
        echo -e "${RED}✗ $dir/ não encontrado${NC}"
    fi
done

echo ""
echo "✅ Verificação concluída!"
