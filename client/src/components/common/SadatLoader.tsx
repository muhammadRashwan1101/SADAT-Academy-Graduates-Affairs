import React from 'react';
import Logo from '../../assets/logo.jpg';

interface SadatLoaderProps {
  message?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { wrapper: 'w-14 h-14', logo: 'w-10 h-10', ring: 'border-[3px]' },
  md: { wrapper: 'w-20 h-20', logo: 'w-14 h-14', ring: 'border-4' },
  lg: { wrapper: 'w-24 h-24', logo: 'w-16 h-16', ring: 'border-4' },
};

export const SadatLoader: React.FC<SadatLoaderProps> = ({
  message,
  fullScreen = false,
  size = 'md',
  className = 'py-20',
}) => {
  const dims = SIZE_MAP[size];

  const content = (
    <div className="flex flex-col items-center justify-center gap-4 text-center">
      <div className={`relative ${dims.wrapper} flex items-center justify-center`}>
        {/* Soft outer pulse */}
        <div className="absolute inset-0 rounded-full bg-sadat-navy/10 animate-ping" />
        {/* Spinning ring */}
        <div
          className={`absolute inset-0 rounded-full ${dims.ring} border-slate-200 border-t-sadat-navy border-r-sadat-blue animate-spin`}
        />
        {/* Circular Sadat Academy logo */}
        <div
          className={`${dims.logo} rounded-full bg-white p-1 shadow-md ring-1 ring-slate-200/80 overflow-hidden relative z-10`}
        >
          <img
            src={Logo}
            alt="Sadat Academy"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
      </div>

      {message && (
        <p className="text-xs sm:text-sm text-slate-600 font-semibold font-cairo max-w-xs">
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-arabic px-4">
        {content}
      </div>
    );
  }

  return <div className={className}>{content}</div>;
};
