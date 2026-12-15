import { Check, Eye, HeartHandshake, Target } from 'lucide-react';
import PageHero from '../components/PageHero';
import CtaBand from '../components/CtaBand';

const VALUES = [
  {
    icon: Target,
    title: 'Missão',
    text: 'Ligar pessoas e negócios com entregas fiáveis, transparentes e acessíveis no Huambo e no corredor para Luanda.',
  },
  {
    icon: Eye,
    title: 'Visão',
    text: 'Ser a referência de logística de proximidade no planalto central, com uma rede nacional construída passo a passo.',
  },
  {
    icon: HeartHandshake,
    title: 'Valores',
    text: 'Transparência no preço, responsabilidade com cada encomenda e proximidade no atendimento.',
  },
];

const NUMBERS = [
  { value: '> 95%', label: 'Entregas dentro do prazo' },
  { value: '2', label: 'Rondas urbanas diárias' },
  { value: '3', label: 'Expedições semanais a Luanda' },
  { value: '8', label: 'Estados registados por envio' },
];

const About = () => (
  <div>
    <PageHero
      eyebrow="A empresa"
      title="Logística de proximidade, feita no Huambo"
      description="A Tá Chegar Express nasceu para resolver um problema simples: entregar com confiança, sem obrigar o cliente a deslocar-se ou a adivinhar onde está a encomenda."
      breadcrumb={[{ label: 'Empresa' }]}
    />

    <section className="bg-light-surface py-12 lg:py-16">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
            <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
            Quem somos
          </p>
          <h2 className="section-title mt-3">Uma operação construída à medida do cliente</h2>
          <div className="mt-4 space-y-3 text-body-md text-light-on-surface-variant">
            <p>
              Recolhemos à porta, conferimos cada volume, emitimos um código individual e
              acompanhamos a encomenda até à prova de entrega. É este processo que permite prometer
              prazos com realismo e resolver ocorrências com rapidez.
            </p>
            <p>
              Trabalhamos com particulares, escritórios, clínicas, farmácias, escolas e lojas online.
              Para o comércio electrónico, o DropLink junta entrega e cobrança numa única operação,
              com prestação de contas diária.
            </p>
            <p>
              A base operacional fica no Huambo e o corredor para Luanda funciona em expedições
              regulares. A expansão para Benguela, Bié e Huíla é feita com parceiros seleccionados e
              acompanhamento directo.
            </p>
          </div>

          <ul className="mt-6 space-y-2 text-body-sm text-light-on-surface-variant">
            {[
              'Atendimento directo, sem centrais automáticas',
              'Preço confirmado antes da recolha',
              'Registo fotográfico e assinatura na entrega',
              'Contas empresariais com facturação mensal',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <figure className="overflow-hidden rounded-lg border border-light-outline-variant bg-white">
          <img
            src="/brand/office.jpg"
            alt="Equipa da Tá Chegar Express na base do Huambo"
            className="h-[320px] w-full object-cover sm:h-[400px]"
            loading="lazy"
          />
          <figcaption className="border-t border-light-outline-variant px-4 py-3 text-body-sm text-light-on-surface-variant">
            Base operacional no Huambo, com conferência e expedição no mesmo dia.
          </figcaption>
        </figure>
      </div>
    </section>

    <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
      <div className="container-page">
        <div className="grid gap-4 md:grid-cols-3">
          {VALUES.map((value) => {
            const Icon = value.icon;
            return (
              <article
                key={value.title}
                className="rounded-lg border border-light-outline-variant bg-white p-5"
              >
                <span className="grid h-11 w-11 place-items-center rounded bg-brand-navy text-brand-orange">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-headline text-title-lg text-brand-navy">{value.title}</h2>
                <p className="mt-2 text-body-sm text-light-on-surface-variant">{value.text}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-2 divide-light-outline-variant rounded-lg border border-light-outline-variant bg-white sm:grid-cols-4 sm:divide-x">
          {NUMBERS.map((item) => (
            <div key={item.label} className="px-4 py-5 text-center">
              <p className="font-display text-headline-lg font-bold text-brand-navy">{item.value}</p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-light-surface py-12 lg:py-16">
      <div className="container-page grid gap-10 lg:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
            <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
            Compromisso
          </p>
          <h2 className="section-title mt-3">O que pode esperar de nós</h2>
          <p className="mt-3 text-body-lg text-light-on-surface-variant">
            Processos claros, comunicação directa e responsabilidade em cada etapa. Se algo não
            correr como previsto, a equipa resolve — não transfere o problema para o cliente.
          </p>
        </div>

        <div className="divide-y divide-light-outline-variant rounded-lg border border-light-outline-variant bg-white">
          {[
            ['Conferência na origem', 'Peso, acondicionamento e valor declarado verificados antes do transporte.'],
            ['Rastreio individual', 'Cada envio tem código próprio e linha temporal de oito estados.'],
            ['Prova de entrega', 'Hora, recebedor e assinatura ou código registados no momento da entrega.'],
            ['Prestação de contas', 'Para lojas online, o líquido do COD é transferido com extracto diário.'],
          ].map(([title, text]) => (
            <div key={title} className="p-5">
              <p className="font-label text-label-md font-semibold text-brand-navy">{title}</p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <CtaBand
      title="Conheça a operação na prática"
      description="Solicite uma recolha ou visite a base do Huambo. A equipa mostra o processo e esclarece qualquer dúvida."
    />
  </div>
);

export default About;
