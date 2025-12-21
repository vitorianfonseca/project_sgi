import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Truck, Shield, RotateCcw, Box, X } from 'lucide-react';
import ProductViewer3D from '@/components/product/ProductViewer3D';
import { productsAudio, ProductColor } from '@/data/productsAudio';
import { useCart } from '@/context/CartContext';
import { useFavourites } from '@/context/FavouritesContext';
import Breadcrumb from '@/components/shared/Breadcrumb';
import SectionTitle from '@/components/shared/SectionTitle';
import ProductCard from '@/components/product/ProductCard';
import Button from '@/components/shared/Button';
import ProductPrice from '@/components/product/ProductPrice';
import RatingStars from '@/components/product/RatingStars';
import ColorSelector from '@/components/product/ColorSelector';
import QuantitySelector from '@/components/product/QuantitySelector';
import Badge from '@/components/product/Badge';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

const colorMap: Record<string, string> = {
  preto: '#222',
  branco: '#f5f5f5',
  madeira: '#8B6914',
};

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
  
  const [selectedColor, setSelectedColor] = useState<ProductColor>(product?.mainColor || 'preto');
  const [quantity, setQuantity] = useState(1);
  const [selectedConfig, setSelectedConfig] = useState(product?.configurations?.[0] || '');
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
    addToCart(product.id, selectedColor, selectedConfig, quantity);
    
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
            <div className="w-full h-full rounded-xl overflow-hidden">
              <ProductViewer3D modelPath={modelPath} productName={product.name} selectedColor={selectedColor} />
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
          {/* Left Column - 3D Viewer + Thumbnails */}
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
              <div className="aspect-square rounded-xl overflow-hidden">
                <ProductViewer3D modelPath={modelPath} productName={product.name} selectedColor={selectedColor} />
              </div>
            </div>

            {/* Thumbnails das imagens do produto */}
            <div className="flex gap-3">
              {product.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    'w-20 h-20 rounded-lg overflow-hidden border-2 transition-all',
                    selectedImage === index ? 'border-foreground' : 'border-transparent hover:border-border'
                  )}
                  style={{ backgroundColor: colorMap[selectedColor] || '#ddd' }}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-xs text-white/70 uppercase">{img}</span>
                  </div>
                </button>
              ))}
            </div>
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

            {/* Color Selector */}
            <div className="pt-4 border-t border-border">
              <h3 className="font-medium mb-3">Cor</h3>
              <ColorSelector
                colors={product.colors}
                selectedColor={selectedColor}
                onColorChange={setSelectedColor}
              />
            </div>

            {/* Configuration */}
            {product.configurations && product.configurations.length > 0 && (
              <div>
                <h3 className="font-medium mb-3">Configuração</h3>
                <select
                  value={selectedConfig}
                  onChange={(e) => setSelectedConfig(e.target.value)}
                  className="w-full px-4 py-3 border border-border rounded-lg bg-transparent 
                           focus:outline-none focus:border-foreground transition-colors"
                >
                  {product.configurations.map(config => (
                    <option key={config} value={config}>{config}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Quantity */}
            <div>
              <h3 className="font-medium mb-3">Quantidade</h3>
              <QuantitySelector quantity={quantity} onQuantityChange={setQuantity} />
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

        {/* Description & Specs */}
        <section className="mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-bold mb-4">Descrição</h2>
              <p className="text-muted-foreground leading-relaxed">
                {product.fullDescription || product.shortDescription}
              </p>
            </div>
            
            {product.technicalSpecs && (
              <div>
                <h2 className="text-xl font-bold mb-4">Especificações técnicas</h2>
                <ul className="space-y-2">
                  {product.technicalSpecs.map((spec, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-foreground mt-2 flex-shrink-0" />
                      <span className="text-muted-foreground">{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
