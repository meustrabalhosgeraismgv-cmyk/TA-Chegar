import { useState } from 'react';
import { ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import PageHero from '../components/PageHero';
import CtaBand from '../components/CtaBand';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';
import { FAQS } from '../data/site';

const SUBJECTS = [
  'Solicitar recolha',
  'Rastreio de encomenda',
  'DropLink / Empresas',
  'Tarifas e prazos',
  'Reclamação ou ocorrência',
  'Outro assunto',
];

const Contact = () => {
  const { settings } = useSiteConfig();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    subject: SUBJECTS[0],
    message: '',
  });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = [
      `Olá! Sou ${form.name || 'um cliente'}.`,
      `Assunto: ${form.subject}.`,
      form.phone ? `Contacto: ${form.phone}.` : '',
      form.message ? `Mensagem: ${form.message}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    window.open(whatsappFor(settings, text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHero
        eyebrow="Contactos"
        title="Fale com a nossa equipa"
        description="Estamos disponíveis para recolhas, rastreio, propostas empresariais e apoio ao DropLink. Escolha o canal mais conveniente."
        breadcrumb={[{ label: 'Contactos' }]}
      />

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-3">
            <a
              href={whatsappFor(settings)}
              target="_blank"
              rel="noreferrer"
              className="flex items-start gap-3 rounded-lg border border-light-outline-variant bg-white p-5 hover:border-brand-orange"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div>
                <p className="font-label text-label-md font-semibold text-brand-navy">WhatsApp</p>
                <p className="text-body-sm text-light-on-surface-variant">{settings.phone}</p>
                <p className="mt-0.5 text-[11px] text-light-on-surface-variant">
                  Canal preferencial para recolhas e ocorrências.
                </p>
              </div>
            </a>

            <a
              href={`mailto:${settings.email}`}
              className="flex items-start gap-3 rounded-lg border border-light-outline-variant bg-white p-5 hover:border-brand-orange"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="font-label text-label-md font-semibold text-brand-navy">E-mail</p>
                <p className="break-all text-body-sm text-light-on-surface-variant">{settings.email}</p>
                <p className="mt-0.5 text-[11px] text-light-on-surface-variant">
                  Para propostas, facturação e assuntos formais.
                </p>
              </div>
            </a>

            <div className="flex items-start gap-3 rounded-lg border border-light-outline-variant bg-white p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="font-label text-label-md font-semibold text-brand-navy">Base operacional</p>
                <p className="text-body-sm text-light-on-surface-variant">{settings.base}</p>
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="link-soft mt-1 inline-block text-[11px]"
                >
                  Abrir localização no mapa
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-light-outline-variant bg-white p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="font-label text-label-md font-semibold text-brand-navy">Horário</p>
                <p className="text-body-sm text-light-on-surface-variant">{settings.hours}</p>
                <p className="mt-0.5 text-[11px] text-light-on-surface-variant">
                  Fecho de expedição para Luanda às 18h00.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-light-outline-variant bg-white p-5 sm:p-6"
          >
            <h2 className="font-headline text-headline-md text-brand-navy">Enviar mensagem</h2>
            <p className="mt-1 text-body-sm text-light-on-surface-variant">
              Preencha os dados e continue a conversa no WhatsApp. Respondemos durante o horário de
              atendimento.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-brand-navy">Nome</span>
                <input
                  required
                  value={form.name}
                  onChange={update('name')}
                  placeholder="O seu nome"
                  className="field"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-brand-navy">Telefone</span>
                <input
                  required
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="+244 9xx xxx xxx"
                  className="field"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md text-brand-navy">Assunto</span>
                <select value={form.subject} onChange={update('subject')} className="field">
                  {SUBJECTS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md text-brand-navy">Mensagem</span>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={update('message')}
                  placeholder="Descreva o que precisa…"
                  className="field resize-y"
                />
              </label>
            </div>

            <button type="submit" className="btn-primary mt-4 w-full">
              <Send className="h-4 w-4" />
              Continuar no WhatsApp
            </button>
            <p className="mt-2 text-[11px] text-light-on-surface-variant">
              Ao continuar, será aberto o WhatsApp com a mensagem preenchida. Nenhum dado é guardado
              neste site.
            </p>
          </form>
        </div>
      </section>

      <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              Dúvidas frequentes
            </p>
            <h2 className="section-title mt-3">Perguntas que recebemos todos os dias</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              Se não encontrar a resposta, fale connosco pelo WhatsApp {settings.phone}.
            </p>
            <a
              href={whatsappFor(settings)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline mt-5"
            >
              <Phone className="h-4 w-4" />
              Falar no WhatsApp
            </a>
          </div>

          <div className="divide-y divide-light-outline-variant rounded-lg border border-light-outline-variant bg-white">
            {FAQS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-label text-label-lg font-semibold text-brand-navy">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-light-on-surface-variant transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-body-sm text-light-on-surface-variant">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand />
    </div>
  );
};

export default Contact;
