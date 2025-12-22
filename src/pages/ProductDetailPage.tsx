import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Truck, Shield, RotateCcw, Box, X, Sun, Moon } from 'lucide-react';
import ProductViewer3D from '@/components/product/ProductViewer3D';
import { productsAudio } from '@/data/productsAudio';
import { useCart } from '@/context/CartContext';
import { useFavourites } from '@/context/FavouritesContext';
import Breadcrumb from '@/components/shared/Breadcrumb';
import SectionTitle from '@/components/shared/SectionTitle';
import ProductCard from '@/components/product/ProductCard';
import Button from '@/components/shared/Button';
import ProductPrice from '@/components/product/ProductPrice';
import RatingStars from '@/components/product/RatingStars';
import MaterialSelector from '@/components/product/MaterialSelector';
import QuantitySelector from '@/components/product/QuantitySelector';
import Badge from '@/components/product/Badge';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

// Sample reviews data
const sampleReviews = [
  {
    id: 1,
    title: "Excelente qualidade de som",
    rating: 5,
    author: "João M.",
    location: "Lisboa",
    text: "Surpreendeu-me pela qualidade de construção e pelo som. O design retro encaixa perfeitamente na minha sala.",
    date: "2025-01-15"
  },
  {
    id: 2,
    title: "Bom para começar",
    rating: 4,
    author: "Maria S.",
    location: "Porto",
    text: "Ótimo gira-discos para quem está a começar no mundo do vinil. Fácil de configurar e usar.",
    date: "2025-01-10"
  },
  {
    id: 3,
    title: "Relação qualidade-preço fantástica",
    rating: 4.5,
    author: "Pedro L.",
    location: "Coimbra",
    text: "Pelo preço, é difícil encontrar melhor. As funcionalidades são completas e o acabamento é premium.",
    date: "2024-12-28"
  }
];

