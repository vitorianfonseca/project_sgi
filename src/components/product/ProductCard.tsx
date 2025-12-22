import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AudioProduct } from '@/data/productsAudio';
import { useFavourites } from '@/context/FavouritesContext';
import Badge from './Badge';
import ProductPrice from './ProductPrice';
import RatingStars from './RatingStars';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: AudioProduct;
}

const colorMap: Record<string, string> = {
  preto: '#222',
  branco: '#f5f5f5',
  madeira: '#8B6914',
};

const ProductCard = ({ product }: ProductCardProps) => {
  const { isFavourite, toggleFavourite } = useFavourites();
  const favourite = isFavourite(product.id);

  const handleFavouriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(product.id);
  };

  return (
    <Link to={`/produto/${product.id}`} className="group">
      <article className="product-card h-full flex flex-col">
        {/* Image Container */}
        <div className="relative aspect-square bg-secondary overflow-hidden">
          {/* Product image */}
          {(() => {
            const first = product.images?.[0];
            const isUrl = typeof first === 'string' && (first.startsWith('/') || first.startsWith('http')) && first.includes('.');
            const src = isUrl ? first : '/placeholder.svg';

            return (
              <img
                src={src}
                alt={product.name}
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  if (img.src.includes('/placeholder.svg')) return;
                  img.src = '/placeholder.svg';
                }}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            );
          })()}

          {/* Badge */}
          {(product.discountPercent || product.isNew) && (
            <div className="absolute top-2 sm:top-3 left-2 sm:left-3">
              {product.discountPercent ? (
                <Badge type="promo">-{product.discountPercent}%</Badge>
              ) : (
                <Badge type="new">Novidade</Badge>
              )}
            </div>
          )}

          {/* Favourite Button */}
          <button
            onClick={handleFavouriteClick}
            className={cn(
              'absolute top-2 sm:top-3 right-2 sm:right-3 p-1.5 sm:p-2 rounded-full bg-card/90 backdrop-blur-sm',
              'transition-all duration-200 hover:scale-110',
              favourite && 'bg-destructive text-destructive-foreground'
            )}
            aria-label={favourite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          >
            <Heart className={cn('w-4 sm:w-5 h-4 sm:h-5', favourite && 'fill-current')} />
          </button>

          {/* Quick View on Hover */}
          <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block">
            <span className="block w-full text-center text-sm font-medium bg-card/95 backdrop-blur-sm py-2 rounded-lg">
              Vista rápida
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 flex flex-col flex-1">
          {/* Brand */}
          <span className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider mb-1">
            {product.brand}
          </span>

          {/* Name */}
          <h3 className="font-medium text-xs sm:text-sm leading-tight mb-2 line-clamp-2 group-hover:text-muted-foreground transition-colors">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="mb-2">
            <RatingStars rating={product.rating} reviewsCount={product.reviewsCount} />
          </div>

          {/* Price */}
          <div className="mt-auto">
            <ProductPrice price={product.price} oldPrice={product.oldPrice} size="sm" />
          </div>

          {/* Delivery Info */}
          <span className="text-xs text-muted-foreground mt-2">
            {product.deliveryInfo}
          </span>
        </div>
      </article>
    </Link>
  );
};

export default ProductCard;
