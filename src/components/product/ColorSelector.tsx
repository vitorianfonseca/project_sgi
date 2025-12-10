import { cn } from '@/lib/utils';
import { ProductColor } from '@/data/productsAudio';

interface ColorSelectorProps {
  colors: ProductColor[];
  selectedColor: ProductColor;
  onColorChange: (color: ProductColor) => void;
  size?: 'sm' | 'md';
}

const colorClasses: Record<ProductColor, string> = {
  preto: 'bg-foreground',
  branco: 'bg-white border border-border',
  madeira: 'bg-wood',
};

const colorLabels: Record<ProductColor, string> = {
  preto: 'Preto',
  branco: 'Branco',
  madeira: 'Madeira',
};

const ColorSelector = ({ colors, selectedColor, onColorChange, size = 'md' }: ColorSelectorProps) => {
  const dotSize = size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        {colors.map((color) => (
          <button
            key={color}
            onClick={() => onColorChange(color)}
            className={cn(
              'rounded-full transition-all duration-200 hover:scale-110',
              dotSize,
              colorClasses[color],
              selectedColor === color && 'ring-2 ring-offset-2 ring-foreground'
            )}
            aria-label={colorLabels[color]}
            title={colorLabels[color]}
          />
        ))}
      </div>
      <span className="text-sm text-muted-foreground">
        Cor selecionada: <span className="font-medium text-foreground">{colorLabels[selectedColor]}</span>
      </span>
    </div>
  );
};

export default ColorSelector;
