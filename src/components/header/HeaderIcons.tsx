import { Heart, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useFavourites } from '@/context/FavouritesContext';
import { Link } from 'react-router-dom';

const HeaderIcons = () => {
  const { cartCount } = useCart();
  const { favouritesCount } = useFavourites();

  return (
    <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
      <button 
        className="relative p-1.5 sm:p-2 hover:bg-secondary rounded-full transition-colors"
        aria-label="Conta"
      >
        <User className="w-4 sm:w-5 h-4 sm:h-5" />
      </button>

      <button 
        className="relative p-1.5 sm:p-2 hover:bg-secondary rounded-full transition-colors"
        aria-label="Favoritos"
      >
        <Heart className="w-4 sm:w-5 h-4 sm:h-5" />
        {favouritesCount > 0 && (
          <span className="absolute -top-0.5 sm:-top-1 -right-0.5 sm:-right-1 w-4 sm:w-5 h-4 sm:h-5 bg-destructive text-destructive-foreground 
                         text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center">
            {favouritesCount}
          </span>
        )}
      </button>

      <button 
        className="relative p-1.5 sm:p-2 hover:bg-secondary rounded-full transition-colors"
        aria-label="Cesto"
      >
        <ShoppingBag className="w-4 sm:w-5 h-4 sm:h-5" />
        {cartCount > 0 && (
          <span className="absolute -top-0.5 sm:-top-1 -right-0.5 sm:-right-1 w-4 sm:w-5 h-4 sm:h-5 bg-foreground text-card 
                         text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center">
            {cartCount}
          </span>
        )}
      </button>
    </div>
  );
};

export default HeaderIcons;
