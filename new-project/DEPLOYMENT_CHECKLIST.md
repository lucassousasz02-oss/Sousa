# AWS Production Deployment - Checklist

## ✅ Pré-Deploy

### Ferramentas Instaladas
- [ ] AWS CLI instalado e configurado (`aws configure`)
- [ ] Terraform instalado (v1.0+)
- [ ] Docker instalado e rodando
- [ ] Node.js 18+ instalado
- [ ] Git configurado

### Credenciais Preparadas
- [ ] AWS Access Key e Secret Key
- [ ] Google Ad Manager (production keys)
- [ ] Meta Audience Network (production keys)
- [ ] TikTok API credentials
- [ ] Kwai API credentials
- [ ] Pagar.me production API key
- [ ] IPQualityScore API key
- [ ] Domínio registrado

### Verificações Iniciais
- [ ] `.env` criado com todas variáveis de produção
- [ ] Senhas seguras geradas
- [ ] JWT secret gerado (32+ caracteres)
- [ ] Fingerprint secret gerado
- [ ] Repositório Git configurado

## 🏗️ Deploy Infraestrutura

### Terraform (Passo 1)
- [ ] `cd infrastructure/terraform`
- [ ] `terraform init`
- [ ] `terraform plan` revisado
- [ ] `terraform apply` executado
- [ ] Outputs salvos (`terraform output -json > ../../outputs.json`)
- [ ] VPC criada
- [ ] RDS PostgreSQL disponível
- [ ] S3 Bucket criado
- [ ] CloudFront Distribution criada
- [ ] Security Groups configurados

### ECR (Passo 2)
- [ ] Repositórios ECR criados (backend, frontend, renderer)
- [ ] Login no ECR realizado
- [ ] Imagens Docker buildadas
- [ ] Imagens enviadas para ECR

### EC2 (Passo 3)
- [ ] Key pair criado e salvo (.pem file)
- [ ] Instância EC2 lançada (t3.medium mínimo)
- [ ] Security group permite SSH (22), HTTP (80), HTTPS (443)
- [ ] IP público atribuído
- [ ] User data script executado
- [ ] Docker e Docker Compose instalados
- [ ] CloudWatch Agent configurado

## 🗄️ Banco de Dados

### RDS PostgreSQL
- [ ] RDS disponível e acessível
- [ ] Security group permite conexão do EC2
- [ ] Password seguro configurado
- [ ] DATABASE_URL correto no .env
- [ ] Conexão testada (`psql -h <endpoint> -U postgres`)
- [ ] Migrations executadas (`npx prisma migrate deploy`)
- [ ] Seed executado (`node scripts/seed.js`)
- [ ] Admin inicial criado
- [ ] Backup automático habilitado (7 dias)

## 🐳 Aplicação

### Docker no EC2
- [ ] Repositório clonado em `/opt/video-saas/app`
- [ ] `.env` configurado com valores de produção
- [ ] Login no ECR realizado
- [ ] Docker Compose pull executado
- [ ] Containers iniciados (`docker-compose up -d`)
- [ ] Todos serviços rodando (backend, frontend, renderer, postgres, redis)
- [ ] Health checks passando

### Verificações
- [ ] `curl http://localhost:3000/health` retorna 200
- [ ] `curl http://localhost:3001` retorna HTML
- [ ] `curl http://localhost:8000/health` retorna 200
- [ ] WebSocket conectando
- [ ] Redis acessível
- [ ] Logs sem erros críticos

## 🌐 Rede e Domínio

