import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export default function Card({ className = '', children, ...rest }: CardProps) {
  return (
    <div className={`rounded-ui border border-line bg-surface p-4 ${className}`} {...rest}>
      {children}
    </div>
  );
}