const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const product = productsAudio.find(p => p.id === id);
  
  const { addToCart } = useCart();
  const { isFavourite, toggleFavourite } = useFavourites();
  
  // Estados pensados para guardar as escolhas de materiais e ambiente (comentados como trabalho de estudante)
  const [baseMaterial, setBaseMaterial] = useState<'madeira' | 'marmore' | 'plastico'>('madeira'); // Controla o material da base do gira-discos
  const [armMaterial, setArmMaterial] = useState<'aluminio' | 'ouro' | 'plastico'>('plastico'); // Controla o material/acabamento do braço
  const [lightingEnv, setLightingEnv] = useState(true); // true = com iluminação HDRI, false = sem

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const [show3DViewer, setShow3DViewer] = useState(false);

  // Scroll to top when component loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Caminho para o modelo 3D (coloque o seu ficheiro .glb em public/models/)
  // Exemplo: const modelPath = '/models/turntable.glb';
  const modelPath: string | undefined = undefined;

  // Thumbnails locais das imagens dos materiais (ficam em public/materialsImage)
  // Nota (pathing): tudo o que está dentro de "public" pode ser acedido por URL direto,
  // por isso usamos caminhos do tipo "/materialsImage/...".
  const baseMaterialOptions = [
    { label: 'Madeira', value: 'madeira', image: '/materialsImage/Wood094.png' },
    { label: 'Mármore', value: 'marmore', image: '/materialsImage/marble.png' },
    { label: 'Plástico', value: 'plastico', image: '/materialsImage/Plastic006.png' },
  ];

  const armMaterialOptions = [
    { label: 'Plástico', value: 'plastico', image: '/materialsImage/Plastic006.png' },
    { label: 'Ouro', value: 'ouro', image: '/materialsImage/Metal034.png' },
    { label: 'Alumínio', value: 'aluminio', image: '/materialsImage/Metal006.png' },
  ];

  // A iluminação agora é um toggle simples (botão ON/OFF), em vez de 2 thumbnails.

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Produto não encontrado</h1>
        <Link to="/categoria/audio" className="text-sm underline">
          Voltar à categoria Áudio
        </Link>
      </div>
    );
  }

  const favourite = isFavourite(product.id);
  const relatedProducts = productsAudio.filter(p => p.id !== product.id && p.category === product.category).slice(0, 4);

  const handleAddToCart = () => {
    setIsAdding(true);
    // Por enquanto o carrinho continua a guardar a "cor" original do produto (vamos alinhar quando o carrinho suportar materiais)
    addToCart(product.id, product.mainColor, product.configurations?.[0] ?? '', quantity);
    
    toast({
      title: "Adicionado ao cesto",
      description: `${product.name} (${quantity}x) foi adicionado ao seu cesto.`,
    });

    setTimeout(() => setIsAdding(false), 500);
  };

  const handleView3D = () => {
    setShow3DViewer(true);
  };

  const scrollToReviews = () => {
    document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Thumbnails com labels de texto para os 4 presets de câmara
  const viewLabels = ['Front', 'Side 1', 'Side 2', 'Top'];

  return (
    <div className="animate-fade-in">
      {/* Modal 3D Viewer */}
      {show3DViewer && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4">
          <div className="relative w-full max-w-5xl h-[70vh] sm:h-[80vh]">
            <button
              onClick={() => setShow3DViewer(false)}
              className="absolute -top-10 sm:-top-12 right-0 p-2 text-white/80 hover:text-white transition-colors"
            >
              <X className="w-6 sm:w-8 h-6 sm:h-8" />
            </button>
            <div className="w-full h-full rounded-xl overflow-hidden shadow-md ring-1 ring-foreground/10">
              <ProductViewer3D
                modelPath={modelPath}
                productName={product.name}
                viewIndex={selectedImage}
                selectedBaseMaterial={baseMaterial}
                selectedArmMaterial={armMaterial}
                lightingEnabled={lightingEnv}
              />
            </div>
          </div>
        </div>
      )}

      <div className="container mx-auto px-3 sm:px-4">
        <div className="hidden sm:block">
          <Breadcrumb items={[
            { label: 'La Redoute', href: '/' },
            { label: 'Áudio & Hi-Fi', href: '/categoria/audio' },
            { label: product.name },
          ]} />
        </div>

        {/* Main Product Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 mb-8 sm:mb-16">
          {/* Left Column - Viewer 3D + Thumbnails + Descrição + Especificações */}
          <div className="space-y-3 sm:space-y-4">
            {/* 3D Viewer (Main Display) */}
            <div className="relative">
              {/* Badges */}
              {(product.discountPercent || product.isNew) && (
                <div className="absolute top-4 left-4 z-10">
                  {product.discountPercent ? (
                    <Badge type="promo">-{product.discountPercent}%</Badge>
                  ) : (
                    <Badge type="new">Novidade</Badge>
                  )}
                </div>
              )}
              <div className="aspect-square rounded-xl overflow-hidden shadow-md ring-1 ring-foreground/10">
                {product.category === 'gira-discos' ? (
                  <ProductViewer3D
                    modelPath={modelPath}
                    productName={product.name}
                    viewIndex={selectedImage}
                    selectedBaseMaterial={baseMaterial}
                    selectedArmMaterial={armMaterial}
                    lightingEnabled={lightingEnv}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center">
                    <div className="text-center p-8">
                      <Box className="w-16 h-16 mx-auto mb-4 text-muted-foreground/40" />
                      <h3 className="text-2xl font-bold mb-2">Coming Soon</h3>
                      <p className="text-muted-foreground">Visualizador 3D em desenvolvimento</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Thumbnails de vista - só para gira-discos */}
            {product.category === 'gira-discos' && (
            <div className="grid grid-cols-4 gap-3 w-full">
              {viewLabels.map((label, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    'w-full aspect-square rounded-lg border-2 transition-all flex items-center justify-center text-sm font-medium',
                    selectedImage === index 
                      ? 'border-foreground bg-foreground text-background' 
                      : 'border-border bg-secondary/40 text-foreground hover:border-foreground/50'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            )}

          </div>

          {/* Right Column - Product Info */}
          <div className="space-y-4 sm:space-y-6">
            {/* Brand & Title */}
            <div>
              <span className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wider">
                {product.brand}
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mt-1">{product.name}</h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">Ref. {product.id.toUpperCase()}</p>
            </div>

            {/* Rating */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <RatingStars rating={product.rating} size="md" showValue />
              <button 
                onClick={scrollToReviews}
                className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline transition-colors text-left"
              >
                Ver {product.reviewsCount} avaliações
              </button>
            </div>

            {/* Price */}
            <div className="space-y-1">
              <ProductPrice price={product.price} oldPrice={product.oldPrice} size="lg" />
              <p className="text-sm text-muted-foreground">
                Preço válido até 31/12 · IVA incluído
              </p>
              <p className="text-sm text-success font-medium">
                ou 3x {(product.price / 3).toFixed(2)}€ sem juros
              </p>
            </div>

            {/* Material selectors - apenas para gira-discos */}
            {product.category === 'gira-discos' && (
              <>
                {/* Material da base controlado por MaterialSelector (mostra thumbnails das texturas) */}
                <div className="pt-4 border-t border-border">
                  <h3 className="font-medium mb-3">Material da Base</h3>
                  <MaterialSelector
                    options={baseMaterialOptions}
                    selected={baseMaterial}
                    // O MaterialSelector devolve uma string genérica.
                    // Aqui "convertemos" para o tipo do nosso estado (união de strings) para o TypeScript não reclamar.
                    onChange={(value) => setBaseMaterial(value as 'madeira' | 'marmore' | 'plastico')}
                  />
                </div>

                {/* Material do braço controlado por outro selector para diferenciar acabamentos */}
                <div>
                  <h3 className="font-medium mb-3">Material do Braço</h3>
                  <MaterialSelector
                    options={armMaterialOptions}
                    selected={armMaterial}
                    // Mesma ideia: garantimos ao TypeScript que só aceitamos os 3 valores definidos.
                    onChange={(value) => setArmMaterial(value as 'aluminio' | 'ouro' | 'plastico')}
                  />
                </div>

                {/* Ambiente / Iluminação: toggle simples ON/OFF (mais rápido de usar) */}
                <div>
                  <h3 className="font-medium mb-3">Ambiente / Iluminação</h3>
                  <button
                    type="button"
                    onClick={() => setLightingEnv((prev) => !prev)}
                    className="w-full border border-black bg-white text-black rounded-lg py-3 flex items-center justify-center gap-2"
                  >
                    {lightingEnv ? (
                      <>
                        <Sun className="w-4 h-4" />
                        <span className="text-sm font-medium">Iluminação: Ligada</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-4 h-4" />
                        <span className="text-sm font-medium">Iluminação: Desligada</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}

            {/* Quantity */}
            <div>
              <h3 className="font-medium mb-3">Quantidade</h3>
              <QuantitySelector quantity={quantity} onQuantityChange={setQuantity} className="mx-auto" />
            </div>

            {/* Delivery Info */}
            <div className="p-3 sm:p-4 bg-secondary rounded-xl space-y-2 sm:space-y-3">
              <h3 className="font-medium flex items-center gap-2 text-sm sm:text-base">
                <Truck className="w-4 sm:w-5 h-4 sm:h-5" />
                Entrega
              </h3>
              <ul className="text-xs sm:text-sm space-y-1 text-muted-foreground">
                <li>{product.deliveryInfo}</li>
                <li>Entrega ao domicílio ou ponto de recolha</li>
                <li className="text-success">Portes grátis acima de 50€</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 sm:space-y-3 pt-3 sm:pt-4">
              <Button 
                onClick={handleAddToCart} 
                className="w-full text-sm sm:text-base py-2.5 sm:py-3"
                disabled={isAdding}
              >
                {isAdding ? 'A adicionar...' : 'Adicionar ao cesto'}
              </Button>
              
              <Button 
                variant="secondary" 
                onClick={handleView3D}
                className="w-full text-sm sm:text-base py-2.5 sm:py-3"
              >
                <Box className="w-4 h-4 mr-2" />
                Ver em ambiente 3D
              </Button>

              <button
                onClick={() => toggleFavourite(product.id)}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-colors',
                  favourite ? 'text-destructive' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Heart className={cn('w-4 sm:w-5 h-4 sm:h-5', favourite && 'fill-current')} />
                {favourite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              </button>
            </div>

            {/* Trust badges */}
            <div className="flex items-center gap-6 pt-4 border-t border-border text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Pagamento seguro
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                30 dias devolução
              </div>
            </div>
          </div>
        </div>

        {/* Descrição e Especificações (lado a lado) */}
        <section className="mb-10 sm:mb-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-lg sm:text-xl font-bold mb-3">Descrição</h2>
              <p className="text-muted-foreground leading-relaxed">
                {product.fullDescription || product.shortDescription}
              </p>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-bold mb-3">Especificações técnicas</h2>
              {product.technicalSpecs?.length ? (
                <ul className="space-y-2">
                  {product.technicalSpecs.map((spec, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-foreground mt-2 flex-shrink-0" />
                      <span className="text-muted-foreground">{spec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Sem especificações disponíveis para este produto.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mb-16">
            <SectionTitle>Também pode interessar</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map(relProduct => (
                <ProductCard key={relProduct.id} product={relProduct} />
              ))}
            </div>
          </section>
        )}

        {/* Reviews Section */}
        <section id="reviews-section" className="mb-16 scroll-mt-24">
          <SectionTitle>Avaliações dos clientes</SectionTitle>
          
          {/* Summary */}
          <div className="flex items-center gap-4 mb-8 p-4 bg-secondary rounded-xl">
            <div className="text-center">
              <span className="text-4xl font-bold">{product.rating.toFixed(1)}</span>
              <span className="text-lg text-muted-foreground">/5</span>
            </div>
            <div>
              <RatingStars rating={product.rating} size="md" />
              <p className="text-sm text-muted-foreground mt-1">
                Baseado em {product.reviewsCount} avaliações
              </p>
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-6">
            {sampleReviews.map(review => (
              <article key={review.id} className="border-b border-border pb-6">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold">{review.title}</h4>
                    <RatingStars rating={review.rating} size="sm" />
                  </div>
                  <span className="text-sm text-muted-foreground">{review.date}</span>
                </div>
                <p className="text-muted-foreground mb-2">{review.text}</p>
                <p className="text-sm text-muted-foreground">
                  {review.author} · {review.location}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ProductDetailPage;