### DNS e SSL
- [ ] Domínio registrado
- [ ] DNS apontado para IP público do EC2 (ou ALB)
- [ ] Registro A criado
- [ ] Registro CNAME www criado
- [ ] Propagação DNS verificada
- [ ] Certificado SSL obtido (Let's Encrypt ou ACM)
- [ ] HTTPS funcionando
- [ ] Redirect HTTP → HTTPS configurado
- [ ] SSL Labs score A ou superior

### Load Balancer (Opcional)
- [ ] Application Load Balancer criado
- [ ] Target groups configurados
- [ ] Listeners HTTPS (443) configurado
- [ ] Health checks configurados
- [ ] SSL certificate attachado

## 🔐 Segurança

### Secrets e Configurações
- [ ] AWS Secrets Manager configurado
- [ ] Secrets de produção armazenados
- [ ] Variáveis de ambiente no EC2 corretas
- [ ] `.env` não commitado no Git
- [ ] Permissões IAM configuradas (EC2, S3, RDS)
- [ ] Security groups restritivos
- [ ] SSH key protegida (chmod 400)

### Firewall e Acesso
- [ ] SSH apenas de IPs confiáveis (ou remover após setup)
- [ ] RDS não é publicamente acessível
- [ ] Redis não é publicamente acessível
- [ ] CORS configurado corretamente
- [ ] Rate limiting ativo
- [ ] Headers de segurança configurados

## 🔌 Integrações

### APIs Externas
- [ ] Google Ad Manager configurado
- [ ] Meta Audience Network configurado
- [ ] Webhooks configurados:
  - [ ] Google: `https://yourdomain.com/ads/webhooks/google`
  - [ ] Meta: `https://yourdomain.com/ads/webhooks/meta`
  - [ ] Pagar.me: `https://yourdomain.com/withdrawals/webhooks/pagarme`
- [ ] Webhook signatures validadas
- [ ] TikTok OAuth funcionando
- [ ] Kwai OAuth funcionando
- [ ] Tokens salvos no banco
- [ ] Refresh token automático testado

### Pagamentos
- [ ] Pagar.me configurado (production keys)
- [ ] PIX habilitado
- [ ] Webhook testado com evento real
- [ ] Transação de teste realizada e aprovada
- [ ] Saque mínimo configurado (R$ 10)

### Antifraude
- [ ] IPQualityScore configurado
- [ ] Device fingerprinting funcionando
- [ ] Rate limiting testado
- [ ] Logs de fraude sendo gerados
- [ ] Alertas configurados para fraudes

## 📊 Monitoramento

### CloudWatch
- [ ] Log groups criados
- [ ] Logs sendo enviados
- [ ] Métricas coletadas (CPU, Memory, Network)
- [ ] Alarmes configurados:
  - [ ] CPU > 80%
  - [ ] Memory > 80%
  - [ ] Disk > 80%
  - [ ] HTTP 5xx errors
  - [ ] RDS connections
- [ ] SNS topic criado
- [ ] Email subscrito para alertas

### Application Monitoring
- [ ] Sentry configurado (opcional)
- [ ] Error tracking funcionando
- [ ] Performance monitoring ativo
- [ ] User feedback capturado

## 🔄 Backup e Disaster Recovery

### Backup Automático
- [ ] RDS automated backups (7 dias)
- [ ] S3 versioning habilitado
- [ ] Lifecycle policy configurada
- [ ] Snapshot manual criado
- [ ] Backup testado (restore test)
- [ ] Plano de disaster recovery documentado

### Procedimentos
- [ ] Rollback procedure documentado
- [ ] Backup schedule definido
- [ ] Retention policy configurada
- [ ] Recovery time objective (RTO) definido
- [ ] Recovery point objective (RPO) definido

## 🧪 Testes de Produção

### Testes Funcionais
- [ ] Login funcionando
- [ ] Criar clipe funcionando
- [ ] Renderização completando
- [ ] Upload S3 funcionando
- [ ] Anúncios sendo exibidos
- [ ] Impressões registradas
- [ ] Receita calculada
- [ ] Publicação TikTok funcionando
- [ ] Publicação Kwai funcionando
- [ ] Saque PIX funcionando
- [ ] WebSocket atualizando em tempo real

### Testes de Carga (Opcional)
- [ ] Load test executado (Apache JMeter / k6)
- [ ] Performance aceitável sob carga
- [ ] Auto-scaling configurado (se necessário)
- [ ] Bottlenecks identificados e resolvidos

## 📚 Documentação

### Atualizada
- [ ] README.md atualizado com URL de produção
- [ ] INTEGRATION_GUIDE.md com endpoints reais
- [ ] API_DOCS.md com URLs de produção
- [ ] Runbook criado para operações
- [ ] Incident response plan documentado
- [ ] Contatos de emergência listados

## 🚀 Go-Live

### Pré-Lançamento
- [ ] Health check completo passou (`node scripts/health-check-prod.js`)
- [ ] Smoke tests executados
- [ ] Performance baseline estabelecida
- [ ] Team treinado
- [ ] Plano de comunicação preparado

### Lançamento
- [ ] DNS switch executado
- [ ] Propagação verificada
- [ ] Tráfego monitorado
- [ ] Erros monitorados
- [ ] Performance monitorada
- [ ] Usuários conseguindo acessar

### Pós-Lançamento
- [ ] Monitoramento ativo (24h críticas)
- [ ] Logs revisados
- [ ] Métricas revisadas
- [ ] Incidentes documentados
- [ ] Post-mortem realizado (se necessário)

## 📞 Contatos de Emergência

- [ ] Lista de contatos atualizada
- [ ] On-call schedule definido
- [ ] Escalation path documentado
- [ ] Slack/Discord channel criado
- [ ] Email groups configurados

## ✅ Sign-Off Final

- [ ] Tech lead aprovou
- [ ] Security review passou
- [ ] Performance review passou
- [ ] Custo dentro do budget
- [ ] Stakeholders notificados

---

## 🎉 Deploy Completo!

**Data:** __________
**Deployed by:** __________
**Production URL:** __________
**Version:** __________

**Próximos Passos:**
1. Monitorar por 48h
2. Coletar feedback inicial
3. Ajustar configurações conforme necessário
4. Planejar próximas releases

---

**Documentação de Referência:**
- Deploy Guide: `AWS_DEPLOYMENT.md`
- Quick Start: `QUICK_DEPLOY.md`
- Troubleshooting: `TROUBLESHOOTING.md`
- Security: `SECURITY.md`
