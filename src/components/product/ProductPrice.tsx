import { cn } from '@/lib/utils';

interface ProductPriceProps {
  price: number;
  oldPrice?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ProductPrice = ({ price, oldPrice, size = 'md', className }: ProductPriceProps) => {
  const priceSize = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  const oldPriceSize = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };

  const formatPrice = (value: number) => {
    return value.toLocaleString('pt-PT', { 
      style: 'currency', 
      currency: 'EUR' 
    });
  };

  return (
    <div className={cn('flex items-baseline gap-2', className)}>
      <span className={cn('font-bold', priceSize[size])}>
        {formatPrice(price)}
      </span>
      {oldPrice && (
        <span className={cn('text-muted-foreground line-through', oldPriceSize[size])}>
          {formatPrice(oldPrice)}
        </span>
      )}
    </div>
  );
};

export default ProductPrice;
