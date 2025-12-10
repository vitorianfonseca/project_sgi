import { Link } from 'react-router-dom';
import { ArrowRight, Volume2, Disc3, Radio } from 'lucide-react';
import Button from '@/components/shared/Button';
import SectionTitle from '@/components/shared/SectionTitle';
import ProductCard from '@/components/product/ProductCard';
import { productsAudio } from '@/data/productsAudio';

const HomePage = () => {
  // Featured products (first 4)
  const featuredProducts = productsAudio.slice(0, 4);

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0" style={{
          backgroundImage: 'url(/assets/bg-audio.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          transform: 'scaleX(-1)',
        }}></div>
        <div className="absolute inset-0 bg-black/60"></div>
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0) 100%)',
        }}></div>
        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="max-w-2xl">
            <span className="inline-block text-sm uppercase tracking-widest text-white/80 mb-4">
              Nova Coleção 2025
            </span>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6 text-white">
              Áudio & Hi-Fi
            </h1>
            <p className="text-lg text-white/90 mb-8 max-w-lg">
              Descubra a nossa seleção premium de gira-discos, colunas e sistemas Hi-Fi. 
              Som de qualidade para os verdadeiros apreciadores de música.
            </p>
            <Link to="/categoria/audio">
              <Button size="lg" className="group bg-promo hover:bg-promo/90 text-white">
                Ver categoria Áudio
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative elements removed */}
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-card">
        <div className="container mx-auto px-4">
          <SectionTitle subtitle="Explore o nosso catálogo completo">
            Categorias
          </SectionTitle>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Disc3, title: 'Gira-discos', desc: 'Do vintage ao moderno', color: 'bg-amber-900/10' },
              { icon: Volume2, title: 'Colunas', desc: 'Bluetooth e Hi-Fi', color: 'bg-blue-900/10' },
              { icon: Radio, title: 'Sistemas Hi-Fi', desc: 'Som completo', color: 'bg-emerald-900/10' },
            ].map((cat, i) => (
              <Link
                key={i}
                to="/categoria/audio"
                className="group p-8 rounded-xl border border-border hover:border-foreground/30 
                         transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className={`w-16 h-16 rounded-full ${cat.color} flex items-center justify-center mb-4
                               group-hover:scale-110 transition-transform`}>
                  <cat.icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{cat.title}</h3>
                <p className="text-muted-foreground">{cat.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-end justify-between mb-8">
            <SectionTitle 
              subtitle="Os produtos mais populares" 
              className="mb-0"
            >
              Destaques em Áudio
            </SectionTitle>
            <Link 
              to="/categoria/audio" 
              className="hidden md:flex items-center gap-2 text-sm font-medium hover:text-muted-foreground transition-colors"
            >
              Ver todos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product, index) => (
              <div 
                key={product.id} 
                className="animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <div className="mt-8 text-center md:hidden">
            <Link to="/categoria/audio">
              <Button variant="secondary">
                Ver todos os produtos
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter Banner */}
      <section className="py-16 bg-secondary">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-block text-xs uppercase tracking-widest text-muted-foreground mb-4">
              Exclusivo online
            </span>
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Receba as nossas ofertas exclusivas
            </h2>
            <p className="text-muted-foreground mb-6">
              Subscreva a nossa newsletter e receba 10% de desconto na sua primeira compra, 
              além de acesso antecipado a promoções e novidades.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input 
                type="email" 
                placeholder="O seu email"
                className="flex-1 px-4 py-3 rounded-full border border-border bg-card focus:outline-none focus:border-foreground"
              />
              <Button>
                Subscrever
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
