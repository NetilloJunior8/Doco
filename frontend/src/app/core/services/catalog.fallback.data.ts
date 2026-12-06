import {
  Brand,
  Category,
  PageResponse,
  ProductDetail,
  ProductFilter,
  ProductSummary,
  StyleEra
} from '../models/catalog.models';

export const FALLBACK_CATEGORIES: Category[] = [
  {
    id: 1,
    name: 'Playeras Gráficas',
    slug: 'tees',
    description: 'Tees vintage, serigrafías Y2K y colaboraciones de archivo.',
    imageUrl: '/assets/archive/img_5487_2_cutout.webp',
    displayOrder: 1
  },
  {
    id: 2,
    name: 'Camisas & Garage',
    slug: 'camisas',
    description: 'Camisas mecánicas, bowling shirts y workwear button-up.',
    imageUrl: '/assets/archive/img_5862_cutout.webp',
    displayOrder: 2
  },
  {
    id: 3,
    name: 'Outerwear & Chamarras',
    slug: 'outerwear',
    description: 'Chamarras canvas, denim jackets y prendas pesadas de colección.',
    imageUrl: '/assets/archive/img_5870_cutout.webp',
    displayOrder: 3
  },
  {
    id: 4,
    name: 'Sudaderas & Crewnecks',
    slug: 'sudaderas',
    description: 'Crewnecks pesados y felpa vintage.',
    imageUrl: '/assets/archive/img_5902_cutout.webp',
    displayOrder: 4
  },
  {
    id: 5,
    name: 'Sin Mangas & Muscle',
    slug: 'muscle',
    description: 'Tanks y muscle tees de archivo.',
    imageUrl: '/assets/archive/img_5528_2_cutout.webp',
    displayOrder: 5
  },
  {
    id: 6,
    name: 'Pantalones & Denim',
    slug: 'pantalones',
    description: 'Denim carpintero, pantalones de trabajo y baggy vintage.',
    imageUrl: '/assets/archive/img_5913_cutout.webp',
    displayOrder: 6
  }
];

export const FALLBACK_BRANDS: Brand[] = [
  { id: 1, name: 'Ed Hardy', slug: 'ed-hardy', originCountry: 'US', featured: true },
  { id: 2, name: 'Christian Audigier', slug: 'christian-audigier', originCountry: 'US', featured: true },
  { id: 3, name: 'SAD BOYZ', slug: 'sad-boyz', originCountry: 'MX', featured: true },
  { id: 4, name: 'Diesel', slug: 'diesel', originCountry: 'IT', featured: true },
  { id: 5, name: 'Harley-Davidson', slug: 'harley-davidson', originCountry: 'US', featured: true },
  { id: 6, name: 'Southpole', slug: 'southpole', originCountry: 'US', featured: true },
  { id: 7, name: 'Nike', slug: 'nike', originCountry: 'US', featured: true },
  { id: 8, name: 'Misfits', slug: 'misfits', originCountry: 'US', featured: false },
  { id: 9, name: 'West Coast Choppers', slug: 'west-coast-choppers', originCountry: 'US', featured: true },
  { id: 10, name: 'Fox Racing', slug: 'fox-racing', originCountry: 'US', featured: false },
  { id: 11, name: 'Versace', slug: 'versace', originCountry: 'IT', featured: true },
  { id: 12, name: 'Von Dutch', slug: 'von-dutch', originCountry: 'US', featured: true },
  { id: 13, name: 'Ecko Unltd.', slug: 'ecko-unltd', originCountry: 'US', featured: true },
  { id: 14, name: 'Umbro', slug: 'umbro', originCountry: 'UK', featured: false },
  { id: 15, name: 'Cookies', slug: 'cookies', originCountry: 'US', featured: true },
  { id: 16, name: 'CDG PLAY', slug: 'cdg-play', originCountry: 'JP', featured: true },
  { id: 17, name: 'Puma', slug: 'puma', originCountry: 'DE', featured: false },
  { id: 18, name: 'True Religion', slug: 'true-religion', originCountry: 'US', featured: true },
  { id: 19, name: "Levi's", slug: 'levis', originCountry: 'US', featured: true },
  { id: 20, name: 'Vans', slug: 'vans', originCountry: 'US', featured: false },
  { id: 21, name: 'Jordan', slug: 'jordan', originCountry: 'US', featured: true },
  { id: 22, name: 'Affliction', slug: 'affliction', originCountry: 'US', featured: true },
  { id: 23, name: 'Polo Ralph Lauren', slug: 'polo-ralph-lauren', originCountry: 'US', featured: true },
  { id: 24, name: 'Scarface', slug: 'scarface', originCountry: 'US', featured: false }
];

