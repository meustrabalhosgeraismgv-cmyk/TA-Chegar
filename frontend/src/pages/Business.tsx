import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Phone,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react';
import PageHero from '../components/PageHero';
import CtaBand from '../components/CtaBand';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';

const BENEFITS = [
  {
    title: 'Sem adesão',
    text: 'Abrir conta DropLink não tem custo. Paga apenas a tarifa de entrega e a comissão do COD.',
  },
  {
    title: 'Prestação diária',
    text: 'O valor cobrado ao comprador é transferido para a carteira após a entrega confirmada.',
  },
  {
    title: 'Carteira online',
    text: 'Acompanhe saldo, comissões e histórico de entregas no portal do cliente.',
  },
  {
    title: 'Apoio directo',
    text: 'Equipa dedicada por WhatsApp para resolver ocorrências e reprogramações.',
  },
];

const STEPS = [
  { title: 'Abrir conta', text: 'Registo gratuito com os dados da loja ou empresa.' },
  { title: 'Criar o envio', text: 'Indique o comprador, o valor a cobrar e a morada de recolha.' },
  { title: 'Entregar e cobrar', text: 'O estafeta entrega e recebe o pagamento na entrega.' },
  { title: 'Receber', text: 'O líquido entra na carteira e é transferido na prestação de contas.' },
];

const PLANS = [
  {
    icon: Building2,
    title: 'Conta Empresarial',
    text: 'Facturação mensal consolidada, gestor de conta e relatórios de entregas para escritórios, clínicas e escolas.',
    cta: 'Pedir proposta',
  },
  {
    icon: ShoppingCart,
    title: 'DropLink',
    text: 'Para lojas online e vendedores de WhatsApp ou Instagram que precisam de entregar e cobrar sem sair da loja.',
    cta: 'Criar conta DropLink',
    to: '/entrar?modo=registo',
  },
  {
    icon: Truck,
    title: 'Recolhas programadas',
    text: 'Rotas fixas e recolhas agendadas para operações com volume recorrente e necessidade de previsibilidade.',
    cta: 'Falar com especialista',
  },
];

const Business = () => {
  const { settings } = useSiteConfig();

  return (
    <div>
      <PageHero
        eyebrow="Empresas"
        title="Logística para lojas online e empresas"
        description="O DropLink recolhe, entrega e cobra por si. A conta empresarial acrescenta facturação mensal, recolhas programadas e acompanhamento dedicado."
        breadcrumb={[{ label: 'Empresas' }]}
      />

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              DropLink
            </p>
            <h2 className="section-title mt-3">Vende online? A entrega e a cobrança ficam connosco.</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              Receba encomendas no fornecedor ou na loja, entregue ao comprador e cobre na entrega.
              O valor líquido fica disponível na carteira, com prestação de contas diária.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="rounded-lg border border-light-outline-variant bg-white p-4">
                  <p className="flex items-center gap-1.5 font-label text-label-md font-semibold text-brand-navy">
                    <Check className="h-4 w-4 text-success" />
                    {benefit.title}
                  </p>
                  <p className="mt-1 text-body-sm text-light-on-surface-variant">{benefit.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/entrar?modo=registo" className="btn-primary">
                Criar conta DropLink
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappFor(settings, 'Olá! Quero uma proposta DropLink para a minha loja.')}
                target="_blank"
                rel="noreferrer"
                className="btn-outline"
              >
                <Phone className="h-4 w-4" />
                Falar com especialista
              </a>
            </div>
          </div>

          <div>
            <figure className="overflow-hidden rounded-lg border border-light-outline-variant bg-white">
              <img
                src="/brand/boxes.jpg"
                alt="Encomendas de e-commerce preparadas para entrega"
                className="h-[280px] w-full object-cover"
                loading="lazy"
              />
            </figure>

            <div className="mt-4 rounded-lg border border-light-outline-variant bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant">
                    <Wallet className="h-4 w-4 text-brand-orange" />
                    Carteira DropLink
                  </p>
                  <p className="font-display text-headline-lg font-bold text-brand-navy">14.600 Kz</p>
                </div>
                <span className="rounded border border-success/30 bg-success-container px-2.5 py-1 text-[11px] font-semibold text-on-success-container">
                  Prestação diária
                </span>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-light-outline-variant pt-3 text-body-sm">
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">COD recebido</span>
                  <span className="font-mono text-brand-navy">18.000 Kz</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Tarifa e comissão</span>
                  <span className="font-mono text-brand-navy">−3.400 Kz</span>
                </div>
                <div className="flex justify-between border-t border-light-outline-variant pt-1.5 font-semibold">
                  <span className="text-brand-navy">Líquido transferido</span>
                  <span className="font-mono text-brand-navy">14.600 Kz</span>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-light-on-surface-variant">
                Exemplo de conta demo. Valores variam com a tarifa e a comissão de 5%.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              Operação
            </p>
            <h2 className="section-title mt-3">Como funciona o DropLink</h2>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-light-outline-variant bg-white p-5">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-brand-navy text-label-md font-bold text-brand-navy">
                  {index + 1}
                </span>
                <h3 className="mt-3 font-headline text-title-md text-brand-navy">{step.title}</h3>
                <p className="mt-1 text-body-sm text-light-on-surface-variant">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              Soluções
            </p>
            <h2 className="section-title mt-3">Escolha o modelo da sua operação</h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PLANS.map((plan) => {
              const Icon = plan.icon;
              return (
                <article
                  key={plan.title}
                  className="flex flex-col rounded-lg border border-light-outline-variant bg-white p-5"
                >
                  <span className="grid h-11 w-11 place-items-center rounded bg-brand-navy text-brand-orange">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-headline text-title-lg text-brand-navy">{plan.title}</h3>
                  <p className="mt-2 flex-1 text-body-sm text-light-on-surface-variant">{plan.text}</p>
                  {plan.to ? (
                    <Link to={plan.to} className="link-soft mt-4 inline-flex items-center gap-1.5">
                      {plan.cta}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <a
                      href={whatsappFor(settings, `Olá! Quero saber mais sobre ${plan.title}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="link-soft mt-4 inline-flex items-center gap-1.5"
                    >
                      {plan.cta}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand
        title="Prepare a próxima campanha com logística garantida"
        description="Fale com a equipa e desenhe um plano de entregas adequado ao volume da sua loja."
        primaryLabel="Solicitar recolha"
      />
    </div>
  );
};

export default Business;
