import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';

// Cada opcao representa um material com nome, valor interno e caminho da imagem usada como thumbnail.
interface MaterialOption {
  label: string; // Nome amigavel do material (exibido para o usuario)
  value: string; // Valor que identifica o material na logica da pagina
  image: string; // Caminho da imagem que sera exibida no botao
}

// Props do seletor: lista de opcoes, valor atualmente escolhido e callback para notificar trocas.
interface MaterialSelectorProps {
  options: MaterialOption[]; // Todas as opcoes de materiais disponiveis
  selected: string; // Valor do material atualmente selecionado
  onChange: (value: string) => void; // Funcao chamada quando o usuario escolhe outro material
}

// Componente que mostra botoes com thumbnails de materiais e destaca o material escolhido.
// Novo estilo (pedido): "Régua Expansível" (Expandable Pill).
const MaterialSelector = ({ options, selected, onChange }: MaterialSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === selected) ?? options[0],
    [options, selected]
  );

  // Click outside: se o utilizador clicar fora do componente, fechamos.
  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (!root) return;
      if (root.contains(event.target as Node)) return;
      setIsOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  const selectOption = (value: string) => {
    // Fecha já para a animação começar imediatamente (sem “lag”).
    setIsOpen(false);
    // Dispara a troca no próximo frame para não bloquear o início da animação.
    requestAnimationFrame(() => onChange(value));
  };

  return (
    <div ref={rootRef} className="inline-flex">
      {/*
        Lógica da animação de expansão:
        - Temos uma "cápsula" com overflow-hidden.
        - Quando isOpen=true, aumentamos o max-width e revelamos a régua de opções.
        - O transition-all faz o max-width e a opacidade animarem suavemente.
      */}
      <div
        className={cn(
          'inline-flex items-center overflow-hidden rounded-full border border-border bg-white shadow-lg transition-all duration-300 ease-out',
          isOpen ? 'max-w-[520px]' : 'max-w-[220px]'
        )}
      >
        {/* Estado fechado: parece um botão com material selecionado + nome + chevron */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-3 pl-3 pr-2 py-2 focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
          aria-expanded={isOpen}
          aria-label="Abrir seletor de material"
        >
          <span className="relative h-8 w-8 overflow-hidden rounded-full border border-border">
            <img
              src={selectedOption?.image}
              alt={selectedOption?.label ?? 'Material selecionado'}
              className="h-full w-full object-cover"
            />
          </span>

          {/* Texto: aparece só quando fechado (visual mais limpo) */}
          <span
            className={cn(
              'flex flex-col pr-1 transition-opacity duration-300',
              isOpen ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
            )}
          >
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Material</span>
            <span className="text-sm font-medium leading-none text-foreground whitespace-nowrap">
              {selectedOption?.label}
            </span>
          </span>

          <ChevronRight
            className={cn('h-4 w-4 text-muted-foreground transition-transform duration-300', isOpen && 'rotate-90')}
          />
        </button>

        {/* Separador vertical (apenas quando aberto) */}
        <div className={cn('h-8 w-px bg-border transition-opacity', isOpen ? 'opacity-100' : 'opacity-0')} />

        {/* Estado aberto: revela a régua horizontal com todas as opções */}
        <div
          className={cn(
            // pl-3: dá “respiro” entre a divisória e o 1º material
            'flex items-center gap-2 pl-3 pr-3 transition-all duration-300',
            isOpen ? 'opacity-100 translate-x-0' : 'pointer-events-none opacity-0 -translate-x-2'
          )}
          aria-hidden={!isOpen}
        >
          {options.map((option) => {
            const isSelected = option.value === selected;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => selectOption(option.value)}
                disabled={isSelected}
                className={cn(
                  'relative h-8 w-8 overflow-hidden rounded-full border-2 transition focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2',
                  isSelected ? 'border-black' : 'border-transparent hover:border-black/30',
                  isSelected && 'cursor-default'
                )}
                aria-label={`Selecionar material ${option.label}`}
              >
                <img src={option.image} alt={option.label} className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MaterialSelector;
