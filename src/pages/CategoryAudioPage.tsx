import { useState, useMemo } from 'react';
import { SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import Breadcrumb from '@/components/shared/Breadcrumb';
import SectionTitle from '@/components/shared/SectionTitle';
import ProductCard from '@/components/product/ProductCard';
import { 
  productsAudio, 
  brands, 
  categories, 
  colorOptions,
  ProductCategory,
  ProductColor 
} from '@/data/productsAudio';
import { cn } from '@/lib/utils';

type SortOption = 'relevance' | 'price-asc' | 'price-desc';

const CategoryAudioPage = () => {
  // Filter states
  const [selectedCategories, setSelectedCategories] = useState<ProductCategory[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<ProductColor[]>([]);
  const [priceRange, setPriceRange] = useState<{ min: number; max: number }>({ min: 0, max: 1000 });
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Toggle category filter
  const toggleCategory = (cat: ProductCategory) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  // Toggle brand filter
  const toggleBrand = (brand: string) => {
    setSelectedBrands(prev =>
      prev.includes(brand) ? prev.filter(b => b !== brand) : [...prev, brand]
    );
  };

  // Toggle color filter
  const toggleColor = (color: ProductColor) => {
    setSelectedColors(prev =>
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    );
  };

  // Clear all filters
  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setSelectedColors([]);
    setPriceRange({ min: 0, max: 1000 });
  };

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = [...productsAudio];

    // Filter by category
    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category));
    }

    // Filter by brand
    if (selectedBrands.length > 0) {
      result = result.filter(p => selectedBrands.includes(p.brand));
    }

    // Filter by color
    if (selectedColors.length > 0) {
      result = result.filter(p => p.colors.some(c => selectedColors.includes(c)));
    }

    // Filter by price
    result = result.filter(p => p.price >= priceRange.min && p.price <= priceRange.max);

    // Sort
    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      default:
        // relevance - keep original order
        break;
    }

    return result;
  }, [selectedCategories, selectedBrands, selectedColors, priceRange, sortBy]);

  const hasActiveFilters = selectedCategories.length > 0 || selectedBrands.length > 0 || 
                           selectedColors.length > 0 || priceRange.min > 0 || priceRange.max < 1000;

  const colorClasses: Record<ProductColor, string> = {
    preto: 'bg-foreground',
    branco: 'bg-white border border-border',
    madeira: 'bg-wood',
  };

  const FilterSidebar = () => (
    <aside className="space-y-6">
      {/* Categories */}
      <div className="filter-section">
        <h3 className="filter-title">Categoria</h3>
        <div className="space-y-2">
          {categories.map(cat => (
            <label key={cat.value} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.value)}
                onChange={() => toggleCategory(cat.value)}
                className="w-4 h-4 rounded border-border accent-foreground"
              />
              <span className="text-sm group-hover:text-foreground transition-colors">
                {cat.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="filter-section">
        <h3 className="filter-title">Preço</h3>
        <div className="flex items-center gap-3">
          <input
            type="number"
            value={priceRange.min}
            onChange={(e) => setPriceRange(prev => ({ ...prev, min: Number(e.target.value) }))}
            placeholder="Min"
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-transparent focus:outline-none focus:border-foreground"
          />
          <span className="text-muted-foreground">–</span>
          <input
            type="number"
            value={priceRange.max}
            onChange={(e) => setPriceRange(prev => ({ ...prev, max: Number(e.target.value) }))}
            placeholder="Max"
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-transparent focus:outline-none focus:border-foreground"
          />
        </div>
      </div>

      {/* Brands */}
      <div className="filter-section">
        <h3 className="filter-title">Marca</h3>
        <div className="space-y-2">
          {brands.map(brand => (
            <label key={brand} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="w-4 h-4 rounded border-border accent-foreground"
              />
              <span className="text-sm group-hover:text-foreground transition-colors">
                {brand}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div className="filter-section border-b-0">
        <h3 className="filter-title">Cor</h3>
        <div className="flex items-center gap-3">
          {colorOptions.map(color => (
            <button
              key={color.value}
              onClick={() => toggleColor(color.value)}
              className={cn(
                'w-8 h-8 rounded-full transition-all duration-200',
                colorClasses[color.value],
                selectedColors.includes(color.value) && 'ring-2 ring-offset-2 ring-foreground'
              )}
              title={color.label}
            />
          ))}
        </div>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="text-sm text-destructive hover:underline"
        >
          Limpar filtros
        </button>
      )}
    </aside>
  );

  return (
    <div className="animate-fade-in">
      <div className="container mx-auto px-4">
        <Breadcrumb items={[
          { label: 'La Redoute', href: '/' },
          { label: 'Casa', href: '#' },
          { label: 'Áudio & Hi-Fi' },
        ]} />

        <SectionTitle subtitle="Gira-discos, colunas e sistemas Hi-Fi">
          Áudio & Hi-Fi
        </SectionTitle>

        {/* Top Bar */}
        <div className="flex items-center justify-between py-4 border-b border-border mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowMobileFilters(true)}
              className="lg:hidden flex items-center gap-2 text-sm font-medium"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtros
            </button>
            <span className="text-sm text-muted-foreground">
              <strong className="text-foreground">{filteredProducts.length}</strong> artigos
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">Ordenar por:</span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="appearance-none px-4 py-2 pr-8 text-sm border border-border rounded-lg 
                           bg-transparent cursor-pointer focus:outline-none focus:border-foreground"
              >
                <option value="relevance">Relevância</option>
                <option value="price-asc">Preço: menor primeiro</option>
                <option value="price-desc">Preço: maior primeiro</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex gap-8">
          {/* Sidebar - Desktop */}
          <div className="hidden lg:block w-64 flex-shrink-0">
            <FilterSidebar />
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product, index) => (
                  <div 
                    key={product.id} 
                    className="animate-fade-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <p className="text-muted-foreground mb-4">
                  Nenhum produto encontrado com os filtros selecionados.
                </p>
                <button
                  onClick={clearFilters}
                  className="text-sm font-medium underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div 
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setShowMobileFilters(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-card p-6 overflow-y-auto animate-slide-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Filtros</h2>
              <button onClick={() => setShowMobileFilters(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterSidebar />
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryAudioPage;
