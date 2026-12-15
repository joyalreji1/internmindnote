import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  lightText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  lightText = true,
}) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };

  const titleSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 group ${className}`}>
      <div
        className={`${iconSizes[size]} rounded-lg p-1.5 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.03] ${
          lightText
            ? 'bg-white/10 border border-white/15 shadow-sm'
            : 'bg-navy-900 border border-navy-800 shadow-sm'
        }`}
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-full h-full">
          <rect
            x="6"
            y="14"
            width="24"
            height="16"
            rx="3"
            fill={lightText ? '#EFF6FF' : '#DBEAFE'}
            stroke={lightText ? '#60A5FA' : '#93C5FD'}
            strokeWidth="1.8"
          />
          <path
            d="M13 14V11C13 10.4 13.4 10 14 10H22C22.6 10 23 10.4 23 11V14"
            stroke={lightText ? '#93C5FD' : '#60A5FA'}
            strokeWidth="1.8"
          />
          <polygon
            points="18,4 31,10 18,16 5,10"
            fill="#2563EB"
            stroke="#1D4ED8"
            strokeWidth="1.2"
          />
          <polygon
            points="18,15 9,11 9,12.5 18,16.5 27,12.5 27,11"
            fill="#3B82F6"
          />
          <circle cx="18" cy="22" r="2" fill="#0F2942" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-tight">
          <span
            className={`font-display font-bold tracking-tight ${titleSizes[size]} ${
              lightText ? 'text-white' : 'text-navy-900'
            }`}
          >
            INTERN DESK
          </span>
          <span
            className={`text-[11px] font-medium tracking-wide ${
              lightText ? 'text-blue-200' : 'text-slate-500'
            }`}
          >
            Internship Management
          </span>
        </div>
      )}
    </Link>
  );
};
