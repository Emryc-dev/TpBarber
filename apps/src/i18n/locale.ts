import {
  ProductCategory,
  Review,
  ServiceItem,
  StoreOrder,
  StoreProduct,
} from '../types';

export type AppLanguage = 'fr' | 'en';

export const LANGUAGE_STORAGE_KEY = 'tp_barber_language_v1';

/**
 * Pure device-language detector:
 * 1. Explicit user preference saved in localStorage ('fr' | 'en') wins.
 * 2. Otherwise checks device/browser languages (`navigator.languages` / `navigator.language`):
 *    - 'fr*' -> 'fr'
 *    - 'en*' -> 'en'
 * 3. Defaults to 'fr' (primary studio language in Douala, Cameroon).
 */
export function detectDeviceLanguage(
  navigatorLanguages?: readonly string[] | null,
  navigatorLanguage?: string | null,
  savedPreference?: string | null
): AppLanguage {
  if (savedPreference === 'fr' || savedPreference === 'en') {
    return savedPreference;
  }

  const candidates: string[] = [];
  if (Array.isArray(navigatorLanguages)) {
    for (const entry of navigatorLanguages) {
      if (typeof entry === 'string' && entry.trim()) {
        candidates.push(entry.trim().toLowerCase());
      }
    }
  }
  if (typeof navigatorLanguage === 'string' && navigatorLanguage.trim()) {
    candidates.push(navigatorLanguage.trim().toLowerCase());
  }

  for (const tag of candidates) {
    if (tag === 'fr' || tag.startsWith('fr-')) return 'fr';
    if (tag === 'en' || tag.startsWith('en-')) return 'en';
  }

  return 'fr';
}

export interface ServiceLocaleOverride {
  name: string;
  description: string;
  detailNote: string;
  protocol: [string, string, string];
}

export interface ProductLocaleOverride {
  name: string;
  volume?: string;
  shortDesc: string;
  ingredients: string[];
  barberTip: string;
}

export interface ReviewLocaleOverride {
  serviceName: string;
  comment: string;
}

const FR_SERVICES: Record<string, ServiceLocaleOverride> = {
  'classic-cut': {
    name: 'Coupe Classique',
    description:
      'Architecture ciseaux et tondeuse sur mesure, finie par un dégradé nuque net et une lotion botanique rafraîchissante.',
    detailNote: 'Consultation et finition serviette fraîche incluses',
    protocol: [
      'Consultation & proportions crâniennes',
      'Coupe ciseaux sur peigne & fondu tondeuse',
      'Finitions nuque & lotion tonique fraîche',
    ],
  },
  'skin-fade-taper': {
    name: 'Dégradé à Blanc & Taper',
    description:
      'Dégradé progressif sans démarcation sculpté selon votre morphologie avec contours rasés de précision.',
    detailNote: 'Signature du studio de Douala',
    protocol: [
      'Consultation & tracé de la silhouette',
      'Dégradé à blanc rasoir & fondu ciseaux',
      'Contours au rasoir & soin tonique nourrissant',
    ],
  },
  'beard-sculpting': {
    name: 'Sculpture de Barbe & Serviette Chaude',
    description:
      "Tracé géométrique de la barbe, compresse chaude à l'eucalyptus, contours des joues au coupe-chou et élixir au cèdre.",
    detailNote: "Finition à l'Élixir Barbe Cèdre de l'Atlas",
    protocol: [
      'Symétrie mâchoire & sculpture des volumes',
      "Compresse vapeur chaude à l'eucalyptus",
      'Contours coupe-chou & élixir au cèdre',
    ],
  },
  'razor-lineup': {
    name: 'Contours au Rasoir & Finitions',
    description:
      'Calibrage net de la ligne frontale et des tempes à la lame simple entre deux coupes complètes.',
    detailNote: 'Entretien express entre deux coupes',
    protocol: [
      'Calibrage naturel de la ligne frontale',
      'Mousse chaude & tracé lame simple',
      "Fermeture des pores à l'hamamélis frais",
    ],
  },
  'black-mask-facial': {
    name: 'Soin Visage Masque Noir Purifiant',
    description:
      'Masque peel-off au charbon de bambou actif, vapeur douce désincrustante et soin hydratant aloès-baobab.',
    detailNote: 'Idéal pour équilibrer la peau sous le climat de Douala',
    protocol: [
      'Vapeur botanique chaude ouverture des pores',
      'Masque peel-off au charbon de bambou actif',
      'Soin récupérateur hydratant aloès-baobab',
    ],
  },
  'full-experience': {
    name: 'Expérience Complète TP Barber',
    description:
      'Dégradé ou coupe sur mesure, rituel barbe serviette chaude, soin visage purifiant au charbon et massage crânien.',
    detailNote: 'Rituel studio complet · Points fidélité inclus',
    protocol: [
      'Dégradé architectural & barbe sculptée',
      'Serviette chaude & soin visage au charbon',
      'Massage crânien relaxant & élixir botanique',
    ],
  },
};

