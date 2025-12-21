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
    <nav className="border-t border-border overflow-x-auto">
      <div className="container mx-auto">
        <ul className="flex items-center justify-start md:justify-center gap-4 sm:gap-6 md:gap-8 py-3 px-2 sm:px-4 md:px-0 min-w-max md:min-w-0">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                to={item.href}
                className={cn(
                  'nav-link text-sm whitespace-nowrap',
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
