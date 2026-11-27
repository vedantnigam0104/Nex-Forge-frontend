import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { BRANDING } from '@/config/branding';

export const Logo = ({ size = 'md' }: { size?: 'sm' | 'md' }) => (
  <Link to="/" className="flex items-center gap-2.5" aria-label={`${BRANDING.productName} home`}>
    <span
      className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 shadow-lg shadow-accent-600/20 ${
        size === 'md' ? 'h-8 w-8' : 'h-7 w-7'
      }`}
    >
      <Sparkles size={size === 'md' ? 16 : 14} className="text-white" />
    </span>
    <span className="text-base font-semibold tracking-tight text-text-primary">
      {BRANDING.productName}
      <span className="text-accent-400">{BRANDING.productNameSuffix}</span>
    </span>
  </Link>
);