const FR_PRODUCTS: Record<string, ProductLocaleOverride> = {
  'architectural-matte-clay': {
    name: 'Argile Coiffante Mate Architecturale',
    shortDesc:
      "Argile au kaolin tenue forte et souple, conçue pour une texture mate naturelle qui résiste à l'humidité de Douala.",
    ingredients: [
      'Argile blanche Kaolin',
      "Cire d'abeille & cire de carnauba",
      'Huile de baobab pressée à froid',
      'Huiles essentielles bergamote & cèdre',
    ],
    barberTip:
      'Chauffez une noisette entre vos paumes sèches jusqu’à transparence, puis appliquez du sommet vers la ligne frontale.',
  },
  'atlas-cedar-beard-elixir': {
    name: "Élixir Barbe Cèdre de l'Atlas",
    shortDesc:
      'Huile sèche à absorption rapide qui assouplit les poils drus, apaise la peau et laisse un sillage boisé chaleureux.',
    ingredients: [
      "Huile d'argan biologique",
      'Huile de jojoba dorée',
      "Extrait de bois de cèdre de l'Atlas",
      'Vitamine E (Tocophérol)',
    ],
    barberTip:
      'Appliquez 4 à 6 gouttes sur barbe essorée après la douche et répartissez avec une brosse en poils de sanglier.',
  },
  'botanical-hair-beard-wash': {
    name: 'Shampooing Botanique Cheveux & Barbe',
    shortDesc:
      "Nettoyant quotidien sans sulfate qui élimine résidus coiffants et humidité côtière sans assécher le cuir chevelu.",
    ingredients: [
      "Jus de feuille d'Aloe Vera",
      'Distillat de bois de santal & vétiver',
      'Panthénol (Pro-vitamine B5)',
      'Glucoside de coco doux',
    ],
    barberTip:
      "Massez sur cuir chevelu et barbe humides pendant 45 secondes puis rincez à l'eau fraîche pour refermer les écailles.",
  },
  'signature-barber-kit': {
    name: 'Coffret Précision Barbier Signature',
    volume: 'Coffret 3 pièces',
    shortDesc:
      'Brosse barbe noyer en poils de sanglier, ciseaux de finition acier japonais et peigne double denture antistatique.',
    ingredients: [
      'Manche en noyer américain huilé',
      '100 % poils de sanglier naturels',
      'Acier inoxydable barbier 440C',
      'Peigne alliage antistatique',
    ],
    barberTip:
      'Brossez votre barbe chaque jour dans le sens de la pousse avant d’égaliser les pointes aux ciseaux de précision.',
  },
  'cooling-scalp-tonic': {
    name: 'Lotion Tonique Fraîcheur & Après-Rasage',
    shortDesc:
      'Brume réparatrice sans alcool qui calme instantanément le feu du rasoir, resserre les pores et rafraîchit les dégradés.',
    ingredients: [
      "Hydrolat d'hamamélis pur",
      "Huiles de menthe poivrée & d'eucalyptus",
      'Niacinamide (2 %)',
      'Allantoïne apaisante',
    ],
    barberTip:
      'Vaporisez 3 pressions sur la nuque et les contours des joues après le rasage ou en journée pour une fraîcheur immédiate.',
  },
  'shea-baobab-beard-balm': {
    name: 'Baume Barbe Karité & Baobab Fouetté',
    shortDesc:
      'Beurre coiffant tenue légère au karité brut camerounais pour discipliner les épis et maintenir une hydratation durable.',
    ingredients: [
      'Beurre de karité brut du Cameroun',
      'Huile de graines de baobab',
      'Cire végétale de candelilla',
      'Notes ambre chaud & cardamome',
    ],
    barberTip:
      'Prélevez une petite noisette, faites fondre complètement dans les paumes et sculptez la barbe vers le bas.',
  },
  'charcoal-detox-shampoo': {
    name: 'Shampooing Détox Charbon Actif',
    shortDesc:
      "Soin purifiant hebdomadaire au charbon de bambou et tea tree pour détoxifier le cuir chevelu et revitaliser les racines.",
    ingredients: [
      'Charbon de bambou activé',
      "Huile d'arbre à thé (Tea Tree)",
      'Acide salicylique (0,5 %)',
      'Essence de cristaux de menthol',
    ],
    barberTip:
      'Utilisez deux fois par semaine en soin profond ; laissez poser la mousse 60 secondes avant de rincer abondamment.',
  },
  'boar-bristle-wave-brush': {
    name: 'Brosse Waves & Taper Poils de Sanglier',
    volume: 'Fermeté moyenne',
    shortDesc:
      'Brosse ergonomique incurvée en bois de cèdre idéale pour structurer les waves et répartir naturellement le sébum.',
    ingredients: [
      'Corps en bois de cèdre séché',
      'Poils de sanglier fermeté moyenne',
      'Prise en main ergonomique incurvée',
    ],
    barberTip:
      'Brossez par séries régulières de 15 passages après une légère brume tonique pour une texture parfaitement uniforme.',
  },
};

const FR_REVIEWS: Record<string, ReviewLocaleOverride> = {
  'rev-1': {
    serviceName: 'Dégradé à Blanc & Taper',
    comment:
      "Le dégradé le plus net de Douala sans hésitation. Le studio est calme et élégant, les rendez-vous passent strictement à l'heure et la coupe est restée impeccable pendant deux semaines.",
  },
  'rev-2': {
    serviceName: 'Expérience Complète TP Barber',
    comment:
      "J'ai réservé l'Expérience Complète avant un mariage. La serviette chaude à l'eucalyptus et le masque noir ont transformé ma peau, et j'ai utilisé mes points pour l'Élixir Barbe Cèdre.",
  },
  'rev-3': {
    serviceName: 'Sculpture de Barbe & Serviette Chaude',
    comment:
      "Un souci incroyable de la symétrie sur le tracé de ma barbe. Outils irréprochables, zéro attente et de vrais conseils adaptés au climat de Douala.",
  },
};

export const CATEGORY_LABELS: Record<
  AppLanguage,
  Record<ProductCategory, string>
> = {
  fr: {
    All: 'Tous',
    'Beard Care': 'Soin Barbe',
    'Hair Styling': 'Coiffage',
    'Shampoos & Wash': 'Shampooings',
    'Tools & Kits': 'Outils & Coffrets',
  },
  en: {
    All: 'All',
    'Beard Care': 'Beard Care',
    'Hair Styling': 'Hair Styling',
    'Shampoos & Wash': 'Shampoos & Wash',
    'Tools & Kits': 'Tools & Kits',
  },
};

export const SERVICE_CATEGORY_SPINE: Record<
  AppLanguage,
  Record<ServiceItem['category'], string>
> = {
  fr: {
    Haircuts: 'Coupes & Dégradés',
    'Beard Care': 'Barbe & Rasoir',
    Packages: 'Rituels Complets',
  },
  en: {
    Haircuts: 'Hair Architecture',
    'Beard Care': 'Beard & Razor',
    Packages: 'Full Rituals',
  },
};

export const ORDER_STATUS_LABELS: Record<
  AppLanguage,
  Record<StoreOrder['status'], string>
> = {
  fr: {
    'Pending Payment': 'Paiement en attente',
    'Ready at Salon': 'Prête au salon',
    'Out for Delivery': 'En livraison',
    Completed: 'Terminée',
    Returned: 'Retournée',
    'Payment Failed': 'Paiement échoué',
  },
  en: {
    'Pending Payment': 'Pending Payment',
    'Ready at Salon': 'Ready at Salon',
    'Out for Delivery': 'Out for Delivery',
    Completed: 'Completed',
    Returned: 'Returned',
    'Payment Failed': 'Payment Failed',
  },
};

const WEEKDAY_FR: Record<string, string> = {
  Sun: 'Dim',
  Mon: 'Lun',
  Tue: 'Mar',
  Wed: 'Mer',
  Thu: 'Jeu',
  Fri: 'Ven',
  Sat: 'Sam',
};

const MONTH_FR: Record<string, string> = {
  Jan: 'Jan',
  Feb: 'Fév',
  Mar: 'Mar',
  Apr: 'Avr',
  May: 'Mai',
  Jun: 'Juin',
  Jul: 'Juil',
  Aug: 'Août',
  Sep: 'Sep',
  Oct: 'Oct',
  Nov: 'Nov',
  Dec: 'Déc',
};

export function localizeStudioWeekday(
  weekday: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return weekday;
  return WEEKDAY_FR[weekday] ?? weekday;
}

