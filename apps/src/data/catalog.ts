import { Review, ServiceItem, StoreProduct } from '../types';

export const HERO_STUDIO_IMAGE =
  '/src/assets/images/hero_tp_barber_tools_1796345096571.webp';

export const ABOUT_STUDIO_IMAGE =
  '/src/assets/images/about_studio_douala_1796148565049.webp';

export const STORE_HERO_IMAGE =
  '/src/assets/images/store_hero_asymmetric_1796148566605.webp';

export const BRAND_LOGO_IMAGE = '/src/assets/images/tp_barber_logo.webp';

export const STUDIO_INFO = {
  brandName: 'TP Barber',
  tagline: 'Crafting Your Signature Look in Douala',
  district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
  hours: 'Tue–Sat · 09:00–20:00',
  phone: '+237 6 94 28 11 40',
  email: 'studio@tpbarber.cm',
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'classic-cut',
    name: 'Classic Cut',
    category: 'Haircuts',
    durationMin: 30,
    priceFCFA: 3000,
    points: 30,
    description:
      'Tailored scissor and clipper architecture finished with a clean neck taper and refreshing botanical tonic.',
    detailNote: 'Includes consultation & cold towel finish',
    protocol: [
      'Consultation & Cranial Proportioning',
      'Scissor-Over-Comb & Clipper Taper',
      'Neck Detailing & Cold Towel Tonic',
    ],
    image: '/src/assets/images/service_classic_cut_1796211477963.webp',
    imagePosition: 'object-[50%_20%]',
  },
  {
    id: 'skin-fade-taper',
    name: 'Skin Fade & Taper',
    category: 'Haircuts',
    durationMin: 45,
    priceFCFA: 4500,
    points: 45,
    description:
      'Seamless zero-to-crown gradient fade sculpted to your cranial contour with foil-shaved precision lines.',
    detailNote: 'Signature Douala studio craft',
    protocol: [
      'Consultation & Silhouette Mapping',
      'Zero-Gap Foil Fade & Scissor Blend',
      'Razor Perimeter & Nourishing Tonic',
    ],
    image: '/src/assets/images/service_haircut_fade_1796148567762.webp',
    imagePosition: 'object-[50%_22%]',
  },
  {
    id: 'beard-sculpting',
    name: 'Beard Sculpting & Hot Towel',
    category: 'Beard Care',
    durationMin: 30,
    priceFCFA: 3000,
    points: 30,
    description:
      'Geometric beard shaping, eucalyptus steam towel compress, straight-razor cheek definition, and cedar elixir.',
    detailNote: 'Finished with Atlas Cedar Beard Elixir',
    protocol: [
      'Jawline Symmetry & Density Sculpting',
      'Eucalyptus Steam Towel Compress',
      'Straight-Razor Cheek Line & Cedar Elixir',
    ],
    image: '/src/assets/images/service_beard_towel_1796148569826.webp',
    imagePosition: 'object-[50%_24%]',
  },
  {
    id: 'razor-lineup',
    name: 'Razor Lineup & Finish',
    category: 'Beard Care',
    durationMin: 20,
    priceFCFA: 2000,
    points: 20,
    description:
      'Crisp hairline and temple calibration using single-blade precision between full haircut appointments.',
    detailNote: 'Express between-cut maintenance',
    protocol: [
      'Natural Hairline & Temple Calibration',
      'Warm Lather Single-Blade Edge',
      'Cooling Witch-Hazel Pore Seal',
    ],
    image: '/src/assets/images/service_razor_lineup_1796211479308.webp',
    imagePosition: 'object-[50%_22%]',
  },
  {
    id: 'black-mask-facial',
    name: 'Purifying Black Mask Facial',
    category: 'Packages',
    durationMin: 35,
    priceFCFA: 5000,
    points: 50,
    description:
      'Activated bamboo charcoal peel, steam pore release, and soothing aloe-baobab moisture recovery.',
    detailNote: 'Ideal for humid coastal skin balance',
    protocol: [
      'Warm Botanical Steam Pore Release',
      'Activated Bamboo Charcoal Peel',
      'Aloe-Baobab Hydration Recovery',
    ],
    image: '/src/assets/images/service_black_mask_1796148570010.webp',
    imagePosition: 'object-center',
  },
  {
    id: 'full-experience',
    name: 'TP Barber Full Experience',
    category: 'Packages',
    durationMin: 75,
    priceFCFA: 8500,
    points: 85,
    description:
      'Skin fade or tailored cut, sculpted hot-towel beard ritual, purifying charcoal facial, and scalp massage.',
    detailNote: 'Complete studio ritual · Loyalty reward included',
    protocol: [
      'Architectural Fade & Sculpted Beard',
      'Hot-Towel Compress & Charcoal Facial',
      'Restorative Scalp Massage & Elixir',
    ],
    image: '/src/assets/images/service_full_experience_1796148570271.webp',
    imagePosition: 'object-center',
  },
];

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'architectural-matte-clay',
    name: 'Architectural Matte Hair Clay',
    category: 'Hair Styling',
    volume: '60 ml',
    priceFCFA: 5500,
    originalPriceFCFA: 6900,
    points: 55,
    tag: 'PROMO',
    stock: 9,
    shortDesc:
      'Pliable strong-hold kaolin clay engineered for natural matte texture that resists Douala humidity.',
    ingredients: [
      'Kaolin White Clay',
      'Beeswax & Carnauba Wax',
      'Cold-Pressed Baobab Oil',
      'Bergamot & Cedar Essential Oil',
    ],
    barberTip:
      'Warm a pea-sized amount between dry palms until transparent, then work from crown to hairline for effortless separation.',
    image: '/src/assets/images/product_matte_clay_1796146629377.webp',
    isFastDeal: true,
  },
  {
    id: 'atlas-cedar-beard-elixir',
    name: 'Atlas Cedar Beard Elixir',
    category: 'Beard Care',
    volume: '50 ml',
    priceFCFA: 6500,
    points: 65,
    tag: 'BESTSELLER',
    stock: 18,
    shortDesc:
      'Fast-absorbing dry oil blend that softens coarse beard hair, calms skin beneath, and leaves a warm woody trail.',
    ingredients: [
      'Organic Argan Kernel Oil',
      'Golden Jojoba Seed Oil',
      'Atlas Cedarwood Extract',
      'Vitamin E Tocopherol',
    ],
    barberTip:
      'Apply 4–6 drops to a towel-dried beard right after showering and distribute downward with a boar-bristle brush.',
    image: '/src/assets/images/product_beard_elixir_1796146627641.webp',
  },
  {
    id: 'botanical-hair-beard-wash',
    name: 'Clarifying Botanical Hair & Beard Wash',
    category: 'Shampoos & Wash',
    volume: '350 ml',
    priceFCFA: 6000,
    points: 60,
    tag: 'BESTSELLER',
    stock: 14,
    shortDesc:
      'Sulfate-free daily cleanser that lifts styling residue and coastal humidity buildup without stripping natural oils.',
    ingredients: [
      'Aloe Barbadensis Leaf Juice',
      'Sandalwood & Vetiver Distillate',
      'Panthenol (Pro-Vitamin B5)',
      'Mild Coconut Glucoside',
    ],
    barberTip:
      'Massage into damp scalp and beard for 45 seconds before rinsing with cool water to seal hair cuticles.',
    image: '/src/assets/images/product_botanical_wash_1796146631828.webp',
  },
  {
    id: 'signature-barber-kit',
    name: 'Signature Barber Precision Kit',
    category: 'Tools & Kits',
    volume: '3-Piece Set',
    priceFCFA: 14500,
    points: 145,
    tag: 'BESTSELLER',
    stock: 6,
    shortDesc:
      'Walnut boar-bristle beard brush, brushed Japanese-steel detailing shears, and dual-pitch precision combs.',
    ingredients: [
      'Oiled American Walnut Handle',
      '100% Natural Boar Bristles',
      '440C Stainless Barber Steel',
      'Anti-Static Alloy Comb',
    ],
    barberTip:
      'Brush beard hair daily in the direction of growth before trimming stray tips with the detailing shears.',
    image: '/src/assets/images/product_grooming_kit_1796146633397.webp',
  },
  {
    id: 'cooling-scalp-tonic',
    name: 'Cooling Scalp & Aftershave Tonic',
    category: 'Hair Styling',
    volume: '50 ml',
    priceFCFA: 4800,
    originalPriceFCFA: 6000,
    points: 48,
    tag: 'PROMO',
    stock: 11,
    shortDesc:
      'Alcohol-free restorative mist that immediately calms razor burn, tightens pores, and refreshes clean fades.',
    ingredients: [
      'Witch Hazel Hydrosol',
      'Peppermint & Eucalyptus Leaf Oil',
      'Niacinamide (2%)',
      'Allantoin Skin Calmer',
    ],
    barberTip:
      'Mist 3 sprays directly along the nape and cheek lines immediately after shaving or midday for an instant crisp feel.',
    image: '/src/assets/images/product_scalp_tonic_1796146632656.webp',
  },
  {
    id: 'shea-baobab-beard-balm',
    name: 'Whipped Shea & Baobab Beard Balm',
    category: 'Beard Care',
    volume: '75 ml',
    priceFCFA: 5000,
    points: 50,
    stock: 15,
    shortDesc:
      'Light-hold conditioning butter crafted with Cameroonian unrefined shea to tame flyaways and lock in hydration.',
    ingredients: [
      'Unrefined Cameroonian Shea Butter',
      'Baobab Seed Oil',
      'Candelilla Plant Wax',
      'Warm Amber & Cardamom Oil',
    ],
    barberTip:
      'Scrape a small thumbnail amount, melt completely between palms, and sculpt beard edges downward.',
    artworkVariant: 'balm',
  },
  {
    id: 'charcoal-detox-shampoo',
    name: 'Charcoal Detox Scalp Shampoo',
    category: 'Shampoos & Wash',
    volume: '250 ml',
    priceFCFA: 5200,
    points: 52,
    stock: 12,
    shortDesc:
      'Weekly purifying scalp wash infused with bamboo charcoal and tea tree to reset buildup and energize roots.',
    ingredients: [
      'Activated Bamboo Charcoal',
      'Australian Tea Tree Oil',
      'Salicylic Acid (0.5%)',
      'Menthol Crystal Essence',
    ],
    barberTip:
      'Use twice weekly as a deep scalp reset; leave lather on for 60 seconds before rinsing thoroughly.',
    artworkVariant: 'detox',
  },
  {
    id: 'boar-bristle-wave-brush',
    name: 'Boar Bristle Wave & Taper Brush',
    category: 'Tools & Kits',
    volume: 'Medium Firm',
    priceFCFA: 4500,
    points: 45,
    stock: 20,
    shortDesc:
      'Curved palm-ergonomic cedar brush designed to train crisp wave patterns and distribute natural scalp oils evenly.',
    ingredients: [
      'Kiln-Dried Cedarwood Body',
      'Medium-Firm Boar Bristles',
      'Ergonomic Contour Grip',
    ],
    barberTip:
      'Brush in consistent 15-stroke passes after applying a light mist of scalp tonic for uniform texture.',
    artworkVariant: 'brush',
  },
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    authorName: 'Jean-Marc Fotso',
    authorLocation: 'Bonapriso, Douala',
    serviceName: 'Skin Fade & Taper',
    rating: 5,
    comment:
      'Sharpest fade in Douala without question. The studio feels serene and architectural, appointments run strictly on time, and the skin transition stayed crisp for two weeks.',
    dateISO: '2026-11-18',
    verified: true,
  },
  {
    id: 'rev-2',
    authorName: 'Cédric Ndjock',
    authorLocation: 'Akwa, Douala',
    serviceName: 'TP Barber Full Experience',
    rating: 5,
    comment:
      'Booked the Full Experience before a wedding. The eucalyptus hot towel and black mask completely reset my skin, and I already used my points toward the Atlas Cedar Beard Elixir.',
    dateISO: '2026-11-12',
    verified: true,
  },
  {
    id: 'rev-3',
    authorName: 'Hervé Mbarga',
    authorLocation: 'Bonanjo, Douala',
    serviceName: 'Beard Sculpting & Hot Towel',
    rating: 4.8,
    comment:
      'Incredible attention to symmetry on my beard line. Clean tools, zero wait time, and genuinely helpful advice on maintaining moisture in Douala weather.',
    dateISO: '2026-11-04',
    verified: true,
  },
];

export const STUDIO_TIME_SLOTS: string[] = [
  '09:00',
  '10:00',
  '11:00',
  '12:30',
  '14:00',
  '15:30',
  '17:00',
  '18:30',
];
