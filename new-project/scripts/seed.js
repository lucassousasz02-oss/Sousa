const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Criando admin inicial...');

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.admin.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      password: hashedPassword,
    },
  });

  console.log('Admin criado:', admin.email);

  console.log('Criando AdminMetrics inicial...');

  await prisma.adminMetrics.upsert({
    where: { id: 'main' },
    update: {},
    create: {
      id: 'main',
      totalClips: 0,
      totalRevenueReal: 0,
      availableBalanceReal: 0,
      totalWithdrawnReal: 0,
      avgRevenuePerClip: 0,
      avgEcpm: 0,
      totalImpressionsValid: 0,
      totalImpressionsFraud: 0,
    },
  });

  console.log('Seed concluído!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
