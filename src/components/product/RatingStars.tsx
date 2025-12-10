import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RatingStarsProps {
  rating: number;
  maxRating?: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
  reviewsCount?: number;
}

const RatingStars = ({ 
  rating, 
  maxRating = 5, 
  size = 'sm',
  showValue = false,
  reviewsCount
}: RatingStarsProps) => {
  const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[...Array(maxRating)].map((_, index) => {
          const fillPercentage = Math.min(Math.max(rating - index, 0), 1) * 100;
          
          return (
            <div key={index} className="relative">
              <Star className={cn(starSize, 'text-muted-foreground/30')} />
              <div 
                className="absolute inset-0 overflow-hidden" 
                style={{ width: `${fillPercentage}%` }}
              >
                <Star className={cn(starSize, 'text-amber-500 fill-amber-500')} />
              </div>
            </div>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm font-medium">{rating.toFixed(1)}</span>
      )}
      {reviewsCount !== undefined && (
        <span className="text-sm text-muted-foreground">
          ({reviewsCount})
        </span>
      )}
    </div>
  );
};

export default RatingStars;
