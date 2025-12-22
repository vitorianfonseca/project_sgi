export type ProductColor = 'preto' | 'branco' | 'madeira';
export type ProductCategory = 'gira-discos' | 'coluna' | 'hifi';

export interface AudioProduct {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  oldPrice?: number;
  isNew?: boolean;
  discountPercent?: number;
  colors: ProductColor[];
  mainColor: ProductColor;
  rating: number;
  reviewsCount: number;
  shortDescription: string;
  fullDescription?: string;
  technicalSpecs?: string[];
  images: string[];
  deliveryInfo: string;
  configurations?: string[];
}

export const productsAudio: AudioProduct[] = [
  {
    id: "gira-discos-premium-edition",
    name: "Gira-discos Premium Edition",
    brand: "La Redoute Intérieurs",
    category: "gira-discos",
    price: 159.99,
    oldPrice: 199.99,
    discountPercent: 25,
    colors: ["preto", "branco", "madeira"],
    mainColor: "madeira",
    rating: 4.8,
    reviewsCount: 47,
    shortDescription: "Gira-discos premium com design retro-moderno e sistema de som integrado. Qualidade de áudio excepcional.",
    fullDescription: "O Gira-discos Premium Edition é uma peça de design única que combina a estética vintage com tecnologia moderna. Perfeito para audiófilos que valorizam tanto a qualidade sonora quanto o visual. Inclui pré-amplificador integrado, saída USB para digitalização de vinis e sistema de suspensão anti-vibração.",
    technicalSpecs: [
      "Velocidades: 33 1/3 e 45 RPM",
      "Braço em alumínio com contrapeso ajustável",
      "Cápsula Audio-Technica AT91",
      "Pré-amplificador integrado (bypass disponível)",
      "Saída USB para digitalização",
      "Motor DC com controlo de velocidade",
      "Base em MDF de alta densidade",
      "Pés anti-vibração ajustáveis",
      "Dimensões: 45 x 35 x 15 cm",
      "Peso: 6.2 kg"
    ],
    images: ["/assets/gd1.png"],
    deliveryInfo: "Entrega em 3–5 dias úteis",
    configurations: ["Só gira-discos", "Gira-discos + colunas", "Pack completo Hi-Fi"]
  },
  /*
  {
    id: "gira-discos-vintage-pro",
    name: "Gira-discos VintageLine Pro",
    brand: "VintageLine",
    category: "gira-discos",
    price: 229.00,
    oldPrice: 279.00,
    discountPercent: 18,
    colors: ["preto", "madeira"],
    mainColor: "preto",
    rating: 4.6,
    reviewsCount: 89,
    shortDescription: "Gira-discos profissional com acabamento premium e componentes de alta fidelidade.",
    fullDescription: "O VintageLine Pro é o companheiro perfeito para os amantes de vinil mais exigentes. Com um prato de alumínio fundido e motor de correia de precisão, oferece uma reprodução impecável.",
    technicalSpecs: [
      "Velocidades: 33 1/3, 45 e 78 RPM",
      "Prato em alumínio fundido",
      "Motor de correia de precisão",
      "Braço em carbono",
      "Cápsula Ortofon 2M Red"
    ],
    images: ["/assets/product 2.png"],
    deliveryInfo: "Entrega em 5–7 dias úteis",
    configurations: ["Só gira-discos", "Com pré-amplificador"]
  },
  */
  {
    id: "coluna-bt-studio",
    name: "Coluna Bluetooth StudioPro X1",
    brand: "StudioPro",
    category: "coluna",
    price: 89.99,
    isNew: true,
    colors: ["preto", "branco"],
    mainColor: "preto",
    rating: 4.4,
    reviewsCount: 156,
    shortDescription: "Coluna Bluetooth de alta potência com som cristalino e design minimalista.",
    fullDescription: "A StudioPro X1 oferece um som envolvente com 50W de potência, perfeita para qualquer divisão. Conectividade Bluetooth 5.0 e bateria de longa duração.",
    technicalSpecs: [
      "Potência: 50W RMS",
      "Bluetooth 5.0",
      "Bateria: 12h de autonomia",
      "Entrada AUX 3.5mm",
      "Resistência IPX5"
    ],
    images: ["/assets/produto 1.png"],
    deliveryInfo: "Entrega em 2–4 dias úteis"
  },
  {
    id: "sistema-hifi-classic",
    name: "Sistema Hi-Fi Classic 500",
    brand: "La Redoute Intérieurs",
    category: "hifi",
    price: 399.00,
    oldPrice: 499.00,
    discountPercent: 22,
    colors: ["preto"],
    mainColor: "preto",
    rating: 4.7,
    reviewsCount: 34,
    shortDescription: "Sistema Hi-Fi completo com amplificador, leitor de CD e sintonizador FM.",
    fullDescription: "O Classic 500 é um sistema Hi-Fi tradicional para quem valoriza a qualidade sonora acima de tudo. Inclui amplificador de 100W por canal e colunas de coluna.",
    technicalSpecs: [
      "Amplificador: 2x100W RMS",
      "Leitor de CD compatível MP3",
      "Sintonizador FM/AM",
      "Entradas: Phono, AUX, Optical",
      "Colunas de coluna incluídas"
    ],
    images: ["/assets/produto 2.png"],
    deliveryInfo: "Entrega em 7–10 dias úteis"
  },
  {
    id: "gira-discos-entry",
    name: "Gira-discos Starter Edition",
    brand: "La Redoute Intérieurs",
    category: "gira-discos",
    price: 79.99,
    colors: ["preto", "branco"],
    mainColor: "preto",
    rating: 4.0,
    reviewsCount: 312,
    shortDescription: "O primeiro passo no mundo do vinil. Simples, acessível e com qualidade garantida.",
    fullDescription: "Ideal para quem está a começar a sua coleção de vinis. Fácil de usar e com todas as funcionalidades essenciais.",
    technicalSpecs: [
      "Velocidades: 33 1/3 e 45 RPM",
      "Colunas integradas",
      "Saída RCA",
      "Cápsula cerâmica"
    ],
    images: ["/assets/produto 4.png"],
    deliveryInfo: "Entrega em 2–4 dias úteis"
  }
];

export const brands = ["La Redoute Intérieurs", "VintageLine", "StudioPro"];
export const categories: { value: ProductCategory; label: string }[] = [
  { value: "gira-discos", label: "Gira-discos" },
  { value: "coluna", label: "Colunas Bluetooth" },
  { value: "hifi", label: "Sistemas Hi-Fi" }
];
export const colorOptions: { value: ProductColor; label: string }[] = [
  { value: "preto", label: "Preto" },
  { value: "branco", label: "Branco" },
  { value: "madeira", label: "Madeira" }
];