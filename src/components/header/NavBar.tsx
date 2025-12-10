import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Início', href: '/' },
  { label: 'Áudio & Hi-Fi', href: '/categoria/audio' },
  { label: 'Casa', href: '#' },
  { label: 'Moda', href: '#' },
  { label: 'Promoções', href: '#' },
];

const NavBar = () => {
  const location = useLocation();

  return (
    <nav className="border-t border-border">
      <div className="container mx-auto">
        <ul className="flex items-center justify-center gap-8 py-3">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                to={item.href}
                className={cn(
                  'nav-link',
                  (location.pathname === item.href || 
                   (item.href === '/categoria/audio' && location.pathname.startsWith('/categoria'))) && 'active'
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default NavBar;
