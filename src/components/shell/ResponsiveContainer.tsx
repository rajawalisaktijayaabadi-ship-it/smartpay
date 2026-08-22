import React from 'react';

export interface ResponsiveContainerProps {
  children: React.ReactNode;
  variant?: 'constrained' | 'fluid' | 'wide' | 'full';
  className?: string;
  noPadding?: boolean;
}

export function ResponsiveContainer({
  children,
  variant = 'constrained',
  className = '',
  noPadding = false,
}: ResponsiveContainerProps) {
  const maxWidths = {
    constrained: 'max-w-7xl', // 1280px - 1440px standard SaaS
    wide: 'max-w-[1600px]',
    fluid: 'max-w-screen-2xl',
    full: 'max-w-full',
  };

  const paddings = noPadding
    ? ''
    : 'px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6';

  return (
    <div
      className={`w-full mx-auto ${maxWidths[variant]} ${paddings} ${className}`}
    >
      {children}
    </div>
  );
}
