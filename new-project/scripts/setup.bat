@echo off
echo 🚀 Setup da Plataforma Video SaaS
echo.

REM Verificar Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js não encontrado. Instale Node.js 18+ primeiro.
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ Node.js %NODE_VERSION% encontrado

REM Verificar Python
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Python não encontrado. Instale Python 3.11+ primeiro.
    exit /b 1
)

for /f "tokens=*" %%i in ('python --version') do set PYTHON_VERSION=%%i
echo ✅ %PYTHON_VERSION% encontrado

REM Verificar Docker
where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  Docker não encontrado. Instale Docker para usar containers.
) else (
    for /f "tokens=*" %%i in ('docker --version') do set DOCKER_VERSION=%%i
    echo ✅ %DOCKER_VERSION% encontrado
)

REM Verificar FFmpeg
where ffmpeg >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  FFmpeg não encontrado. Instale FFmpeg para renderização de vídeos.
) else (
    echo ✅ FFmpeg encontrado
)

echo.
echo 📦 Instalando dependências do backend...
cd backend
call npm install
call npx prisma generate
cd ..

echo.
echo 📦 Instalando dependências do frontend...
cd frontend
call npm install
cd ..

echo.
echo 📦 Instalando dependências do Python renderer...
cd python-renderer
python -m pip install -r requirements.txt
cd ..

echo.
echo ✅ Setup concluído!
echo.
echo 📝 Próximos passos:
echo.
echo 1. Copie env-template.txt para .env e configure as variáveis
echo 2. Configure o banco de dados:
echo    cd backend ^&^& npx prisma migrate deploy
echo 3. Execute o seed:
echo    node scripts\seed.js
echo 4. Inicie os serviços:
echo    npm run backend (terminal 1)
echo    npm run frontend (terminal 2)
echo    npm run renderer (terminal 3)
echo.
echo Ou use Docker Compose:
echo    docker-compose -f infrastructure\docker\docker-compose.yml up
echo.
echo 📖 Leia INTEGRATION_GUIDE.md para configurar as integrações
pause
