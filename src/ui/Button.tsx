import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

const VARIANTS = {
  primary: 'border-brand bg-brand text-brand-fg hover:bg-brand/90',
  secondary: 'border-line bg-transparent text-fg hover:border-muted hover:bg-surface-2',
  ghost: 'border-transparent text-muted hover:bg-surface-2 hover:text-fg',
  danger: 'border-danger/50 bg-transparent text-danger hover:bg-danger/10',
} as const;

const SIZES = {
  sm: 'h-8 px-2.5 text-[9px]',
  md: 'h-10 px-3.5 text-[10px]',
  icon: 'h-10 w-10 px-0',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className = '', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`inline-flex items-center justify-center gap-2 border font-mono font-medium uppercase tracking-[0.14em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});

export default Button;
