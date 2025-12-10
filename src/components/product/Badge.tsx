import { cn } from '@/lib/utils';

interface BadgeProps {
  type: 'promo' | 'new';
  children: React.ReactNode;
  className?: string;
}

const Badge = ({ type, children, className }: BadgeProps) => {
  return (
    <span className={cn(
      type === 'promo' ? 'badge-promo' : 'badge-new',
      className
    )}>
      {children}
    </span>
  );
};

export default Badge;