export function localizeStudioMonth(
  monthShort: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return monthShort;
  return MONTH_FR[monthShort] ?? monthShort;
}

export function localizeNextDayLabel(
  dayLabel: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return dayLabel;
  if (dayLabel === 'Today') return "Aujourd'hui";
  const parts = dayLabel.split(' ');
  if (parts.length === 2) {
    return `${localizeStudioWeekday(parts[0], 'fr')} ${parts[1]}`;
  }
  return dayLabel;
}

export function localizeServiceItem(
  service: ServiceItem,
  lang: AppLanguage
): ServiceItem {
  if (lang === 'en') return service;
  const ov = FR_SERVICES[service.id];
  if (!ov) return service;
  return {
    ...service,
    name: ov.name,
    description: ov.description,
    detailNote: ov.detailNote,
    protocol: ov.protocol,
  };
}

export function localizeStoreProduct<T extends StoreProduct>(
  product: T,
  lang: AppLanguage
): T {
  if (lang === 'en') return product;
  const ov = FR_PRODUCTS[product.id];
  if (!ov) return product;
  return {
    ...product,
    name: ov.name,
    volume: ov.volume ?? product.volume,
    shortDesc: ov.shortDesc,
    ingredients: ov.ingredients,
    barberTip: ov.barberTip,
  };
}

export function localizeReviewItem(review: Review, lang: AppLanguage): Review {
  if (lang === 'en') return review;
  const ov = FR_REVIEWS[review.id];
  if (!ov) return review;
  return {
    ...review,
    serviceName: ov.serviceName,
    comment: ov.comment,
  };
}

