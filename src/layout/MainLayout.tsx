import { Outlet } from 'react-router-dom';
import Header from '@/components/header/Header';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      
      {/* Footer */}
      <footer className="bg-foreground text-primary-foreground py-12 mt-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h4 className="text-lg font-bold tracking-wider uppercase mb-4">La Redoute</h4>
              <p className="text-sm text-primary-foreground/70">
                Projeto SGI 2025-2026<br />
                Sistemas Gráficos e Interação
              </p>
            </div>
            <div>
              <h5 className="font-semibold mb-3">Ajuda</h5>
              <ul className="space-y-2 text-sm text-primary-foreground/70">
                <li><a href="#" className="hover:text-primary-foreground transition-colors">FAQ</a></li>
                <li><a href="#" className="hover:text-primary-foreground transition-colors">Entregas</a></li>
                <li><a href="#" className="hover:text-primary-foreground transition-colors">Devoluções</a></li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold mb-3">Sobre</h5>
              <ul className="space-y-2 text-sm text-primary-foreground/70">
                <li><a href="#" className="hover:text-primary-foreground transition-colors">Quem somos</a></li>
                <li><a href="#" className="hover:text-primary-foreground transition-colors">Sustentabilidade</a></li>
                <li><a href="#" className="hover:text-primary-foreground transition-colors">Carreiras</a></li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold mb-3">Contacto</h5>
              <ul className="space-y-2 text-sm text-primary-foreground/70">
                <li>sgi@projeto.edu</li>
                <li>+351 123 456 789</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-sm text-primary-foreground/60">
            © 2025 La Redoute Clone – Projeto Académico
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MainLayout;
