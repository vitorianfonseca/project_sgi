import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import Button from '@/components/shared/Button';

const NotFoundPage = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center px-4">
        <h1 className="text-8xl font-bold text-muted-foreground/30 mb-4">404</h1>
        <h2 className="text-2xl font-bold mb-2">Página não encontrada</h2>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          A página que procura não existe ou foi movida. 
          Explore a nossa coleção de produtos de áudio.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/">
            <Button>
              <Home className="w-4 h-4 mr-2" />
              Voltar ao início
            </Button>
          </Link>
          <Link to="/categoria/audio">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Ver categoria Áudio
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
