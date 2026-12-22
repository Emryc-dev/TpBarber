import { Router } from 'express';
import { prisma } from '../db/prisma';
import {
  applyPromotionsToProducts,
  isPromotionCurrentlyActive,
} from '../utils/business';

const router = Router();

router.get('/services', async (_req, res) => {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ services });
  } catch (err) {
    console.error('[Catalog] GET /services error:', err);
    res.status(500).json({ error: 'Failed to load services.' });
  }
});

router.get('/products', async (_req, res) => {
  try {
    const [products, promotions] = await Promise.all([
      prisma.product.findMany({
        where: { active: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.promotion.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const effectiveProducts = applyPromotionsToProducts(products, promotions);
    const activePromotions = promotions.filter((p) =>
      isPromotionCurrentlyActive(p)
    );

    res.json({
      baseProducts: products,
      effectiveProducts,
      promotions: activePromotions,
    });
  } catch (err) {
    console.error('[Catalog] GET /products error:', err);
    res.status(500).json({ error: 'Failed to load store products.' });
  }
});

router.get('/products/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
    });
    if (!product || !product.active) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const promotions = await prisma.promotion.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    });
    const [effective] = applyPromotionsToProducts([product], promotions);
    res.json({ product: effective });
  } catch (err) {
    console.error('[Catalog] GET /products/:id error:', err);
    res.status(500).json({ error: 'Failed to load product.' });
  }
});

router.get('/reviews', async (_req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: [{ dateISO: 'desc' }, { id: 'asc' }],
      take: 50,
    });
    res.json({ reviews });
  } catch (err) {
    console.error('[Catalog] GET /reviews error:', err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

router.get('/studio/settings', async (_req, res) => {
  try {
    const settings = await prisma.studioSettings.findUnique({
      where: { id: 'default' },
    });
    res.json({
      settings: settings ?? {
        studioName: 'TP Barber · Douala',
        district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
        hours: 'Tue–Sat · 09:00–20:00',
        phone: '+237 6 94 28 11 40',
        deliveryFeeFCFA: 1500,
        loyaltyPointsRateLabel: '10 PTS = 100 FCFA Store Credit',
        allowWalkIns: true,
      },
    });
  } catch (err) {
    console.error('[Catalog] GET /studio/settings error:', err);
    res.status(500).json({ error: 'Failed to load studio settings.' });
  }
});

export default router;
