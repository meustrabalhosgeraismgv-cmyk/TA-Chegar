import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Send, X } from 'lucide-react';
import api from '../services/api';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';
import { usePickup } from './PickupModal';

interface AssistantLink {
  label: string;
  href: string;
  external?: boolean;
}

interface Message {
  id: number;
  role: 'assistant' | 'user';
  text: string;
  links?: AssistantLink[];
}

interface KnowledgeItem {
  id: string;
  intent: string;
  keywords: string[];
  answer: string;
  links: AssistantLink[];
}

const QUICK_PROMPTS = ['Simular tarifa', 'Rastrear encomenda', 'Pedir recolha', 'Falar com a equipa'];

const TceAssistant = () => {
  const { settings, whatsappLink } = useSiteConfig();
  const { openPickup } = usePickup();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'Olá! Sou o Zito, apoio da Tá Chegar Express. Posso ajudar com tarifas, prazos, rastreio no mapa, DropLink e recolhas. Em que posso ser útil?',
      links: [
        { label: 'Ver serviços', href: '/servicos' },
        { label: 'Rastrear no mapa', href: '/rastreio' },
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);
  const idRef = useRef(2);

  const nextId = () => {
    idRef.current += 1;
    return idRef.current;
  };

  useEffect(() => {
    if (!open || knowledge.length > 0) return;
    api
      .get<KnowledgeItem[] | { knowledge?: KnowledgeItem[] }>('/assistant')
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data.knowledge;
        if (list?.length) setKnowledge(list);
      })
      .catch(() => undefined);
  }, [open, knowledge.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
    },
    []
  );

  const answer = useMemo(() => {
    const catalog: AssistantLink[] = [
      { label: 'Serviços', href: '/servicos' },
      { label: 'Tarifas', href: '/tarifas' },
      { label: 'Rastreio', href: '/rastreio' },
      { label: 'Falar no WhatsApp', href: whatsappLink, external: true },
    ];

    return (raw: string): { text: string; links: AssistantLink[] } => {
      const codeMatch = raw.toUpperCase().match(/\b(?:TCE|HBL)-\d{4}-\d{4}\b/);
      if (codeMatch) {
        const code = codeMatch[0];
        return {
          text: `Encontrei a referência ${code}. Pode acompanhar a localização do estafeta e o percurso até ao destino no mapa de rastreio.`,
          links: [
            { label: 'Ver no mapa', href: `/rastreio?codigo=${encodeURIComponent(code)}` },
            { label: 'Falar no WhatsApp', href: whatsappLink, external: true },
          ],
        };
      }

      const value = raw
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (/^(ola|oi|bom dia|boa tarde|boa noite|hello|hi)\b/.test(value)) {
        return {
          text: 'Olá! Sou o Zito. Diga-me o que precisa: simular uma tarifa, rastrear uma encomenda no mapa, conhecer o DropLink ou pedir uma recolha.',
          links: catalog,
        };
      }
      if (/obrigad|agradec|thanks|valeu/.test(value)) {
        return {
          text: 'De nada. Se precisar de mais alguma coisa, estamos por aqui.',
          links: [{ label: 'Falar no WhatsApp', href: whatsappLink, external: true }],
        };
      }
      if (/(falar|atendente|humano|equipa|contacto|telefone|whatsapp)/.test(value)) {
        return {
          text: `Pode falar com a equipa pelo WhatsApp ${settings.phone} ou pelo e-mail ${settings.email}. Atendemos ${settings.hours}.`,
          links: [
            { label: 'Abrir WhatsApp', href: whatsappLink, external: true },
            { label: 'Enviar e-mail', href: `mailto:${settings.email}`, external: true },
          ],
        };
      }

      const hit = knowledge.find((item) =>
        item.keywords.some((keyword) => keyword.length >= 3 && value.includes(keyword.toLowerCase()))
      );
      if (hit) {
        return { text: hit.answer, links: hit.links?.length ? hit.links : catalog };
      }

      return {
        text:
          'Posso ajudar com tarifas, prazos, rastreio, DropLink, recolhas e contactos. Para um assunto específico, fale com a equipa — respondemos durante o horário de atendimento.',
        links: catalog,
      };
    };
  }, [knowledge, settings, whatsappLink]);

  const pushAssistant = (text: string, links?: AssistantLink[]) => {
    setMessages((prev) => [...prev, { id: nextId(), role: 'assistant', text, links }]);
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    if (/^(pedir recolha|recolha)$/i.test(text)) {
      pushAssistant(
        'Vou abrir a ficha de recolha para preencher os dados do remetente e do destinatário.',
        [{ label: 'Pedir recolha', href: '#pickup' }]
      );
      setOpen(false);
      openPickup();
      return;
    }

    setInput('');
    setMessages((prev) => [...prev, { id: nextId(), role: 'user', text }]);
    setTyping(true);

    const timer = window.setTimeout(() => {
      const reply = answer(text);
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'assistant', text: reply.text, links: reply.links },
      ]);
      setTyping(false);
    }, 420);
    timersRef.current.push(timer);
  };

  const renderLink = (link: AssistantLink, index: number) => {
    const className =
      'inline-flex items-center gap-1 rounded border border-light-outline-variant bg-white px-3 py-1 text-label-sm font-semibold text-brand-navy transition-colors hover:border-brand-orange hover:bg-brand-orange-tint';

    if (link.href === '#pickup' || /pedir recolha/i.test(link.label)) {
      return (
        <button
          key={index}
          type="button"
          onClick={() => {
            setOpen(false);
            openPickup();
          }}
          className={className}
        >
          {link.label}
        </button>
      );
    }
    if (link.external) {
      return (
        <a
          key={index}
          href={link.href}
          target={link.href.startsWith('http') ? '_blank' : undefined}
          rel="noreferrer"
          className={className}
        >
          {link.label}
        </a>
      );
    }
    return (
      <Link key={index} to={link.href} onClick={() => setOpen(false)} className={className}>
        {link.label}
      </Link>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Fechar apoio ao cliente' : 'Abrir apoio ao cliente'}
        className="fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded bg-brand-navy py-2 pl-2 pr-4 text-white shadow-card hover:bg-light-primary sm:right-6"
      >
        <span className="relative">
          <img
            src="/brand/avatar-zito.jpg"
            alt=""
            className="h-10 w-10 rounded object-cover"
          />
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-brand-navy bg-success" />
        </span>
        <span className="hidden text-left sm:block">
          <span className="block font-label text-label-md font-bold leading-tight">Zito</span>
          <span className="block text-[11px] leading-tight text-light-inverse-primary">
            Apoio Tá Chegar
          </span>
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end p-0 sm:p-6">
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-brand-navy/30"
          />
          <div className="relative flex h-[86vh] w-full flex-col overflow-hidden rounded-t-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card sm:h-[560px] sm:w-[380px] sm:rounded-lg">
            <div className="flex items-center gap-3 bg-brand-navy px-4 py-3">
              <span className="relative shrink-0">
                <img
                  src="/brand/avatar-zito.jpg"
                  alt="Zito"
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white/25"
                />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-brand-navy bg-success" />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="truncate font-headline text-[15px] font-bold text-white">
                  Zito · Apoio Tá Chegar
                </p>
                <p className="truncate text-[11px] text-light-inverse-primary">
                  {typing ? 'A preparar resposta…' : 'Resposta imediata · Seg–Sáb 08h–18h'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar apoio"
                className="grid h-8 w-8 place-items-center rounded bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-light-surface-container-low px-3 py-3"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'items-end justify-start gap-2'}`}
                >
                  {message.role === 'assistant' && (
                    <img
                      src="/brand/avatar-zito.jpg"
                      alt=""
                      className="mb-0.5 h-7 w-7 shrink-0 rounded-full object-cover"
                    />
                  )}
                  <div
                    className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-body-sm ${
                      message.role === 'user'
                        ? 'bg-brand-navy text-white'
                        : 'border border-light-outline-variant bg-white text-brand-navy'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
                    {message.links && message.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {message.links.map(renderLink)}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {typing && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-lg border border-light-outline-variant bg-white px-3.5 py-2.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-orange" />
                    <span className="text-body-sm text-light-on-surface-variant">
                      A preparar resposta…
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-light-outline-variant bg-white px-3 pb-3 pt-2">
              <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => send(prompt)}
                    className="shrink-0 rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-brand-navy hover:border-brand-orange"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Escreva a sua mensagem…"
                  aria-label="Mensagem para o apoio ao cliente"
                  className="field h-10 flex-1 text-body-sm"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || typing}
                  aria-label="Enviar mensagem"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-orange text-white hover:bg-brand-orange-hover disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TceAssistant;
