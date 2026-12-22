import 'dotenv/config';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { SEED_PRODUCTS, SEED_REVIEWS, SEED_SERVICES } from './seed-data';

const prisma = new PrismaClient();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

async function main() {
  console.log('Seeding TP Barber PostgreSQL database...');

  // 1. Studio Settings
  await prisma.studioSettings.upsert({
    where: { id: 'default' },
    update: {
      district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
    },
    create: {
      id: 'default',
      studioName: 'TP Barber · Douala',
      district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
      hours: 'Tue–Sat · 09:00–20:00',
      phone: '+237 6 94 28 11 40',
      deliveryFeeFCFA: 1500,
      loyaltyPointsRateLabel: '10 PTS = 100 FCFA Store Credit',
      allowWalkIns: true,
    },
  });

  // 2. Barber Services
  for (let i = 0; i < SEED_SERVICES.length; i++) {
    const s = SEED_SERVICES[i];
    await prisma.service.upsert({
      where: { id: s.id },
      update: {
        name: s.name,
        category: s.category,
        durationMin: s.durationMin,
        priceFCFA: s.priceFCFA,
        points: s.points,
        description: s.description,
        detailNote: s.detailNote,
        protocol: [...s.protocol],
        image: s.image,
        imagePosition: s.imagePosition ?? null,
        sortOrder: i,
      },
      create: {
        id: s.id,
        name: s.name,
        category: s.category,
        durationMin: s.durationMin,
        priceFCFA: s.priceFCFA,
        points: s.points,
        description: s.description,
        detailNote: s.detailNote,
        protocol: [...s.protocol],
        image: s.image,
        imagePosition: s.imagePosition ?? null,
        sortOrder: i,
      },
    });
  }

  // 3. Store Products (base prices without promo baked in)
  for (const p of SEED_PRODUCTS) {
    const basePrice = p.originalPriceFCFA ?? p.priceFCFA;
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        category: p.category,
        volume: p.volume,
        priceFCFA: basePrice,
        points: Math.floor(basePrice / 100),
        stock: p.stock,
        tag: p.tag === 'BESTSELLER' ? 'BESTSELLER' : null,
        bestseller: p.tag === 'BESTSELLER',
        shortDesc: p.shortDesc,
        ingredients: p.ingredients,
        barberTip: p.barberTip,
        image: p.image ?? null,
        artworkVariant: p.artworkVariant ?? null,
      },
    });
  }

  // 4. Initial Promotions (Fast Deals)
  const now = Date.now();
  const todayISO = new Date(now).toISOString().slice(0, 10);
  const initialPromos = [
    {
      id: 'promo-fast-matte-clay',
      title: 'Fast Deal Studio · Matte Clay -20%',
      targetType: 'product',
      productId: 'architectural-matte-clay',
      discountPercent: 20,
      promoStockLimit: 12,
      promoStockRemaining: 9,
      durationHours: 24,
      expiresAtISO: new Date(now + 24 * 3600 * 1000).toISOString(),
      active: true,
      createdAtISO: todayISO,
    },
    {
      id: 'promo-scalp-tonic',
      title: 'Soin Fraîcheur Douala · -20%',
      targetType: 'product',
      productId: 'cooling-scalp-tonic',
      discountPercent: 20,
      promoStockLimit: 15,
      promoStockRemaining: 11,
      durationHours: 48,
      expiresAtISO: new Date(now + 48 * 3600 * 1000).toISOString(),
      active: true,
      createdAtISO: todayISO,
    },
  ];

  for (const promo of initialPromos) {
    await prisma.promotion.upsert({
      where: { id: promo.id },
      update: {},
      create: promo,
    });
  }

  // 5. Initial Verified Reviews
  for (const rev of SEED_REVIEWS) {
    await prisma.review.upsert({
      where: { id: rev.id },
      update: {},
      create: {
        id: rev.id,
        authorName: rev.authorName,
        authorLocation: rev.authorLocation,
        serviceName: rev.serviceName,
        rating: rev.rating,
        comment: rev.comment,
        dateISO: rev.dateISO,
        verified: rev.verified,
      },
    });
  }

  // 6. Seed Director Admin if ADMIN_EMAIL & ADMIN_PASSCODE are configured
  const adminEmail = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const adminPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (adminEmail && adminPasscode.length >= 8) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(adminPasscode, salt);
    await prisma.admin.upsert({
      where: { email: adminEmail },
      update: {
        passwordSalt: salt,
        passwordHash: hash,
        isActive: true,
      },
      create: {
        email: adminEmail,
        name: 'TP Barber Director',
        role: 'Studio Director',
        passwordSalt: salt,
        passwordHash: hash,
        isActive: true,
      },
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  }

  console.log('TP Barber database seed completed.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
