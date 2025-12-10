import { Search } from 'lucide-react';
import { useState } from 'react';

const SearchBox = () => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Search:', query);
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex-1 max-w-md">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Pesquisar produtos..."
        className="w-full px-4 py-2.5 pl-11 bg-secondary rounded-full text-sm 
                   border border-transparent focus:border-foreground/20 focus:outline-none
                   transition-colors"
      />
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
    </form>
  );
};

export default SearchBox;
