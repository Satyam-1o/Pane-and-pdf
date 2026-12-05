import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export default function Card({ className = '', children, ...rest }: CardProps) {
  return (
    <div className={`border border-line bg-surface p-5 ${className}`} {...rest}>
      {children}
    </div>
  );
}
