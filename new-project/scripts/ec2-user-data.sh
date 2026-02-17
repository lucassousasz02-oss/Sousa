#!/bin/bash

# EC2 User Data Script
# Este script é executado automaticamente quando a instância EC2 é iniciada

set -e

echo "🚀 Iniciando configuração do EC2 para Video SaaS..."

# Atualizar sistema
yum update -y

# Instalar Docker
amazon-linux-extras install docker -y
service docker start
usermod -a -G docker ec2-user
chkconfig docker on

# Instalar Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose

# Instalar Git
yum install -y git

# Instalar Node.js 18
curl -sL https://rpm.nodesource.com/setup_18.x | bash -
yum install -y nodejs

# Instalar Python 3.11
yum install -y python3.11 python3.11-pip

# Instalar FFmpeg
yum install -y https://dl.fedoraproject.org/pub/epel/epel-release-latest-7.noarch.rpm
yum install -y ffmpeg

# Instalar AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
./aws/install
rm -rf awscliv2.zip aws

# Configurar CloudWatch Logs Agent
yum install -y amazon-cloudwatch-agent

cat > /opt/aws/amazon-cloudwatch-agent/etc/config.json << 'EOF'
{
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/video-saas/backend.log",
            "log_group_name": "/aws/video-saas/backend",
            "log_stream_name": "{instance_id}"
          },
          {
            "file_path": "/var/log/video-saas/frontend.log",
            "log_group_name": "/aws/video-saas/frontend",
            "log_stream_name": "{instance_id}"
          },
          {
            "file_path": "/var/log/video-saas/renderer.log",
            "log_group_name": "/aws/video-saas/renderer",
            "log_stream_name": "{instance_id}"
          }
        ]
      }
    }
  }
}
EOF

# Iniciar CloudWatch Agent
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config \
  -m ec2 \
  -s \
  -c file:/opt/aws/amazon-cloudwatch-agent/etc/config.json

# Criar diretórios
mkdir -p /opt/video-saas
mkdir -p /var/log/video-saas

# Configurar permissões
chown -R ec2-user:ec2-user /opt/video-saas
chown -R ec2-user:ec2-user /var/log/video-saas

# Criar script de inicialização
cat > /opt/video-saas/start.sh << 'EOF'
#!/bin/bash
cd /opt/video-saas/app
docker-compose -f infrastructure/docker/docker-compose.yml up -d
EOF

chmod +x /opt/video-saas/start.sh

# Configurar cron para iniciar na reinicialização
echo "@reboot /opt/video-saas/start.sh" | crontab -u ec2-user -

# Criar arquivo de instruções para o administrador
cat > /home/ec2-user/SETUP_INSTRUCTIONS.txt << 'EOF'
╔═══════════════════════════════════════════════════════════════╗
║  Video SaaS - Instruções de Configuração Final               ║
╚═══════════════════════════════════════════════════════════════╝

1. Clonar o repositório:
   cd /opt/video-saas
   git clone https://github.com/seu-usuario/video-saas.git app
   cd app

2. Configurar variáveis de ambiente:
   cp env-template.txt .env
   nano .env
   
   Configure todas as variáveis obrigatórias:
   - DATABASE_URL (usar RDS endpoint)
   - REDIS_URL
   - AWS credentials
   - API keys das integrações

3. Fazer login no ECR:
   aws ecr get-login-password --region us-east-1 | \
     docker login --username AWS --password-stdin \
     123456789012.dkr.ecr.us-east-1.amazonaws.com

4. Executar migrations:
   cd backend
   npx prisma migrate deploy
   npx prisma generate
   node ../scripts/seed.js
   cd ..

5. Iniciar aplicação:
   docker-compose -f infrastructure/docker/docker-compose.yml up -d

6. Verificar status:
   docker-compose ps
   docker-compose logs -f

7. Health check:
   curl http://localhost:3000/health
   curl http://localhost:3001
   curl http://localhost:8000/health

8. Configurar Nginx (se não estiver usando ALB):
   sudo amazon-linux-extras install nginx1
   sudo cp infrastructure/nginx/nginx.conf /etc/nginx/nginx.conf
   sudo systemctl start nginx
   sudo systemctl enable nginx

9. Configurar SSL com Let's Encrypt:
   sudo yum install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

10. Configurar webhooks nas APIs externas:
    - Google Ad Manager: https://yourdomain.com/ads/webhooks/google
    - Meta: https://yourdomain.com/ads/webhooks/meta
    - Pagar.me: https://yourdomain.com/withdrawals/webhooks/pagarme

═══════════════════════════════════════════════════════════════

Comandos úteis:

Ver logs:          docker-compose logs -f [service]
Reiniciar:         docker-compose restart
Parar:             docker-compose down
Rebuild:           docker-compose up -d --build
Status:            docker-compose ps

Monitoramento:
- CloudWatch Logs: /aws/video-saas/*
- CloudWatch Metrics: EC2, RDS
- Application logs: /var/log/video-saas/

═══════════════════════════════════════════════════════════════
EOF

chown ec2-user:ec2-user /home/ec2-user/SETUP_INSTRUCTIONS.txt

echo "✅ EC2 User Data script concluído!"
echo "📋 Veja instruções em: /home/ec2-user/SETUP_INSTRUCTIONS.txt"
