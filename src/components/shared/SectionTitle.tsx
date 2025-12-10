import { cn } from '@/lib/utils';

interface SectionTitleProps {
  children: React.ReactNode;
  className?: string;
  subtitle?: string;
}

const SectionTitle = ({ children, className, subtitle }: SectionTitleProps) => {
  return (
    <div className={cn('mb-8', className)}>
      <h2 className="text-2xl md:text-3xl font-bold tracking-tight">{children}</h2>
      {subtitle && (
        <p className="mt-2 text-muted-foreground">{subtitle}</p>
      )}
    </div>
  );
};

export default SectionTitle;