export const UI_COPY = {
  fr: {
    meta: {
      title: 'TP Barber — Studio de Coiffure de Précision & Soins, Douala',
      description:
        'TP Barber — Salon de coiffure de précision et boutique de soins pour homme à Bonamoussadi, Douala.',
    },
    studio: {
      district: 'Hôtel Denver Plaza, Bonamoussadi — Douala, Cameroun',
      hours: 'Mar–Sam · 09:00–20:00',
      hoursBooking: 'Mar–Sam, 09:00–18:30',
      locationShort: 'Bonamoussadi · Douala, Cameroun',
    },
    header: {
      homeAria: 'Accueil TP Barber',
      navAria: 'Navigation principale',
      about: 'À propos',
      services: 'Prestations',
      book: 'Réserver',
      store: 'Boutique',
      loyalty: 'Fidélité',
      signIn: 'Connexion',
      openBag: (n: number) => `Ouvrir le panier (${n} articles)`,
      profileMenuAria: (name: string) => `Menu profil de ${name}`,
      accountMenuAria: 'Menu du compte client',
      profile: 'Profil',
      myOrders: 'Mes commandes',
      loyaltyPoints: 'Points de fidélité',
      signOut: 'Se déconnecter',
      langSwitchAria: 'Changer la langue du site',
    },
    hero: {
      sectionAria: 'Bannière TP Barber',
      imageAlt:
        'Poste de barbier TP Barber Douala avec ciseaux, tondeuse, coupe-chou et serviette en lin sur pierre travertin',
      headline: "L'Ère de la Précision",
      taglineLines: ['Façonnez Votre', 'Style Signature', 'à Douala'],
      pillarLeft: 'Coiffure de Précision',
      pillarRight: 'Style Signature',
      description:
        "Dégradés architecturaux, rituels barbe à la serviette chaude d'eucalyptus et points de fidélité à chaque visite.",
      cta: 'Prendre Rendez-vous',
    },
    about: {
      imageAlt:
        'Intérieur du studio de coiffure TP Barber à Bonamoussadi, Douala avec fauteuil et comptoir en travertin',
      estBadge: 'FONDÉ EN 2020 • DOUALA',
      flagship: 'Studio Bonamoussadi',
      eyebrow: 'À PROPOS DE TP BARBER',
      heading: "L'Alliance de la Précision et du Soin Masculin",
      p1: "Fondé à Bonamoussadi en 2020, TP Barber élève le soin quotidien masculin à Douala au rang de rituel calme et maîtrisé. Chaque coupe débute par une analyse morphologique, une consultation attentive et une symétrie calibrée au rasoir pour conserver une ligne nette bien après votre passage.",
      p2Prefix:
        "De la stérilisation de niveau hospitalier entre chaque client aux rituels barbe à la serviette chaude botanique jusqu'à notre gamme de soins artisanaux, nous honorons une philosophie simple :",
      p2Highlight: 'la perfection dans les détails.',
      metrics: [
        {
          value: '+2 500 Coupes',
          label: 'Dégradés sur mesure & rituels barbe réalisés à Bonamoussadi',
        },
        {
          valueSuffix: 'Note Clients',
          label: 'Avis vérifiés après rendez-vous à travers Douala',
        },
        {
          value: '100 % Stérilisé',
          label: 'Hygiène autoclave de niveau médical entre chaque fauteuil',
        },
      ],
      cta: 'Découvrir nos prestations',
    },
    services: {
      eyebrow: 'CARTE DE SOINS SUR MESURE',
      heading: 'Rituels Façonnés, Précision Tailleur',
      scrollHint: 'Défilez pour révéler les rituels',
      entryEyebrow: '01 — 06 · Rituels Signature',
      entryHint: 'Faites défiler doucement pour découvrir chaque prestation ↓',
      selected: 'Sélectionné',
      selectRitual: 'Choisir ce rituel',
      focusAria: (idx: string, name: string) =>
        `Afficher le rituel ${idx} : ${name}`,
      protocolAria: (name: string) => `Protocole au fauteuil : ${name}`,
    },
    bookingBand: {
      eyebrow: 'RÉSERVATION FAUTEUIL PRIVÉ',
      heading: 'Réservez Votre Fauteuil en Quelques Secondes.',
      subtitle:
        'Choisissez votre rituel, sélectionnez votre créneau à Douala et cumulez des points de fidélité à chaque passage. Ouvert Mar–Sam, 09:00–18:30.',
      cta: 'Prendre Rendez-vous',
      nextAvailable: 'Prochain créneau :',
    },
    bookingModal: {
      eyebrow: 'TP BARBER • RENDEZ-VOUS',
      titleConfirmed: 'Rendez-vous confirmé',
      titleDefault: 'Réservez votre séance',
      closeAria: 'Fermer la fenêtre de réservation',
      reservedIn: 'Votre fauteuil est réservé à Bonamoussadi.',
      at: 'à',
      notePrefix: 'Note :',
      ptsUponVisit: 'PTS à la fin de la visite',
      viewInProfile: 'Voir dans mon espace client →',
      bookAnother: 'Nouveau rendez-vous',
      servicesLabel: 'Prestations & Demande spécifique',
      searchPlaceholder: 'Choisissez un soin ou tapez une demande...',
      expandAria: 'Afficher la liste des prestations',
      collapseAria: 'Masquer la liste des prestations',
      listboxAria: 'Prestations TP Barber',
      addCustomNote: (q: string) => `Ajouter une note : « ${q} »`,
      emptySearch: 'Tapez le nom d’une prestation ou une précision de style.',
      removeServiceAria: (name: string) => `Retirer ${name}`,
      removeNoteAria: 'Retirer la note personnalisée',
      selectDate: 'Choisir une date',
      openDays: 'Mar–Sam',
      selectTime: 'Choisir une heure',
      graySlotsNote: 'Créneaux grisés réservés',
      slotUnavailable: (slot: string) => `${slot} indisponible`,
      slotSelect: (slot: string) => `Choisir le créneau ${slot}`,
      totalDue: 'Total à régler au salon',
      confirmBtn: 'Confirmer le rendez-vous',
      guestHint:
        'Connexion Google ou Apple lors de la confirmation — votre sélection est conservée.',
      errNoService: 'Sélectionnez au moins une prestation pour continuer.',
      errNoSlot: 'Choisissez un créneau horaire disponible.',
      errTakenSlot:
        'Ce créneau vient d’être réservé. Veuillez en choisir un autre.',
    },
    storeTeaser: {
      eyebrow: 'Apothicaire & Soin Quotidien',
      heading: 'Les Essentiels TP Barber',
      body: "Transformez vos points de fidélité en soins barbe et cheveux. Huiles en petites séries, argiles mates et outils en noyer conçus pour Douala.",
      cta: 'Explorer la Boutique',
      rateBadge: '10 PTS = 100 FCFA de crédit boutique',
    },
    loyalty: {
      eyebrow: 'Programme Fidélité TP Barber',
      heading: 'Chaque Visite Récompense Votre Rituel Quotidien',
      bookBtn: 'Réserver une visite',
      redeemBtn: 'Utiliser en boutique',
      steps: [
        {
          number: '01.',
          title: 'Réservez votre coupe',
          description:
            'Réservez votre créneau en ligne du mardi au samedi à Bonamoussadi avec des tarifs FCFA clairs.',
          meta: 'Confirmation instantanée',
        },
        {
          number: '02.',
          title: 'Cumulez des points',
          description:
            'Recevez automatiquement des points de fidélité selon vos réservations salon et vos achats boutique.',
          meta: 'Sans expiration pour nos clients actifs',
        },
        {
          number: '03.',
          title: 'Utilisez en boutique',
          description:
            'Convertissez chaque tranche de 10 PTS en 100 FCFA de remise immédiate sur nos huiles, argiles et outils.',
          meta: '10 PTS = 100 FCFA de remise',
        },
      ],
    },
    testimonials: {
      eyebrow: 'Clients Vérifiés de Douala',
      heading: 'Avis Clients',
      verifiedSingular: 'avis vérifié',
      verifiedPlural: 'avis vérifiés',
      avgAria: (avg: string, count: number) =>
        `Note moyenne ${avg} sur 5 basée sur ${count} avis vérifiés`,
      writeReview: 'Rédiger un avis vérifié',
      signInReview: 'Se connecter pour donner un avis',
    },
    store: {
      heroAria: 'Bannière Boutique TP Barber',
      heroAlt:
        'Essentiels de soin TP Barber sur pierre travertin : shampooing botanique, huile barbe ambrée, argile mate, brosse et peigne',
      backToSalon: 'RETOUR AU SALON',
      storeEyebrow: 'BOUTIQUE SOINS TP BARBER',
      headlineLine1: 'Rituels Quotidiens,',
      headlineLine2: 'Sur Mesure.',
      heroDesc:
        'Formules en petites séries et outils de barbier élaborés par les spécialistes TP Barber à Douala — payables en partie avec vos points fidélité.',
      shopCta: 'Voir le Catalogue *',
      rateBadge: 'Fidélité : 10 PTS = 100 FCFA',
      pickupNote: 'Retrait salon gratuit · Bonamoussadi',
      deliveryNote: 'Livraison Douala 1 500 FCFA',
      fastDealAria: 'Offre flash en cours',
      globalFlash: (pct: number) => `Offre Flash Globale · -${pct}%`,
      fastDealTag: (pct: number) => `Offre Flash · -${pct}%`,
      expiresIn: 'Expire dans',
      remainingPieces: 'pièces restantes',
      added: '✓ Ajouté',
      quickAdd: '+ Ajouter',
      filterAria: 'Filtrer les produits par catégorie',
      searchLabel: 'Rechercher un produit',
      searchPlaceholder: 'Huiles, argile, outils...',
      sortBy: 'Trier par',
      sortFeatured: 'Sélection',
      sortAsc: 'Prix : croissant',
      sortDesc: 'Prix : décroissant',
      emptyTitle: 'Aucun soin ne correspond à votre recherche',
      emptyDesc:
        'Essayez d’effacer votre recherche ou d’afficher toutes les catégories.',
      resetFilters: 'Réinitialiser les filtres',
    },
    pdp: {
      shopLabel: 'TP Barber Boutique',
      notFoundTitle: 'Produit introuvable',
      notFoundDesc:
        'Ce soin n’est plus disponible ou le lien a été modifié.',
      backToStore: 'Retour à la boutique',
      breadcrumbAria: "Fil d'Ariane produit",
      inStock: (n: number) => `En stock (${n})`,
      formulaTail:
        'Formule élaborée en petites séries pour prolonger la netteté de votre passage au studio TP Barber à Douala, avec une tenue équilibrée face au climat côtier.',
      decreaseQty: 'Diminuer la quantité',
      increaseQty: 'Augmenter la quantité',
      added: '✓ Ajouté',
      addToCart: 'Ajouter au panier',
      pickupFree: 'Retrait gratuit au salon Bonamoussadi',
      deliveryDouala: 'Livraison Douala 1 500 FCFA',
      ingredientsTitle: 'Actifs & Ingrédients clés',
      barberTipTitle: "Conseils d'application du barbier TP Barber",
      studioSelection: 'Sélection du studio',
      completeRitual: 'Complétez votre rituel',
      viewAllCatalog: 'Voir tout le catalogue →',
      addWishlist: (name: string) => `Ajouter ${name} aux favoris`,
      removeWishlist: (name: string) => `Retirer ${name} des favoris`,
    },
    cart: {
      drawerAria: 'Panier TP Barber',
      title: 'Votre Panier',
      closeAria: 'Fermer le panier',
      emptyTitle: 'Votre panier est vide',
      emptyDesc:
        'Ajoutez nos huiles à barbe, argiles coiffantes ou outils pour utiliser vos points TP Barber.',
      exploreStore: 'Explorer la Boutique',
      unlockedPrefix: 'Connecté en tant que',
      unlockedSuffix: (pts: number) =>
        `Prêt pour la validation finale (${pts} PTS disponibles).`,
      removeAria: (name: string) => `Retirer ${name} du panier`,
      decAria: (name: string) => `Diminuer la quantité de ${name}`,
      incAria: (name: string) => `Augmenter la quantité de ${name}`,
      fulfillmentLabel: 'Mode de réception',
      pickupTitle: 'Retrait Salon',
      pickupSub: 'Gratuit · Bonamoussadi',
      deliveryTitle: 'Livraison Douala',
      redeemTitle: 'Utiliser mes points fidélité',
      redeemGuest:
        'Connectez-vous au paiement pour convertir vos points TP Barber en réduction FCFA immédiate.',
      redeemLow: (pts: number) =>
        `Vous avez ${pts} PTS. Cumulez au moins 10 PTS pour débloquer une réduction boutique.`,
      applying: 'Utilisation de',
      of: 'sur',
      maxLabel: (n: number) => `Max ${n} PTS`,
      subtotal: 'Sous-total',
      free: 'Gratuit',
      loyaltyDiscount: (pts: number) => `Remise fidélité (${pts} PTS)`,
      total: 'Total',
      completeOrder: (amt: string) => `Valider la commande · ${amt}`,
      signInCheckout: 'Se connecter pour commander',
    },
    auth: {
      closeAria: 'Fermer la fenêtre de connexion',
      welcome: 'Bienvenue chez TP Barber',
      reasonBooking:
        'Connectez-vous pour confirmer immédiatement votre rendez-vous et cumuler des points de fidélité.',
      reasonCheckout:
        'Connectez-vous pour finaliser votre commande boutique TP Barber et utiliser vos points de fidélité.',
      reasonGeneral:
        'Accédez à vos rendez-vous à Douala, à votre solde de points fidélité et au suivi de vos commandes.',
      preservedTitle: 'Sélection de rendez-vous conservée',
      preservedAt: 'à',
      serviceSingular: 'prestation',
      servicePlural: 'prestations',
      googleBtn: 'Continuer avec Google',
      appleBtn: 'Continuer avec Apple',
      footerNote:
        'Accès immédiat à votre espace client · 120 PTS offerts à la bienvenue.',
    },
    purchaseSuccess: {
      closeAria: 'Fermer la confirmation de commande',
      paidBadge: 'Paiement validé',
      confirmedTitle: (id: string) => `Commande #${id} confirmée`,
      statusLabel: 'Statut :',
      itemsOrdered: 'Articles commandés',
      productUnit: 'produit(s)',
      amountPaid: 'Montant réglé',
      pointsUsed: 'Points utilisés',
      pointsEarned: 'Points gagnés',
      newBalance: 'Nouveau solde fidélité',
      viewOrderCta: 'Voir ma commande dans mon profil',
      continueShopping: 'Continuer mes achats',
    },
    footer: {
      tagline:
        'La perfection dans les détails. Coiffure de précision, rituels barbe à la serviette chaude et soins masculins essentiels à Douala.',
      studioTitle: 'Studio Douala',
      navTitle: 'Navigation',
      about: 'À propos',
      services: 'Prestations',
      book: 'Prendre Rendez-vous',
      store: 'Boutique',
      loyalty: 'Programme Fidélité',
      rights: (year: number) =>
        `© ${year} TP Barber Douala. Tous droits réservés.`,
      adminPortal: 'Portail Admin',
    },
    profile: {
      guardTitle: 'Accédez à votre espace client',
      guardDesc:
        'Connectez-vous pour suivre vos commandes boutique, consulter votre solde de points de fidélité et gérer vos rendez-vous à Douala.',
      signInBtn: 'Se connecter',
      backHomeBtn: "Retour à l'accueil TP Barber",
      sidebarSubtitle: 'Espace Client · Douala',
      navOverview: 'Mon Profil',
      navOrders: 'Mes commandes',
      navLoyalty: 'Points de fidélité',
      navAppointments: 'Mes rendez-vous',
      storeLink: 'Boutique TP Barber',
      backSite: 'Retour au site',
      signOut: 'Se déconnecter',
      headerEyebrow: 'TP Barber · Espace Client',
      shopBtn: 'Boutique',
      bookBtn: 'Réserver',
      kpiPoints: 'Points de fidélité',
      kpiShopValue: 'Valeur boutique :',
      kpiOrders: 'Mes commandes',
      kpiViewHistory: "Voir l'historique →",
      kpiUpcoming: 'Rendez-vous à venir',
      kpiTotalSpent: 'Total cumulé :',
      personalInfo: 'Informations personnelles',
      memberSince: (date: string) => `Membre TP Barber depuis ${date}`,
      connectedWith: (p: string) => `${p} connecté`,
      fullName: 'Nom complet',
      emailLabel: 'Adresse e-mail',
      phoneLabel: 'Téléphone Douala (SMS & livraisons)',
      savedBtn: 'Enregistré',
      updateBtn: 'Mettre à jour',
      recentOrders: 'Dernières commandes boutique',
      viewAll: 'Tout afficher →',
      noOrdersTitle: 'Aucune commande boutique pour le moment',
      noOrdersDesc:
        'Vos achats sur la Boutique TP Barber cumulés génèrent automatiquement des points de fidélité.',
      exploreStoreBtn: 'Explorer la Boutique',
      colRef: 'Référence',
      colDate: 'Date',
      colItems: 'Articles',
      colDelivery: 'Réception',
      colAmount: 'Montant',
      colPoints: 'Points',
      colLoyalty: 'Fidélité',
      colStatus: 'Statut',
      colOperation: 'Opération',
      ordersHeader: (n: number) => `Mes commandes (${n})`,
      ordersSubtitle:
        'Retrait au studio Bonamoussadi ou livraison express à Douala.',
      newOrderBtn: 'Nouvelle commande →',
      noOrdersBigTitle: "Vous n'avez pas encore passé de commande",
      noOrdersBigDesc:
        'Découvrez nos huiles à barbe, argiles coiffantes et soins du cuir chevelu formulés pour TP Barber.',
      goStoreBigBtn: 'Accéder à la Boutique TP Barber',
      pickupSalon: 'Retrait Salon Bonamoussadi',
      deliveryDouala: 'Livraison Douala',
      discountPrefix: 'Remise',
      loyaltyBalanceEyebrow: 'Solde Fidélité TP Barber',
      usableInStore: (amt: string) => `= ${amt} utilisables en boutique`,
      loyaltyRuleDesc: (rate: number) =>
        `Vos points de fidélité sont calculés automatiquement selon le montant de vos achats boutique et réservations salon (${rate} FCFA dépensés = 1 PT crédité · 10 PTS = 100 FCFA de réduction).`,
      redeemStoreBtn: 'Utiliser mes points en boutique →',
      currentTier: 'Statut actuel :',
      tierProgress: (pts: number, target: number, next: string) =>
        `${pts} / ${target} PTS vers ${next}`,
      maxTierReached: 'Niveau maximum atteint',
      tierStudio: 'Membre Studio',
      tierPrivilege: 'Membre Privilège',
      tierSignature: 'Membre Signature',
      loyaltyHistoryTitle: 'Historique des points',
      loyaltyEmpty: 'Aucune transaction de fidélité enregistrée pour le moment.',
      reviewThanks:
        "Merci ! Votre avis vérifié est désormais publié sur la page d'accueil TP Barber.",
      apptsHeader: (n: number) => `Mes rendez-vous salon (${n})`,
      apptsSubtitle:
        "Vos points sont automatiquement crédités à l'issue de chaque prestation effectuée.",
      bookSlotBtn: 'Réserver un créneau',
      noApptsTitle: 'Aucun rendez-vous enregistré',
      noApptsDesc:
        'Réservez votre prochain rituel au salon TP Barber Bonamoussadi.',
      statusUpcoming: 'À venir',
      statusCompleted: 'Terminé',
      statusCancelled: 'Annulé',
      simulateComplete: (pts: number) =>
        `Simuler visite terminée (+${pts} PTS)`,
      cancelBtn: 'Annuler',
      leaveReviewBtn: 'Laisser un avis vérifié',
      reviewPublished: 'Avis publié',
      rateAria: (n: number) => `Noter ${n} étoiles`,
      reviewPlaceholder: 'Partagez votre expérience au salon TP Barber...',
      publishReviewBtn: "Publier l'avis",
    },
  },
  en: {
    meta: {
      title: 'TP Barber — Precision Grooming Studio & Hair-Care, Douala',
      description:
        'TP Barber — Premier precision grooming studio and hair-care house in Bonamoussadi, Douala.',
    },
    studio: {
      district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
      hours: 'Tue–Sat · 09:00–20:00',
      hoursBooking: 'Tue–Sat, 09:00–18:30',
      locationShort: 'Bonamoussadi · Douala, Cameroon',
    },
    header: {
      homeAria: 'TP Barber Home',
      navAria: 'Primary navigation',
      about: 'About',
      services: 'Services',
      book: 'Book',
      store: 'Store',
      loyalty: 'Loyalty',
      signIn: 'Sign In',
      openBag: (n: number) => `Open shopping bag (${n} items)`,
      profileMenuAria: (name: string) => `Profile menu for ${name}`,
      accountMenuAria: 'Client account menu',
      profile: 'Profile',
      myOrders: 'My Orders',
      loyaltyPoints: 'Loyalty Points',
      signOut: 'Sign Out',
      langSwitchAria: 'Switch website language',
    },
    hero: {
      sectionAria: 'TP Barber Hero',
      imageAlt:
        'TP Barber Douala architectural barber station with precision shears, clippers, straight razor and warm linen towel on travertine stone',
      headline: 'The Precision Era',
      taglineLines: ['Crafting Your', 'Signature Look', 'in Douala'],
      pillarLeft: 'Precision Grooming',
      pillarRight: 'Signature Style',
      description:
        'Architectural fades, eucalyptus hot-towel beard rituals, and rewarding loyalty points on every visit.',
      cta: 'Book Appointment',
    },
    about: {
      imageAlt:
        'TP Barber grooming studio interior in Bonamoussadi, Douala with architectural chair and travertine counter',
      estBadge: 'EST. 2020 • DOUALA',
      flagship: 'Bonamoussadi Flagship',
      eyebrow: 'ABOUT TP BARBER',
      heading: 'Where Architectural Precision Meets Modern Grooming',
      p1: 'Founded in Bonamoussadi in 2020, TP Barber was created to elevate daily grooming in Douala into a calm, architectural ritual. Every cut begins with cranial structure mapping, unhurried consultation, and razor-calibrated symmetry designed to hold its crisp silhouette long after you leave the chair.',
      p2Prefix:
        'From hospital-grade blade sterilization between every guest to botanical hot-towel beard rituals and our small-batch hair-care apothecary, we honor one quiet philosophy:',
      p2Highlight: 'la perfection dans les détails.',
      metrics: [
        {
          value: '+2,500 Cuts',
          label: 'Tailored fades & beard rituals delivered in Bonamoussadi',
        },
        {
          valueSuffix: 'Client Rating',
          label: 'Verified post-appointment impressions across Douala',
        },
        {
          value: '100% Sterilized',
          label: 'Hospital-grade autoclave sanitation between every chair',
        },
      ],
      cta: 'Explore Studio Services',
    },
    services: {
      eyebrow: 'BESPOKE GROOMING MENU',
      heading: 'Crafted Rituals, Tailored Precision',
      scrollHint: 'Scroll to reveal rituals',
      entryEyebrow: '01 — 06 · Signature Rituals',
      entryHint: 'Scroll gently to unveil each grooming ritual ↓',
      selected: 'Selected',
      selectRitual: 'Select Ritual',
      focusAria: (idx: string, name: string) =>
        `Focus ritual ${idx}: ${name}`,
      protocolAria: (name: string) => `${name} in-chair protocol`,
    },
    bookingBand: {
      eyebrow: 'PRIVATE CHAIR RESERVATION',
      heading: 'Reserve Your Chair in Seconds.',
      subtitle:
        'Select your grooming ritual, choose your preferred time in Douala, and earn loyalty points on every visit. Open Tue–Sat, 09:00–18:30.',
      cta: 'Book an Appointment',
      nextAvailable: 'Next available:',
    },
    bookingModal: {
      eyebrow: 'TP BARBER • APPOINTMENT',
      titleConfirmed: 'Appointment Confirmed',
      titleDefault: 'Book Your Session',
      closeAria: 'Close booking dialog',
      reservedIn: 'Your chair is reserved in Bonamoussadi.',
      at: 'at',
      notePrefix: 'Note:',
      ptsUponVisit: 'PTS upon visit',
      viewInProfile: 'View in Client Profile →',
      bookAnother: 'Book Another',
      servicesLabel: 'Services & Styling Request',
      searchPlaceholder: 'Select a service or type what you need...',
      expandAria: 'Expand service list',
      collapseAria: 'Collapse service list',
      listboxAria: 'TP Barber grooming services',
      addCustomNote: (q: string) => `Add custom note: “${q}”`,
      emptySearch: 'Type a service name or a custom styling note.',
      removeServiceAria: (name: string) => `Remove ${name}`,
      removeNoteAria: 'Remove custom note',
      selectDate: 'Select Date',
      openDays: 'Tue–Sat',
      selectTime: 'Select Time',
      graySlotsNote: 'Gray slots reserved',
      slotUnavailable: (slot: string) => `${slot} unavailable`,
      slotSelect: (slot: string) => `Select time slot ${slot}`,
      totalDue: 'Total Due at Studio',
      confirmBtn: 'Confirm Booking',
      guestHint:
        'Sign in with Google or Apple on confirmation — your selection is preserved.',
      errNoService: 'Select at least one grooming service to continue.',
      errNoSlot: 'Choose an available studio time slot.',
      errTakenSlot:
        'That time slot was just reserved. Please pick another available time.',
    },
    storeTeaser: {
      eyebrow: 'Apothecary & Daily Care',
      heading: 'TP Barber Grooming Essentials',
      body: 'Turn your haircut points into daily hair & beard care. Small-batch oils, matte clays, and walnut studio tools formulated for Douala.',
      cta: 'Explore the Store',
      rateBadge: '10 PTS = 100 FCFA Store Credit',
    },
    loyalty: {
      eyebrow: 'TP Barber Loyalty Program',
      heading: 'Every Precision Visit Rewards Your Daily Ritual',
      bookBtn: 'Book a Visit',
      redeemBtn: 'Redeem in Store',
      steps: [
        {
          number: '01.',
          title: 'Book Your Cut',
          description:
            'Reserve your preferred barber slot online for Tuesday through Saturday in Bonamoussadi with transparent FCFA pricing.',
          meta: 'Instant slot confirmation',
        },
        {
          number: '02.',
          title: 'Earn Loyalty Points',
          description:
            'Receive loyalty points automatically based on every studio booking and boutique purchase, tracked live inside your client dashboard.',
          meta: 'Zero expiry for active clients',
        },
        {
          number: '03.',
          title: 'Redeem in Store',
          description:
            'Convert every 10 PTS into 100 FCFA off beard oils, matte clays, clarifying washes, or Douala studio tools at checkout.',
          meta: '10 PTS = 100 FCFA instant credit',
        },
      ],
    },
    testimonials: {
      eyebrow: 'Verified Douala Clients',
      heading: 'Client Impressions',
      verifiedSingular: 'verified review',
      verifiedPlural: 'verified reviews',
      avgAria: (avg: string, count: number) =>
        `Average rating ${avg} out of 5 from ${count} verified reviews`,
      writeReview: 'Write a Verified Review',
      signInReview: 'Sign In to Review Visit',
    },
    store: {
      heroAria: 'TP Barber Grooming Store Hero',
      heroAlt:
        'TP Barber grooming essentials arranged on travertine stone: botanical wash, amber beard oil, matte hair clay, boar-bristle brush and precision comb',
      backToSalon: 'BACK TO SALON',
      storeEyebrow: 'TP BARBER GROOMING STORE',
      headlineLine1: 'Daily Rituals,',
      headlineLine2: 'Engineered.',
      heroDesc:
        'Small-batch formulas and barber-grade tools crafted by TP Barber specialists in Douala—redeemable directly with your haircut loyalty points.',
      shopCta: 'Shop Catalog *',
      rateBadge: 'Redeem Points: 10 PTS = 100 FCFA',
      pickupNote: 'Salon Pickup Free · Bonamoussadi',
      deliveryNote: 'Douala Delivery 1 500 FCFA',
      fastDealAria: 'Fast deal promotion',
      globalFlash: (pct: number) => `Global Flash Deal · -${pct}%`,
      fastDealTag: (pct: number) => `Fast Deal · -${pct}%`,
      expiresIn: 'Ends in',
      remainingPieces: 'pieces left',
      added: '✓ Added',
      quickAdd: '+ Quick Add',
      filterAria: 'Filter store products by category',
      searchLabel: 'Search grooming products',
      searchPlaceholder: 'Search oils, clay, tools...',
      sortBy: 'Sort by',
      sortFeatured: 'Featured',
      sortAsc: 'Price: Low to High',
      sortDesc: 'Price: High to Low',
      emptyTitle: 'No matching grooming essentials found',
      emptyDesc:
        'Try clearing your search filter or exploring all studio categories.',
      resetFilters: 'Reset Filters',
    },
    pdp: {
      shopLabel: 'TP Barber Store',
      notFoundTitle: 'Product not found',
      notFoundDesc:
        'This item is no longer available or the link has changed.',
      backToStore: 'Back to Store',
      breadcrumbAria: 'Product breadcrumb',
      inStock: (n: number) => `In stock (${n})`,
      formulaTail:
        'Small-batch formula crafted to extend the crisp finish of your TP Barber studio visit in Douala, balanced for coastal humidity.',
      decreaseQty: 'Decrease quantity',
      increaseQty: 'Increase quantity',
      added: '✓ Added',
      addToCart: 'Add to Bag',
      pickupFree: 'Free Salon Pickup in Bonamoussadi',
      deliveryDouala: 'Douala Delivery 1 500 FCFA',
      ingredientsTitle: 'Key Actives & Ingredients',
      barberTipTitle: 'TP Barber Application Advice',
      studioSelection: 'Studio Selection',
      completeRitual: 'Complete Your Ritual',
      viewAllCatalog: 'View full catalog →',
      addWishlist: (name: string) => `Add ${name} to favorites`,
      removeWishlist: (name: string) => `Remove ${name} from favorites`,
    },
    cart: {
      drawerAria: 'Shopping Bag Drawer',
      title: 'Your Bag',
      closeAria: 'Close shopping bag',
      emptyTitle: 'Your grooming bag is empty',
      emptyDesc:
        'Add beard oils, styling clays, or studio tools to redeem your TP Barber points.',
      exploreStore: 'Explore the Store',
      unlockedPrefix: 'Signed in as',
      unlockedSuffix: (pts: number) =>
        `Ready for final confirmation (${pts} PTS available).`,
      removeAria: (name: string) => `Remove ${name} from bag`,
      decAria: (name: string) => `Decrease quantity of ${name}`,
      incAria: (name: string) => `Increase quantity of ${name}`,
      fulfillmentLabel: 'Fulfillment Method',
      pickupTitle: 'Salon Pickup',
      pickupSub: 'Free · Bonamoussadi',
      deliveryTitle: 'Douala Delivery',
      redeemTitle: 'Redeem Loyalty Points',
      redeemGuest:
        'Sign in at checkout to redeem your TP Barber loyalty points for instant FCFA discounts.',
      redeemLow: (pts: number) =>
        `You have ${pts} PTS. Earn at least 10 PTS from a visit or order to unlock store discounts.`,
      applying: 'Applying',
      of: 'of',
      maxLabel: (n: number) => `Max ${n} PTS`,
      subtotal: 'Subtotal',
      free: 'Free',
      loyaltyDiscount: (pts: number) => `Loyalty Discount (${pts} PTS)`,
      total: 'Total',
      completeOrder: (amt: string) => `Complete Order · ${amt}`,
      signInCheckout: 'Sign In to Checkout',
    },
    auth: {
      closeAria: 'Close sign in dialog',
      welcome: 'Welcome to TP Barber',
      reasonBooking:
        'Sign in to immediately confirm your selected grooming appointment and start earning loyalty points.',
      reasonCheckout:
        'Sign in to complete your TP Barber store order and unlock loyalty point redemption.',
      reasonGeneral:
        'Access your Douala studio appointments, loyalty points wallet, and grooming store orders.',
      preservedTitle: 'Appointment Selection Preserved',
      preservedAt: 'at',
      serviceSingular: 'service',
      servicePlural: 'services',
      googleBtn: 'Continue with Google',
      appleBtn: 'Continue with Apple',
      footerNote:
        'Instant studio profile access · 120 PTS welcome balance included for members.',
    },
    purchaseSuccess: {
      closeAria: 'Close order confirmation',
      paidBadge: 'Payment confirmed',
      confirmedTitle: (id: string) => `Order #${id} confirmed`,
      statusLabel: 'Status:',
      itemsOrdered: 'Items ordered',
      productUnit: 'item(s)',
      amountPaid: 'Amount paid',
      pointsUsed: 'Points redeemed',
      pointsEarned: 'Points earned',
      newBalance: 'New loyalty balance',
      viewOrderCta: 'View order in my profile',
      continueShopping: 'Continue shopping',
    },
    footer: {
      tagline:
        'La perfection dans les détails. Precision grooming architecture, hot-towel beard rituals, and curated hair-care essentials in Douala.',
      studioTitle: 'Douala Studio',
      navTitle: 'Navigation',
      about: 'About Us',
      services: 'Services',
      book: 'Book Appointment',
      store: 'Store',
      loyalty: 'Loyalty Program',
      rights: (year: number) =>
        `© ${year} TP Barber Douala. All rights reserved.`,
      adminPortal: 'Admin Portal',
    },
    profile: {
      guardTitle: 'Access your client dashboard',
      guardDesc:
        'Sign in to track your store orders, check your loyalty points balance, and manage your Douala appointments.',
      signInBtn: 'Sign In',
      backHomeBtn: 'Back to TP Barber Home',
      sidebarSubtitle: 'Client Space · Douala',
      navOverview: 'My Profile',
      navOrders: 'My Orders',
      navLoyalty: 'Loyalty Points',
      navAppointments: 'My Appointments',
      storeLink: 'TP Barber Store',
      backSite: 'Back to website',
      signOut: 'Sign Out',
      headerEyebrow: 'TP Barber · Client Space',
      shopBtn: 'Store',
      bookBtn: 'Book',
      kpiPoints: 'Loyalty Points',
      kpiShopValue: 'Store value:',
      kpiOrders: 'My Orders',
      kpiViewHistory: 'View history →',
      kpiUpcoming: 'Upcoming Visits',
      kpiTotalSpent: 'Total spent:',
      personalInfo: 'Personal Information',
      memberSince: (date: string) => `TP Barber member since ${date}`,
      connectedWith: (p: string) => `${p} connected`,
      fullName: 'Full Name',
      emailLabel: 'Email Address',
      phoneLabel: 'Douala Phone (SMS & deliveries)',
      savedBtn: 'Saved',
      updateBtn: 'Update',
      recentOrders: 'Recent Store Orders',
      viewAll: 'View all →',
      noOrdersTitle: 'No store orders yet',
      noOrdersDesc:
        'Your TP Barber store purchases automatically accumulate loyalty points.',
      exploreStoreBtn: 'Explore Store',
      colRef: 'Reference',
      colDate: 'Date',
      colItems: 'Items',
      colDelivery: 'Fulfillment',
      colAmount: 'Amount',
      colPoints: 'Points',
      colLoyalty: 'Loyalty',
      colStatus: 'Status',
      colOperation: 'Transaction',
      ordersHeader: (n: number) => `My Orders (${n})`,
      ordersSubtitle:
        'Free pickup at Bonamoussadi studio or express delivery in Douala.',
      newOrderBtn: 'New Order →',
      noOrdersBigTitle: 'You have not placed an order yet',
      noOrdersBigDesc:
        'Discover our beard oils, matte styling clays, and scalp care essentials formulated for TP Barber.',
      goStoreBigBtn: 'Go to TP Barber Store',
      pickupSalon: 'Bonamoussadi Salon Pickup',
      deliveryDouala: 'Douala Delivery',
      discountPrefix: 'Discount',
      loyaltyBalanceEyebrow: 'TP Barber Loyalty Balance',
      usableInStore: (amt: string) => `= ${amt} available in store`,
      loyaltyRuleDesc: (rate: number) =>
        `Loyalty points are calculated automatically from your store purchases and studio bookings (${rate} FCFA spent = 1 PT earned · 10 PTS = 100 FCFA discount).`,
      redeemStoreBtn: 'Redeem points in store →',
      currentTier: 'Current tier:',
      tierProgress: (pts: number, target: number, next: string) =>
        `${pts} / ${target} PTS toward ${next}`,
      maxTierReached: 'Top tier unlocked',
      tierStudio: 'Studio Member',
      tierPrivilege: 'Privilege Member',
      tierSignature: 'Signature Member',
      loyaltyHistoryTitle: 'Points History',
      loyaltyEmpty: 'No loyalty transactions recorded yet.',
      reviewThanks:
        'Thank you! Your verified review is now live on the TP Barber homepage.',
      apptsHeader: (n: number) => `My Studio Appointments (${n})`,
      apptsSubtitle:
        'Your loyalty points are automatically credited after each completed visit.',
      bookSlotBtn: 'Book a Slot',
      noApptsTitle: 'No appointments yet',
      noApptsDesc: 'Reserve your next grooming ritual at TP Barber Bonamoussadi.',
      statusUpcoming: 'Upcoming',
      statusCompleted: 'Completed',
      statusCancelled: 'Cancelled',
      simulateComplete: (pts: number) =>
        `Simulate Completed Visit (+${pts} PTS)`,
      cancelBtn: 'Cancel',
      leaveReviewBtn: 'Write a Verified Review',
      reviewPublished: 'Review published',
      rateAria: (n: number) => `Rate ${n} stars`,
      reviewPlaceholder: 'Share your experience at TP Barber studio...',
      publishReviewBtn: 'Publish Review',
    },
  },
} as const;

export type UiCopy = (typeof UI_COPY)[AppLanguage];
