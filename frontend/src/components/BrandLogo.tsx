import { Link } from 'react-router-dom';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  subtitle?: string;
  to?: string;
  compact?: boolean;
}

const BrandLogo = ({ variant = 'light', to = '/' }: BrandLogoProps) => {
  const dark = variant === 'dark';
  return (
    <Link
      to={to}
      aria-label="Tá Chegar Express — Logística e Distribuição, Lda."
      className="inline-flex shrink-0 items-center focus-visible:outline-none"
    >
      <img
        src="/brand/logo-header.jpg"
        alt="Tá Chegar Express — Logística e Distribuição, Lda."
        className={`h-14 w-auto object-contain ${dark ? 'rounded-md bg-white px-2 py-1' : ''}`}
      />
    </Link>
  );
};

export default BrandLogo;
