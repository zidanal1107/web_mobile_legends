import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seeding database...');

  const passwordHash = await bcrypt.hash('Password123!', 12);

  // 1. Seed Users (Admin, Joki, Seller, Customer)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@roadtoimo.local' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@roadtoimo.local',
      phone: '081200000001',
      passwordHash,
      role: 'admin',
    },
  });

  const jokiWorker = await prisma.user.upsert({
    where: { email: 'joki@roadtoimo.local' },
    update: {},
    create: {
      name: 'Pro Player Joki #1',
      email: 'joki@roadtoimo.local',
      phone: '081200000002',
      passwordHash,
      role: 'joki',
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: 'seller@roadtoimo.local' },
    update: {},
    create: {
      name: 'Sultan Akun MLBB',
      email: 'seller@roadtoimo.local',
      phone: '081200000003',
      passwordHash,
      role: 'seller',
    },
  });

  // 2. Seed Game Mobile Legends
  const mlbb = await prisma.game.upsert({
    where: { gameCode: 'mobile-legends' },
    update: {},
    create: {
      gameCode: 'mobile-legends',
      name: 'Mobile Legends: Bang Bang',
      description: 'Top Up Diamond instan, Jasa Joki Rank Mythic, dan Marketplace Akun Rekber.',
      isActive: true,
    },
  });

  // 3. Seed Paket Diamond
  const diamondPackages = [
    { name: 'Weekly Diamond Pass', amount: 220, price: 27500, providerCode: 'ML_WDP', sortOrder: 1 },
    { name: '86 Diamonds (78 + 8 Bonus)', amount: 86, price: 20000, providerCode: 'ML_86', sortOrder: 2 },
    { name: '172 Diamonds (156 + 16 Bonus)', amount: 172, price: 39500, providerCode: 'ML_172', sortOrder: 3 },
    { name: '257 Diamonds (234 + 23 Bonus)', amount: 257, price: 59000, providerCode: 'ML_257', sortOrder: 4 },
    { name: '706 Diamonds (625 + 81 Bonus)', amount: 706, price: 158000, providerCode: 'ML_706', sortOrder: 5 },
  ];

  for (const pkg of diamondPackages) {
    const exists = await prisma.diamondPackage.findFirst({
      where: { gameId: mlbb.id, providerCode: pkg.providerCode },
    });
    if (!exists) {
      await prisma.diamondPackage.create({
        data: { gameId: mlbb.id, ...pkg, isActive: true },
      });
    }
  }

  // 4. Seed Paket Joki
  const jokiPackages = [
    {
      name: 'Paket Epic ke Legend (Per Bintang)',
      description: 'Proses cepat, winrate terjaga, gratis request 3 hero.',
      rankFrom: 'Epic',
      rankTo: 'Legend',
      price: 7000,
      sortOrder: 1,
    },
    {
      name: 'Paket Legend ke Mythic Grading',
      description: 'Dikerjakan tim eks-Immortal, garansi winrate tinggi.',
      rankFrom: 'Legend',
      rankTo: 'Mythic',
      price: 12000,
      sortOrder: 2,
    },
    {
      name: 'Paket Mythic ke Mythical Honor (25 Bintang)',
      description: 'Push bintang cepat dengan squad penjoki profesional.',
      rankFrom: 'Mythic',
      rankTo: 'Mythical Honor',
      price: 250000,
      sortOrder: 3,
    },
  ];

  for (const pkg of jokiPackages) {
    const exists = await prisma.jokiPackage.findFirst({
      where: { gameId: mlbb.id, name: pkg.name },
    });
    if (!exists) {
      await prisma.jokiPackage.create({
        data: { gameId: mlbb.id, ...pkg, isActive: true },
      });
    }
  }

  // 5. Seed Metode Pembayaran
  const paymentMethods = [
    { code: 'QRIS', name: 'QRIS (Semua E-Wallet & Mobile Banking)', provider: 'tripay' },
    { code: 'DANA', name: 'DANA', provider: 'tripay' },
    { code: 'OVO', name: 'OVO', provider: 'tripay' },
    { code: 'BRIVA', name: 'BRI Virtual Account', provider: 'tripay' },
    { code: 'BCAVA', name: 'BCA Virtual Account', provider: 'tripay' },
  ];

  for (const pm of paymentMethods) {
    await prisma.paymentMethod.upsert({
      where: { code: pm.code },
      update: {},
      create: { ...pm, isActive: true },
    });
  }

  console.log('Seeding selesai:', {
    admin: admin.email,
    joki: jokiWorker.email,
    seller: seller.email,
    game: mlbb.gameCode,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });