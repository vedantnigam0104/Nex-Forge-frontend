
import { Link } from 'react-router-dom';
import { BRANDING } from '@/config/branding';

export const Logo = ({ size = 'md' }: { size?: 'sm' | 'md' }) => (
  <Link
    to="/"
    className="flex items-center gap-2.5"
    aria-label={`${BRANDING.productName}${BRANDING.productNameSuffix} home`}
  >
    <img
      src="/nexforge-logo.svg"
      alt="NexForge"
      className={`rounded-lg object-contain ${
        size === 'md' ? 'h-8 w-8' : 'h-7 w-7'
      }`}
    />

    <span className="text-base font-semibold tracking-tight text-text-primary">
      {BRANDING.productName}
      <span className="text-accent-400">
        {BRANDING.productNameSuffix}
      </span>
    </span>
  </Link>
);
