import { Link } from 'react-router-dom';
import PromoBar from './PromoBar';
import NavBar from './NavBar';
import SearchBox from './SearchBox';
import HeaderIcons from './HeaderIcons';

const Header = () => {
  return (
    <header className="sticky top-0 z-50 bg-card shadow-sm">
      <PromoBar />
      
      <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0">
            <img src="/assets/logo.png" alt="La Redoute" className="h-10 sm:h-12 md:h-16 w-auto" />
          </Link>

          {/* Search */}
          <SearchBox />

          {/* Icons */}
          <HeaderIcons />
        </div>
      </div>

      <NavBar />
    </header>
  );
};

export default Header;