export const FALLBACK_PRODUCTS: ProductDetail[] = [
  // ==========================================
  // PLAYERAS GRAFICAS (TS-001 a TS-019)
  // ==========================================
  {
    id: 1,
    sku: 'TS-001',
    title: 'Ed Hardy Archival Snake & Skull Tattoo Tee',
    slug: 'ed-hardy-archival-snake-and-skull-tattoo-tee-ts-001',
    description: 'Playera vintage de archivo Don Ed Hardy con estampado completo de serpiente y calavera, tipografia gotica en foil dorado y detalle en cuello.',
    priceMxn: 1350,
    compareAtPriceMxn: 1650,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 72cm · Hombro 50cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5487_2_cutout.webp', altText: 'Frente Ed Hardy Snake Skull', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5490_2_cutout.webp', altText: 'Espalda Ed Hardy Snake Skull', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 2,
    sku: 'TS-002',
    title: 'Ed Hardy Blue Panther & Japanese Koi Fish Tee',
    slug: 'ed-hardy-blue-panther-and-japanese-koi-fish-tee-ts-002',
    description: 'Playera negra Ed Hardy con pantera azul, peces koi tradicionales japoneses y letras goticas signature en la espalda.',
    priceMxn: 1400,
    compareAtPriceMxn: 1750,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 51cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5495_2_cutout.webp', altText: 'Frente Ed Hardy Blue Panther', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5496_2_cutout.webp', altText: 'Espalda Ed Hardy Blue Panther Signature', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 3,
    sku: 'TS-003',
    title: 'Ed Hardy Pierced Hearts & Eagle Monogram Tee',
    slug: 'ed-hardy-pierced-hearts-and-eagle-monogram-tee-ts-003',
    description: 'Playera negra con aguila imperial, corazones atravesados por daga y gran monograma DEH en azul celeste en la espalda.',
    priceMxn: 1450,
    compareAtPriceMxn: 1800,
    sizeLabel: 'L',
    measurements: 'Pecho 58cm · Largo 74cm · Hombro 52cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5501_2_cutout.webp', altText: 'Frente Ed Hardy Pierced Hearts Eagle', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5504_2_cutout.webp', altText: 'Espalda Monograma DEH Celeste', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 4,
    sku: 'TS-004',
    title: 'Christian Audigier Crown & Sacred Heart Crystal Tee',
    slug: 'christian-audigier-crown-and-sacred-heart-crystal-tee-ts-004',
    description: 'Pieza de archivo de alta gama por Christian Audigier. Corona dorada con pedreria de cristal y escudo heraldico Los Angeles en la espalda.',
    priceMxn: 1600,
    compareAtPriceMxn: 2000,
    sizeLabel: 'M',
    measurements: 'Pecho 53cm · Largo 71cm · Hombro 48cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[1],
    images: [
      { imageUrl: '/assets/archive/img_5506_2_cutout.webp', altText: 'Frente Christian Audigier Crown Crystals', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5510_2_cutout.webp', altText: 'Espalda Christian Audigier Los Angeles', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 5,
    sku: 'TS-005',
    title: 'SAD BOYZ x Ed Hardy Virgen de Guadalupe & Cross Tee',
    slug: 'sad-boyz-x-ed-hardy-virgen-de-guadalupe-and-cross-tee-ts-005',
    description: 'Colaboracion exclusiva SAD BOYZ con serigrafia de la Virgen de Guadalupe, rosas rojas intensas y cruz iconica en la espalda.',
    priceMxn: 1550,
    compareAtPriceMxn: 1900,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 50cm',
    styleEra: 'ARCHIVE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[2],
    images: [
      { imageUrl: '/assets/archive/img_5513_2_cutout.webp', altText: 'Frente SAD BOYZ Virgen de Guadalupe', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5520_2_cutout.webp', altText: 'Espalda SAD BOYZ Cruz & Daga', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 6,
    sku: 'TS-006',
    title: 'Ed Hardy 2-in-1 Layered Tiger in Flames Long-Sleeve',
    slug: 'ed-hardy-2-in-1-layered-tiger-in-flames-long-sleeve-ts-006',
    description: 'Playera manga larga estilo 2-en-1 con tigre rugiendo en llamas serigrafiado al frente y mangas dobles sublimadas.',
    priceMxn: 1700,
    compareAtPriceMxn: 2100,
    sizeLabel: 'L',
    measurements: 'Pecho 58cm · Largo 74cm · Manga 65cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5521_2_cutout.webp', altText: 'Frente Ed Hardy Tiger Flames 2-in-1', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5527_2_cutout.webp', altText: 'Espalda Ed Hardy Tiger Flames', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/img_5522_2_cutout.webp', altText: 'Detalle serigrafía tigre en fuego', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 7,
    sku: 'TS-007',
    title: 'Ed Hardy Live Fast Love Hard Red Skull Dagger Tee',
    slug: 'ed-hardy-live-fast-love-hard-red-skull-dagger-tee-ts-007',
    description: 'Playera negra con calavera roja atravesada por daga tattoo, lema Live Fast Love Hard y tipografia gotica al reverso.',
    priceMxn: 1350,
    compareAtPriceMxn: 1650,
    sizeLabel: 'M',
    measurements: 'Pecho 54cm · Largo 72cm · Hombro 49cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5532_2_cutout.webp', altText: 'Frente Ed Hardy Live Fast Red Skull', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5535_2_cutout.webp', altText: 'Espalda Ed Hardy Live Fast Tipografia', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 8,
    sku: 'TS-008',
    title: 'Ed Hardy Red Roaring Panther Gold Script Tee',
    slug: 'ed-hardy-red-roaring-panther-gold-script-tee-ts-008',
    description: 'Playera negra con pantera roja furiosa en serigrafia texturizada y tipografia dorada Don Ed Hardy en espalda.',
    priceMxn: 1350,
    compareAtPriceMxn: 1650,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 73cm · Hombro 50cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5537_2_cutout.webp', altText: 'Frente Ed Hardy Red Roaring Panther', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5540_2_cutout.webp', altText: 'Espalda Ed Hardy Script Tipografia', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 9,
    sku: 'TS-009',
    title: 'Ed Hardy Double Skull & Coiled Snake Tee',
    slug: 'ed-hardy-double-skull-and-coiled-snake-tee-ts-009',
    description: 'Grafica doble calavera con serpiente enroscada, detalles en tonos ocre y tipografia signature al reverso.',
    priceMxn: 1400,
    compareAtPriceMxn: 1700,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 51cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5541_2_cutout.webp', altText: 'Frente Ed Hardy Double Skull Snake', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5544_2_cutout.webp', altText: 'Espalda Ed Hardy Double Skull', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 10,
    sku: 'TS-010',
    title: 'Diesel For Successful Living Box Logo White Tee',
    slug: 'diesel-for-successful-living-box-logo-white-tee-ts-010',
    description: 'Playera blanca original Diesel For Successful Living con bordado fino en pecho y etiqueta de cuello de archivo.',
    priceMxn: 1200,
    compareAtPriceMxn: 1500,
    sizeLabel: 'M',
    measurements: 'Pecho 52cm · Largo 70cm · Hombro 47cm',
    styleEra: 'ARCHIVE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[3],
    images: [
      { imageUrl: '/assets/archive/img_5840_cutout.webp', altText: 'Frente Diesel Box Logo White Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5841_cutout.webp', altText: 'Detalle box logo rojo y etiqueta cuello', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 11,
    sku: 'TS-011',
    title: 'Diesel Red D Embroidered Minimalist White Tee',
    slug: 'diesel-red-d-embroidered-minimalist-white-tee-ts-011',
    description: 'Playera blanca algodon pesado Diesel con emblema D minimalista bordado en hilo rojo en el pecho.',
    priceMxn: 1150,
    compareAtPriceMxn: 1450,
    sizeLabel: 'L',
    measurements: 'Pecho 55cm · Largo 72cm · Hombro 49cm',
    styleEra: 'ARCHIVE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[3],
    images: [
      { imageUrl: '/assets/archive/img_5851_cutout.webp', altText: 'Frente Diesel Red D Embroidered White Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5852_cutout.webp', altText: 'Detalle logo D rojo bordado en pecho', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 12,
    sku: 'TS-012',
    title: 'Harley-Davidson Beartooth Cody Wyoming Biker Graphic Tee',
    slug: 'harley-davidson-beartooth-cody-wyoming-biker-graphic-tee-ts-012',
    description: 'Playera negra Harley-Davidson con arte vintage de concesionario Beartooth Harley-Davidson Cody, Wyoming.',
    priceMxn: 1300,
    compareAtPriceMxn: 1600,
    sizeLabel: 'XL',
    measurements: 'Pecho 62cm · Largo 76cm · Hombro 55cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/img_5867_cutout.webp', altText: 'Frente Harley-Davidson Cody Wyoming Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5866_cutout.webp', altText: 'Espalda Beartooth H-D Dealer Graphic', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 13,
    sku: 'TS-013',
    title: 'Southpole Heavy Embroidered 1991 Archival Black Tee',
    slug: 'southpole-heavy-embroidered-1991-archival-black-tee-ts-013',
    description: 'Playera negra oversize Southpole de los 90s con bordado grueso en relieve SP 1991 y parche autentico.',
    priceMxn: 1250,
    compareAtPriceMxn: 1550,
    sizeLabel: 'XL',
    measurements: 'Pecho 64cm · Largo 78cm · Hombro 57cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[5],
    images: [
      { imageUrl: '/assets/archive/img_5876_cutout.webp', altText: 'Frente Southpole 1991 Heavy Embroidered Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5877_cutout.webp', altText: 'Detalle serigrafía y cuello Southpole SP', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/img_5878_cutout.webp', altText: 'Detalle parche bordado Southpole 1991', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 14,
    sku: 'TS-014',
    title: 'Misfits Punk Fiend Skull Black Graphic Tee',
    slug: 'misfits-punk-fiend-skull-black-graphic-tee-ts-014',
    description: 'Playera punk rock Misfits con el mitico Fiend Skull en serigrafia blanca contrastada sobre algodon negro premium.',
    priceMxn: 1200,
    compareAtPriceMxn: 1500,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 72cm · Hombro 50cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[7],
    images: [
      { imageUrl: '/assets/archive/img_5903_cutout.webp', altText: 'Frente Misfits Fiend Skull Graphic Tee', sortOrder: 0, primaryImage: true }
    ]
  },
  {
    id: 15,
    sku: 'TS-015',
    title: 'Ed Hardy Love Dies Hard Skull & Bones Black Tee',
    slug: 'ed-hardy-love-dies-hard-skull-and-bones-black-tee-ts-015',
    description: 'Playera negra con calavera tatuada cruzada por huesos, rosas rojas y lema Love Dies Hard al reverso.',
    priceMxn: 1350,
    compareAtPriceMxn: 1650,
    sizeLabel: 'M',
    measurements: 'Pecho 53cm · Largo 71cm · Hombro 48cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/img_5905_cutout.webp', altText: 'Frente Ed Hardy Love Dies Hard Skull', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5908_cutout.webp', altText: 'Espalda Ed Hardy Love Dies Hard Bones', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 16,
    sku: 'TS-016',
    title: 'SAD BOYZ x Ed Hardy Muerte Antes de Deshonor Eagle Tee',
    slug: 'sad-boyz-x-ed-hardy-muerte-antes-de-deshonor-eagle-tee-ts-016',
    description: 'Playera negra SAD BOYZ colaboracion con aguila de guerra y pergamino Muerte Antes de Deshonor en tipografia gotica.',
    priceMxn: 1500,
    compareAtPriceMxn: 1850,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 51cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[2],
    images: [
      { imageUrl: '/assets/archive/img_5909_cutout.webp', altText: 'Frente SAD BOYZ Eagle Muerte Antes de Deshonor', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5912_cutout.webp', altText: 'Espalda SAD BOYZ Eagle Graphic', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 19,
    sku: 'TS-019',
    title: 'Harley-Davidson Yosemite Sam Feeling Lucky Looney Tunes White Tee',
    slug: 'harley-davidson-yosemite-sam-feeling-lucky-white-tee-ts-019',
    description: 'Playera blanca vintage oficial Harley-Davidson en colaboracion con Looney Tunes con Yosemite Sam pistolero y lema Feeling Lucky.',
    priceMxn: 1450,
    compareAtPriceMxn: 1800,
    sizeLabel: 'XL',
    measurements: 'Pecho 61cm · Largo 75cm · Hombro 53cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/img_5858_cutout.webp', altText: 'Frente Harley-Davidson Yosemite Sam Feeling Lucky', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5860_cutout.webp', altText: 'Espalda Orange County Harley-Davidson Dealer', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/img_5859_cutout.webp', altText: 'Detalle cuello y serigrafía Yosemite Sam', sortOrder: 2, primaryImage: false }
    ]
  },

  // ==========================================
  // NUEVAS PLAYERAS GRAFICAS (TS-020 a TS-030)
  // ==========================================
  {
    id: 31,
    sku: 'TS-020',
    title: 'Von Dutch Creations Unlimited Vintage Red Graphic Tee',
    slug: 'von-dutch-creations-unlimited-vintage-red-tee-ts-020',
    description: 'Playera roja vintage Von Dutch Creations Unlimited con escudo crest frontal en contraste crema y etiqueta original.',
    priceMxn: 1350,
    compareAtPriceMxn: 1700,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 73cm · Hombro 50cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[11],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts020_front_cutout.webp', altText: 'Frente Von Dutch Creations Unlimited Red Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts020_detail_cutout.webp', altText: 'Detalle cuello y gráfico Von Dutch', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 32,
    sku: 'TS-021',
    title: 'Umbro Tribal Y2K Black Graphic Tee',
    slug: 'umbro-tribal-y2k-black-graphic-tee-ts-021',
    description: 'Playera negra Umbro estilo Y2K con cortes tribales plata en costados y hombros, nueva con etiqueta colgante.',
    priceMxn: 1250,
    compareAtPriceMxn: 1550,
    sizeLabel: 'M',
    measurements: 'Pecho 55cm · Largo 71cm · Hombro 49cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[13],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts021_front_cutout.webp', altText: 'Frente Umbro Tribal Y2K Black Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts021_detail_cutout.webp', altText: 'Detalle etiqueta y logo Umbro', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 33,
    sku: 'TS-022',
    title: 'Ecko Unltd. White Graffiti Tag Archival Tee',
    slug: 'ecko-unltd-white-graffiti-tag-archival-tee-ts-022',
    description: 'Playera blanca Ecko Unltd. con tipografía graffiti gris al frente y diseño UNLTD completo en espalda.',
    priceMxn: 1250,
    compareAtPriceMxn: 1550,
    sizeLabel: 'XL',
    measurements: 'Pecho 60cm · Largo 75cm · Hombro 53cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[12],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts022_front_cutout.webp', altText: 'Frente Ecko Unltd. White Graffiti Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts022_back_cutout.webp', altText: 'Espalda Ecko Unltd. Graffiti', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 34,
    sku: 'TS-023',
    title: 'Cookies International Collage Charcoal Graphic Tee',
    slug: 'cookies-international-collage-charcoal-tee-ts-023',
    description: 'Playera gris carbón lavado Cookies International con collage psicodélico multicolor al frente.',
    priceMxn: 1200,
    compareAtPriceMxn: 1500,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 51cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[14],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts023_front_cutout.webp', altText: 'Frente Cookies International Charcoal Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts023_detail_cutout.webp', altText: 'Detalle estampado Cookies International', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 35,
    sku: 'TS-024',
    title: 'Cookies Girls Do Cookies Sky Blue Graphic Tee',
    slug: 'cookies-girls-do-cookies-sky-blue-tee-ts-024',
    description: 'Playera azul cielo Cookies con ilustración anime retro y tipografía Girls Do Cookies en azul marino.',
    priceMxn: 1200,
    compareAtPriceMxn: 1500,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 72cm · Hombro 50cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[14],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts024_front_cutout.webp', altText: 'Frente Cookies Sky Blue Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts024_detail_cutout.webp', altText: 'Detalle cuello y gráfico Cookies', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 36,
    sku: 'TS-025',
    title: 'Comme des Garcons PLAY Red Heart Minimalist White Tee',
    slug: 'comme-des-garcons-play-red-heart-white-tee-ts-025',
    description: 'Playera blanca Comme des Garcons PLAY con parche bordado de corazón rojo en pecho y etiqueta original.',
    priceMxn: 1850,
    compareAtPriceMxn: 2300,
    sizeLabel: 'L',
    measurements: 'Pecho 54cm · Largo 71cm · Hombro 48cm',
    styleEra: 'ARCHIVE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[15],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts025_front_cutout.webp', altText: 'Frente Comme des Garcons PLAY White Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts025_detail_cutout.webp', altText: 'Detalle etiqueta PLAY y corazón bordado', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 37,
    sku: 'TS-026',
    title: 'West Coast Choppers Gold & Red Iron Cross Snakes Black Tee',
    slug: 'west-coast-choppers-gold-red-iron-cross-snakes-tee-ts-026',
    description: 'Playera negra West Coast Choppers con cruz Iron Cross amarilla/roja al frente y serpientes en la espalda.',
    priceMxn: 1400,
    compareAtPriceMxn: 1750,
    sizeLabel: 'XL',
    measurements: 'Pecho 60cm · Largo 75cm · Hombro 53cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts026_front_cutout.webp', altText: 'Frente WCC Gold & Red Iron Cross Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts026_back_cutout.webp', altText: 'Espalda WCC Serpientes y Cruz', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_ts026_detail_cutout.webp', altText: 'Detalle cuello y pecho WCC', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 38,
    sku: 'TS-027',
    title: 'Misfits Classic Logo & Back Fiend Skull Black Tee',
    slug: 'misfits-classic-logo-back-fiend-skull-black-tee-ts-027',
    description: 'Playera negra Misfits con tipografía clásica al frente y Fiend Skull gigante en la espalda.',
    priceMxn: 1250,
    compareAtPriceMxn: 1550,
    sizeLabel: 'M',
    measurements: 'Pecho 54cm · Largo 71cm · Hombro 48cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[7],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts027_front_cutout.webp', altText: 'Frente Misfits Classic Logo Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts027_back_cutout.webp', altText: 'Espalda Misfits Fiend Skull', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_ts027_detail_cutout.webp', altText: 'Detalle cuello y estampado Misfits', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 39,
    sku: 'TS-028',
    title: 'Cookies Blue Camo Box Script Black Tee',
    slug: 'cookies-blue-camo-box-script-black-tee-ts-028',
    description: 'Playera negra Cookies SF con tipografía clásica en relleno camo azul al frente.',
    priceMxn: 1150,
    compareAtPriceMxn: 1450,
    sizeLabel: 'L',
    measurements: 'Pecho 57cm · Largo 73cm · Hombro 51cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[14],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts028_front_cutout.webp', altText: 'Frente Cookies Blue Camo Black Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts028_detail_cutout.webp', altText: 'Detalle cuello y logo Cookies', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 40,
    sku: 'TS-029',
    title: 'Ecko Unltd. White Tribal Flames & Dragon Tee',
    slug: 'ecko-unltd-white-tribal-flames-dragon-tee-ts-029',
    description: 'Playera blanca Ecko Unltd. con aplicaciones y flamas tribales al frente y dragón en la espalda.',
    priceMxn: 1350,
    compareAtPriceMxn: 1700,
    sizeLabel: 'L',
    measurements: 'Pecho 58cm · Largo 74cm · Hombro 52cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[12],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts029_front_cutout.webp', altText: 'Frente Ecko Unltd. White Tribal Flames Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts029_back_cutout.webp', altText: 'Espalda Ecko Unltd. Dragon & Flames', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_ts029_detail_cutout.webp', altText: 'Detalle pecho Ecko Unltd.', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 41,
    sku: 'TS-030',
    title: 'Scarface Tony Montana Classic Logo Black Boxy Tee',
    slug: 'scarface-tony-montana-classic-logo-black-tee-ts-030',
    description: 'Playera negra corte boxy Scarface con logotipo rojo/blanco al frente y retrato clásico de Tony Montana en espalda.',
    priceMxn: 1400,
    compareAtPriceMxn: 1750,
    sizeLabel: 'XL',
    measurements: 'Pecho 62cm · Largo 72cm · Hombro 55cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[0],
    brand: FALLBACK_BRANDS[23],
    images: [
      { imageUrl: '/assets/archive/ropa2_ts030_front_cutout.webp', altText: 'Frente Scarface Classic Logo Black Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_ts030_back_cutout.webp', altText: 'Espalda Scarface Tony Montana', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_ts030_detail_cutout.webp', altText: 'Detalle cuello y logo Scarface', sortOrder: 2, primaryImage: false }
    ]
  },

  // ==========================================
  // SUDADERAS & HOODIES (S-002 a S-008)
  // ==========================================
  {
    id: 21,
    sku: 'S-002',
    title: 'Gianni Versace Green Tropical Palm Embroidered Crewneck',
    slug: 'gianni-versace-green-tropical-palm-embroidered-crewneck-s-002',
    description: 'Crewneck de lujo Gianni Versace con patron botanico de palmeras tropicales en tonalidades esmeralda y firma bordada en relieve al frente.',
    priceMxn: 2800,
    compareAtPriceMxn: 3500,
    sizeLabel: 'M',
    measurements: 'Pecho 56cm · Largo 70cm · Hombro 50cm',
    styleEra: 'ARCHIVE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[10],
    images: [
      { imageUrl: '/assets/archive/img_5853_cutout.webp', altText: 'Frente Gianni Versace Green Tropical Crewneck', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5854_cutout.webp', altText: 'Detalle bordado firma y cuello Versace', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 42,
    sku: 'S-003',
    title: 'Puma Worldwide Panther & Flames Sleeve Black Hoodie',
    slug: 'puma-worldwide-panther-flames-sleeve-black-hoodie-s-003',
    description: 'Sudadera negra Puma Worldwide con logotipo frontal bordado, flamas rojas en mangas y pantera gráfica en la espalda.',
    priceMxn: 1750,
    compareAtPriceMxn: 2200,
    sizeLabel: 'L',
    measurements: 'Pecho 62cm · Largo 72cm · Manga 63cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[16],
    images: [
      { imageUrl: '/assets/archive/ropa2_s003_front_cutout.webp', altText: 'Frente Puma Worldwide Flames Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s003_back_cutout.webp', altText: 'Espalda Puma Worldwide Pantera', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s003_detail_cutout.webp', altText: 'Detalle pecho y etiqueta Puma', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 43,
    sku: 'S-004',
    title: 'Ed Hardy Los Angeles Tiger & DEH Red Hoodie',
    slug: 'ed-hardy-los-angeles-tiger-deh-red-hoodie-s-004',
    description: 'Sudadera roja Don Ed Hardy con tigre frontal, tipografía Los Angeles en manga y letras DEH en la espalda.',
    priceMxn: 2100,
    compareAtPriceMxn: 2600,
    sizeLabel: 'L',
    measurements: 'Pecho 61cm · Largo 73cm · Manga 64cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/ropa2_s004_front_cutout.webp', altText: 'Frente Ed Hardy Red Tiger Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s004_back_cutout.webp', altText: 'Espalda Ed Hardy DEH Red Hoodie', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s004_detail_cutout.webp', altText: 'Detalle tigre y manga Los Angeles', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 44,
    sku: 'S-005',
    title: 'True Religion Brand Jeans Heather Gray Zip Hoodie',
    slug: 'true-religion-brand-jeans-heather-gray-zip-hoodie-s-005',
    description: 'Sudadera con cierre True Religion tono gris jaspe con herradura bordada en pecho y gráfico Buda clásico en espalda.',
    priceMxn: 1950,
    compareAtPriceMxn: 2450,
    sizeLabel: 'L',
    measurements: 'Pecho 60cm · Largo 72cm · Manga 63cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[17],
    images: [
      { imageUrl: '/assets/archive/ropa2_s005_front_cutout.webp', altText: 'Frente True Religion Gray Zip Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s005_back_cutout.webp', altText: 'Espalda True Religion Buda Classic', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s005_detail_cutout.webp', altText: 'Detalle etiqueta y herradura True Religion', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 45,
    sku: 'S-006',
    title: 'Ed Hardy Cream Dragon & Love Kills Slowly Hoodie',
    slug: 'ed-hardy-cream-dragon-love-kills-slowly-hoodie-s-006',
    description: 'Sudadera crema Don Ed Hardy con dragón oriental completo al frente, manga Love Kills Slowly y monograma DEH en espalda.',
    priceMxn: 2150,
    compareAtPriceMxn: 2700,
    sizeLabel: 'L',
    measurements: 'Pecho 61cm · Largo 73cm · Manga 64cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[0],
    images: [
      { imageUrl: '/assets/archive/ropa2_s006_front_cutout.webp', altText: 'Frente Ed Hardy Cream Dragon Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s006_back_cutout.webp', altText: 'Espalda Ed Hardy DEH Cream Hoodie', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s006_detail1_cutout.webp', altText: 'Detalle manga Love Kills Slowly', sortOrder: 2, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s006_detail2_cutout.webp', altText: 'Detalle cuello y etiqueta Ed Hardy', sortOrder: 3, primaryImage: false }
    ]
  },
  {
    id: 46,
    sku: 'S-007',
    title: 'West Coast Choppers Black Flames & Iron Cross Hoodie',
    slug: 'west-coast-choppers-black-flames-iron-cross-hoodie-s-007',
    description: 'Sudadera negra West Coast Choppers Long Beach CA con flamas rojas en mangas, cruz Iron Cross frontal y espalda completa.',
    priceMxn: 2050,
    compareAtPriceMxn: 2550,
    sizeLabel: 'XL',
    measurements: 'Pecho 64cm · Largo 75cm · Manga 65cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/ropa2_s007_front_cutout.webp', altText: 'Frente WCC Black Flames Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s007_back_cutout.webp', altText: 'Espalda WCC Long Beach CA Flames', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s007_detail1_cutout.webp', altText: 'Detalle manga flamas rojas WCC', sortOrder: 2, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s007_detail2_cutout.webp', altText: 'Detalle pecho Iron Cross WCC', sortOrder: 3, primaryImage: false }
    ]
  },
  {
    id: 47,
    sku: 'S-008',
    title: 'West Coast Choppers White Iron Cross Sleeves Hoodie',
    slug: 'west-coast-choppers-white-iron-cross-sleeves-hoodie-s-008',
    description: 'Sudadera blanca West Coast Choppers Long Beach CA con cruces Iron Cross seriadas en ambas mangas y estampado negro contrastado.',
    priceMxn: 2050,
    compareAtPriceMxn: 2550,
    sizeLabel: 'XL',
    measurements: 'Pecho 64cm · Largo 75cm · Manga 65cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[3],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/ropa2_s008_front_cutout.webp', altText: 'Frente WCC White Hoodie', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_s008_back_cutout.webp', altText: 'Espalda WCC Long Beach CA White', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s008_detail1_cutout.webp', altText: 'Detalle manga cruces Iron Cross', sortOrder: 2, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_s008_detail2_cutout.webp', altText: 'Detalle pecho Iron Cross WCC', sortOrder: 3, primaryImage: false }
    ]
  },

  // ==========================================
  // CAMISAS & GARAGE (SH-001 a SH-006)
  // ==========================================
  {
    id: 22,
    sku: 'SH-001',
    title: 'Fox Racing Gradient Stripe Tech Polo Shirt',
    slug: 'fox-racing-gradient-stripe-tech-polo-shirt-sh-001',
    description: 'Polo técnico Fox Racing con franjas degradadas deportivas, cuello estructurado y tejido respirable de alto rendimiento.',
    priceMxn: 1100,
    compareAtPriceMxn: 1400,
    sizeLabel: 'L',
    measurements: 'Pecho 58cm · Largo 74cm · Hombro 50cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: false,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[9],
    images: [
      { imageUrl: '/assets/archive/img_5843_cutout.webp', altText: 'Frente Fox Racing Gradient Stripe Polo', sortOrder: 0, primaryImage: true }
    ]
  },
  {
    id: 23,
    sku: 'SH-002',
    title: 'Harley-Davidson Technical Utility Long-Sleeve Shirt',
    slug: 'harley-davidson-technical-utility-long-sleeve-shirt-sh-002',
    description: 'Camisa utilitaria técnica manga larga Harley-Davidson con bolsillos de fuelle frontales, solapa ventilada y parches bordados.',
    priceMxn: 1750,
    compareAtPriceMxn: 2200,
    sizeLabel: 'XL',
    measurements: 'Pecho 64cm · Largo 78cm · Manga 65cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/img_5846_cutout.webp', altText: 'Frente Harley-Davidson Technical Utility Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5847_cutout.webp', altText: 'Detalle cuello y solapa ventilada Harley-Davidson', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 24,
    sku: 'SH-003',
    title: 'Harley-Davidson Steel Blue Workwear Garage Shirt',
    slug: 'harley-davidson-steel-blue-workwear-garage-shirt-sh-003',
    description: 'Camisa mecanica original Harley-Davidson tono azul acero con botones grabados, bordado de taller y corte recto clásico.',
    priceMxn: 1650,
    compareAtPriceMxn: 2000,
    sizeLabel: 'L',
    measurements: 'Pecho 60cm · Largo 76cm · Hombro 52cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/img_5855_cutout.webp', altText: 'Frente Harley-Davidson Steel Blue Garage Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5857_cutout.webp', altText: 'Espalda Harley-Davidson Steel Blue Garage', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 25,
    sku: 'SH-004',
    title: 'Harley-Davidson Rust Orange Skull Stripe Garage Button-Up',
    slug: 'harley-davidson-rust-orange-skull-stripe-garage-button-up-sh-004',
    description: 'Camisa de archivo Harley-Davidson en tono naranja óxido con franja negra al pecho, calavera Willie G y bordados retro.',
    priceMxn: 1700,
    compareAtPriceMxn: 2100,
    sizeLabel: 'L',
    measurements: 'Pecho 61cm · Largo 77cm · Hombro 53cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/img_5862_cutout.webp', altText: 'Frente Harley-Davidson Rust Orange Garage Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5864_cutout.webp', altText: 'Detalle franja Willie G Skull y bordado', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 26,
    sku: 'SH-005',
    title: 'West Coast Choppers Long Beach CA Est. 1992 Mechanic Shirt',
    slug: 'west-coast-choppers-long-beach-mechanic-shirt-sh-005',
    description: 'Camisa mecanica negra West Coast Choppers con bordado plateado Long Beach CA Est. 1992 y cruz de malta en la espalda.',
    priceMxn: 1800,
    compareAtPriceMxn: 2300,
    sizeLabel: 'XL',
    measurements: 'Pecho 63cm · Largo 78cm · Hombro 55cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/img_5913_cutout.webp', altText: 'Frente West Coast Choppers Mechanic Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5915_cutout.webp', altText: 'Espalda West Coast Choppers Long Beach CA', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 27,
    sku: 'SH-006',
    title: 'Jesse James Work Wear West Coast Choppers MC Club Garage Shirt',
    slug: 'jesse-james-work-wear-wcc-mc-club-garage-shirt-sh-006',
    description: 'Camisa pesada de trabajo Jesse James Work Wear con botones metalicos reforzados, parches de club y logo en espalda.',
    priceMxn: 1850,
    compareAtPriceMxn: 2400,
    sizeLabel: 'XL',
    measurements: 'Pecho 65cm · Largo 79cm · Hombro 56cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/img_5937_cutout.webp', altText: 'Frente Jesse James Work Wear Garage Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5949_2_cutout.webp', altText: 'Espalda Jesse James MC Club Patch', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/img_5939_cutout.webp', altText: 'Detalle etiqueta autenticidad WCC', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 48,
    sku: 'SH-007',
    title: 'OTW by Vans Rust Orange Utility Work Shirt',
    slug: 'otw-by-vans-rust-orange-utility-work-shirt-sh-007',
    description: 'Camisa utilitaria OTW by Vans color naranja óxido con costuras frontales verticales reforzadas y etiqueta tejida.',
    priceMxn: 1450,
    compareAtPriceMxn: 1850,
    sizeLabel: 'M',
    measurements: 'Pecho 56cm · Largo 73cm · Hombro 49cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[19],
    images: [
      { imageUrl: '/assets/archive/ropa2_sh007_front_cutout.webp', altText: 'Frente OTW by Vans Orange Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_sh007_detail_cutout.webp', altText: 'Detalle etiqueta OTW by Vans', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 49,
    sku: 'SH-008',
    title: 'Jordan Twenty3 Deloris Flight School Olive Long-Sleeve Polo',
    slug: 'jordan-twenty3-deloris-flight-school-olive-polo-sh-008',
    description: 'Polo rugby manga larga Jordan Flight School color verde olivo con cuello blanco en contraste y parches Twenty3 bordados.',
    priceMxn: 1650,
    compareAtPriceMxn: 2100,
    sizeLabel: 'L',
    measurements: 'Pecho 59cm · Largo 75cm · Manga 64cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[20],
    images: [
      { imageUrl: '/assets/archive/ropa2_sh008_front_cutout.webp', altText: 'Frente Jordan Twenty3 Olive Polo', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_sh008_detail_cutout.webp', altText: 'Detalle cuello y bordados Jordan Flight School', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 50,
    sku: 'SH-009',
    title: 'Affliction Motor Co. Bleached Denim Winged Button-Up',
    slug: 'affliction-motor-co-bleached-denim-button-up-sh-009',
    description: 'Camisa de mezclilla deslavada Affliction Motor Co. con bordado frontal en bolsillo y gráfico alado completo en espalda.',
    priceMxn: 1750,
    compareAtPriceMxn: 2200,
    sizeLabel: 'L',
    measurements: 'Pecho 58cm · Largo 75cm · Hombro 51cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[21],
    images: [
      { imageUrl: '/assets/archive/ropa2_sh009_front_cutout.webp', altText: 'Frente Affliction Bleached Denim Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_sh009_back_cutout.webp', altText: 'Espalda Affliction Motor Co.', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_sh009_detail_cutout.webp', altText: 'Detalle bordado Affliction pecho', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 51,
    sku: 'SH-010',
    title: 'Harley-Davidson Charcoal Tribal Workwear Garage Shirt',
    slug: 'harley-davidson-charcoal-tribal-garage-shirt-sh-010',
    description: 'Camisa mecánica gris carbón Harley-Davidson con bordado frontal, mangas tribales y escudo tribal completo en espalda.',
    priceMxn: 1750,
    compareAtPriceMxn: 2200,
    sizeLabel: 'XL',
    measurements: 'Pecho 63cm · Largo 78cm · Hombro 54cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[1],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/ropa2_sh010_front_cutout.webp', altText: 'Frente Harley-Davidson Charcoal Garage Shirt', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_sh010_back_cutout.webp', altText: 'Espalda Harley-Davidson Tribal', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_sh010_detail_cutout.webp', altText: 'Detalle cuello y bolsillo Harley-Davidson', sortOrder: 2, primaryImage: false }
    ]
  },

  // ==========================================
  // OUTERWEAR & CHAMARRAS (JK-001 a JK-005)
  // ==========================================
  {
    id: 28,
    sku: 'JK-001',
    title: 'Southpole Authentic Red Denim Trucker Subway Jacket',
    slug: 'southpole-authentic-red-denim-trucker-subway-jacket-jk-001',
    description: 'Chamarra de mezclilla gruesa Southpole en rojo vintage con remaches metalicos, corte boxy de los 90s y bordado SP en espalda.',
    priceMxn: 2400,
    compareAtPriceMxn: 3000,
    sizeLabel: 'XL',
    measurements: 'Pecho 66cm · Largo 74cm · Manga 64cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[2],
    brand: FALLBACK_BRANDS[5],
    images: [
      { imageUrl: '/assets/archive/img_5870_cutout.webp', altText: 'Frente Southpole Red Denim Trucker Jacket', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5874_cutout.webp', altText: 'Espalda Southpole Denim Trucker Subway', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 29,
    sku: 'JK-002',
    title: 'West Coast Choppers Motorcycle Co. Heavy Canvas Work Jacket',
    slug: 'west-coast-choppers-heavy-canvas-work-jacket-jk-002',
    description: 'Chamarra pesada de lona de algodon estilo carhartt por West Coast Choppers. Forro termico, cierres reforzados y bordados en pecho.',
    priceMxn: 2600,
    compareAtPriceMxn: 3200,
    sizeLabel: 'XL',
    measurements: 'Pecho 67cm · Largo 76cm · Manga 66cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[2],
    brand: FALLBACK_BRANDS[8],
    images: [
      { imageUrl: '/assets/archive/img_5933_cutout.webp', altText: 'Frente West Coast Choppers Heavy Canvas Jacket', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5936_cutout.webp', altText: 'Espalda WCC Motorcycle Co Heavy Canvas', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 52,
    sku: 'JK-003',
    title: 'Vintage Cuero Legitimo Brown Leather Bomber Jacket',
    slug: 'vintage-cuero-legitimo-brown-leather-bomber-jacket-jk-003',
    description: 'Chamarra bomber vintage de piel genuina café oscuro con múltiples bolsillos cargo frontales, forro interior y placa metálica Cuero Legítimo.',
    priceMxn: 2950,
    compareAtPriceMxn: 3700,
    sizeLabel: 'L',
    measurements: 'Pecho 63cm · Largo 69cm · Manga 63cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[2],
    brand: FALLBACK_BRANDS[4],
    images: [
      { imageUrl: '/assets/archive/ropa2_jk003_front_cutout.webp', altText: 'Frente Chamarra de Piel Café Bomber', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_jk003_detail_cutout.webp', altText: 'Detalle placa Cuero Legítimo y forro', sortOrder: 1, primaryImage: false }
    ]
  },
  {
    id: 53,
    sku: 'JK-004',
    title: "Levi's Work To Be Done Hooded Denim Canvas Jacket",
    slug: 'levis-work-to-be-done-hooded-denim-jacket-jk-004',
    description: "Chamarra de mezclilla con capucha Levi's Workwear estilo Detroit con parche Work To Be Done y etiqueta de piel interior.",
    priceMxn: 2550,
    compareAtPriceMxn: 3150,
    sizeLabel: 'L',
    measurements: 'Pecho 64cm · Largo 71cm · Manga 64cm',
    styleEra: 'WORKWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[2],
    brand: FALLBACK_BRANDS[18],
    images: [
      { imageUrl: '/assets/archive/ropa2_jk004_front_cutout.webp', altText: "Frente Levi's Hooded Denim Work Jacket", sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_jk004_detail1_cutout.webp', altText: 'Detalle parche Work To Be Done', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_jk004_detail2_cutout.webp', altText: "Detalle etiqueta piel Levi Strauss & Co.", sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 54,
    sku: 'JK-005',
    title: 'Polo by Ralph Lauren White Zip Harrington Jacket',
    slug: 'polo-by-ralph-lauren-white-zip-harrington-jacket-jk-005',
    description: 'Chamarra Harrington clásica Polo by Ralph Lauren en algodón blanco marfil con cierre metálico y pony bordado en pecho.',
    priceMxn: 2350,
    compareAtPriceMxn: 2900,
    sizeLabel: 'L',
    measurements: 'Pecho 61cm · Largo 68cm · Manga 63cm',
    styleEra: 'VINTAGE',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[2],
    brand: FALLBACK_BRANDS[22],
    images: [
      { imageUrl: '/assets/archive/ropa2_jk005_front_cutout.webp', altText: 'Frente Polo Ralph Lauren White Zip Jacket', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_jk005_detail1_cutout.webp', altText: 'Detalle cuello y etiqueta Polo by Ralph Lauren', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/ropa2_jk005_detail2_cutout.webp', altText: 'Detalle bordado pony Polo Ralph Lauren', sortOrder: 2, primaryImage: false }
    ]
  },

  // ==========================================
  // SIN MANGAS & MUSCLE (TT-001 a TT-002)
  // ==========================================
  {
    id: 30,
    sku: 'TT-001',
    title: 'SAD BOYZ x Ed Hardy Dragon Roses Sleeveless Muscle Tee',
    slug: 'sad-boyz-x-ed-hardy-dragon-roses-sleeveless-muscle-tee-tt-001',
    description: 'Muscle tee sin mangas colaboracion SAD BOYZ x Don Ed Hardy con dragon oriental, rosas tattoo y letras goticas al reverso.',
    priceMxn: 1300,
    compareAtPriceMxn: 1600,
    sizeLabel: 'L',
    measurements: 'Pecho 56cm · Largo 73cm · Sisa 30cm',
    styleEra: 'STREETWEAR',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #01',
    featured: true,
    category: FALLBACK_CATEGORIES[4],
    brand: FALLBACK_BRANDS[2],
    images: [
      { imageUrl: '/assets/archive/img_5528_2_cutout.webp', altText: 'Frente SAD BOYZ Dragon Roses Muscle Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/img_5531_2_cutout.webp', altText: 'Espalda SAD BOYZ Dragon Roses Tipografia', sortOrder: 1, primaryImage: false },
      { imageUrl: '/assets/archive/img_5529_2_cutout.webp', altText: 'Detalle serigrafía dragon y rosas', sortOrder: 2, primaryImage: false }
    ]
  },
  {
    id: 55,
    sku: 'TT-002',
    title: 'Ecko Unltd. Charcoal Tribal Sleeveless Muscle Tee',
    slug: 'ecko-unltd-charcoal-tribal-sleeveless-muscle-tee-tt-002',
    description: 'Playera sin mangas gris carbón Ecko Unltd. con gráfico tribal negro al frente y logo del rinoceronte.',
    priceMxn: 1150,
    compareAtPriceMxn: 1450,
    sizeLabel: 'M',
    measurements: 'Pecho 53cm · Largo 71cm · Sisa 28cm',
    styleEra: 'Y2K',
    conditionGrade: 'MINT_9_10',
    stock: 1,
    dropTag: 'DROP #02',
    featured: true,
    category: FALLBACK_CATEGORIES[4],
    brand: FALLBACK_BRANDS[12],
    images: [
      { imageUrl: '/assets/archive/ropa2_tt002_front_cutout.webp', altText: 'Frente Ecko Unltd. Charcoal Sleeveless Tee', sortOrder: 0, primaryImage: true },
      { imageUrl: '/assets/archive/ropa2_tt002_detail_cutout.webp', altText: 'Detalle etiqueta Ecko Unltd. y gráfico', sortOrder: 1, primaryImage: false }
    ]
  }
];

export function toProductSummary(p: ProductDetail): ProductSummary {
  const primaryImg = p.images.find((i) => i.primaryImage) || p.images[0];
  const secondaryImg = p.images.length > 1 ? p.images[1] : undefined;

  return {
    id: p.id,
    sku: p.sku,
    title: p.title,
    slug: p.slug,
    priceMxn: p.priceMxn,
    compareAtPriceMxn: p.compareAtPriceMxn,
    sizeLabel: p.sizeLabel,
    styleEra: p.styleEra,
    conditionGrade: p.conditionGrade,
    stock: p.stock,
    dropTag: p.dropTag,
    featured: p.featured,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    primaryImageUrl: primaryImg ? primaryImg.imageUrl : '',
    secondaryImageUrl: secondaryImg ? secondaryImg.imageUrl : undefined,
    imagesCount: p.images.length
  };
}

export function getFallbackProductBySlug(slug: string): ProductDetail | undefined {
  const q = slug.toLowerCase().trim();
  return FALLBACK_PRODUCTS.find((p) => p.slug === q || p.sku.toLowerCase() === q);
}

export function filterFallbackProducts(filter: ProductFilter = {}): PageResponse<ProductSummary> {
  let filtered = [...FALLBACK_PRODUCTS];

  if (filter.category) {
    const cat = filter.category.toLowerCase().trim();
    filtered = filtered.filter((p) => p.category.slug === cat || p.category.name.toLowerCase() === cat);
  }

  if (filter.brand) {
    const br = filter.brand.toLowerCase().trim();
    filtered = filtered.filter((p) => p.brand.slug === br || p.brand.name.toLowerCase() === br);
  }

  if (filter.era) {
    filtered = filtered.filter((p) => p.styleEra === filter.era);
  }

  if (filter.size) {
    filtered = filtered.filter((p) => p.sizeLabel.toUpperCase() === filter.size?.toUpperCase());
  }

  if (filter.search) {
    const q = filter.search.toLowerCase().trim();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  if (filter.featuredOnly) {
    filtered = filtered.filter((p) => p.featured);
  }

  if (filter.inStockOnly) {
    filtered = filtered.filter((p) => p.stock > 0);
  }

  const page = typeof filter.page === 'number' && filter.page >= 0 ? filter.page : 0;
  const size = typeof filter.pageSize === 'number' && filter.pageSize > 0 ? filter.pageSize : 48;
  const totalElements = filtered.length;
  const totalPages = Math.ceil(totalElements / size) || 1;

  const start = page * size;
  const paged = filtered.slice(start, start + size);
  const items = paged.map(toProductSummary);

  return {
    items,
    page,
    size,
    totalElements,
    totalPages,
    hasNext: page < totalPages - 1
  };
}
