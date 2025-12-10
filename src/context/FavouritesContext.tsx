import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface FavouritesContextType {
  favourites: Set<string>;
  toggleFavourite: (productId: string) => void;
  isFavourite: (productId: string) => boolean;
  favouritesCount: number;
}

const FavouritesContext = createContext<FavouritesContextType | undefined>(undefined);

export function FavouritesProvider({ children }: { children: ReactNode }) {
  const [favourites, setFavourites] = useState<Set<string>>(new Set());

  const toggleFavourite = useCallback((productId: string) => {
    setFavourites(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }, []);

  const isFavourite = useCallback((productId: string) => {
    return favourites.has(productId);
  }, [favourites]);

  const favouritesCount = favourites.size;

  return (
    <FavouritesContext.Provider value={{
      favourites,
      toggleFavourite,
      isFavourite,
      favouritesCount
    }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) {
    throw new Error('useFavourites must be used within a FavouritesProvider');
  }
  return context;
}
