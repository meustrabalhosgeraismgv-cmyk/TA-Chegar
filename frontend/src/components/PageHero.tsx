import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface Crumb {
  label: string;
  to?: string;
}

interface PageHeroProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  breadcrumb?: Crumb[];
  children?: ReactNode;
}

const PageHero = ({ eyebrow, title, description, breadcrumb, children }: PageHeroProps) => (
  <section className="border-b border-light-outline-variant bg-light-surface-container-low">
    <div className="container-page py-9 lg:py-12">
      {breadcrumb && breadcrumb.length > 0 && (
        <nav
          aria-label="Navegação estrutural"
          className="mb-4 flex flex-wrap items-center gap-1 text-[11px] text-light-on-surface-variant"
        >
          <Link to="/" className="hover:text-brand-navy">
            Início
          </Link>
          {breadcrumb.map((crumb) => (
            <span key={crumb.label} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3 text-light-outline" />
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-brand-navy">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-brand-navy">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="max-w-3xl">
        {eyebrow && (
          <p className="text-label-sm font-semibold uppercase tracking-[0.14em] text-light-secondary">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-display text-display-md-mobile font-extrabold text-brand-navy lg:text-display-md">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-body-lg text-light-on-surface-variant">{description}</p>
        )}
      </div>

      {children}
    </div>
  </section>
);

export default PageHero;
