const PromoBar = () => {
  return (
    <div className="bg-promo text-white py-2 sm:py-2.5 text-center px-2">
      <p className="text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-widest font-medium">
        <span className="hidden sm:inline">Portes grátis a partir de 50€ · Devoluções gratuitas em 30 dias</span>
        <span className="sm:hidden">Portes grátis acima de 50€</span>
      </p>
    </div>
  );
};

export default PromoBar;
