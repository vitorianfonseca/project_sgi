import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  className,
  variant = 'primary',
  size = 'md',
  children,
  ...props
}, ref) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none';
  
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98]',
    secondary: 'bg-card text-foreground border border-foreground hover:bg-foreground hover:text-card',
    ghost: 'bg-transparent text-foreground hover:bg-secondary',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm rounded-full',
    md: 'px-5 py-2 rounded-full',
    lg: 'px-6 py-3 text-lg rounded-full',
  };

  return (
    <button
      ref={ref}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;
