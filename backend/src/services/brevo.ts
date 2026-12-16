import { env } from '../config/env';

interface AccountEmailData {
  name: string;
  email: string;
  accountType: string;
  storeName?: string;
  phone?: string;
}

const BREVO_API = 'https://api.brevo.com/v3';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

const accountTypeLabel: Record<string, string> = {
  particular: 'Particular',
  droplink: 'DropLink',
  empresa: 'Empresa',
};

const brevoRequest = async <T>(path: string, body: unknown): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${BREVO_API}${path}`, {
      method: 'POST',
      headers: {
        'api-key': env.brevoApiKey,
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
      code?: string;
    } & T;
    if (!response.ok) {
      throw new Error(
        `Brevo API ${response.status}: ${payload.message || payload.code || response.statusText}`
      );
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
};

const splitName = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || name,
    lastName: parts.slice(1).join(' '),
  };
};

export const addRegisteredContact = async (account: AccountEmailData) => {
  if (!env.brevoApiKey || !env.brevoListId) return;
  const { firstName, lastName } = splitName(account.name);
  await brevoRequest('/contacts', {
    email: account.email.toLowerCase(),
    attributes: {
      FIRSTNAME: firstName,
      LASTNAME: lastName,
    },
    listIds: [env.brevoListId],
    updateEnabled: true,
  });
};

export const sendWelcomeEmail = async (account: AccountEmailData) => {
  if (!env.brevoApiKey) return null;

  const { firstName } = splitName(account.name);
  const loginUrl = `${env.appUrl.replace(/\/$/, '')}/entrar`;
  const typeLabel = accountTypeLabel[account.accountType] || 'Cliente';
  const storeLine = account.storeName ? `<p style="margin:0 0 8px;color:#475569;">Loja / empresa: <strong>${escapeHtml(account.storeName)}</strong></p>` : '';

  const htmlContent = `
  <div style="background:#f1f5f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:#0b2545;padding:24px 28px;color:#ffffff;">
        <p style="margin:0;font-size:20px;font-weight:700;">Tá Chegar Express</p>
        <p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">Logística e Distribuição, Lda.</p>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 14px;font-size:22px;color:#0b2545;">Bem-vindo(a), ${escapeHtml(firstName)}!</h1>
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
          A sua conta <strong>${escapeHtml(typeLabel)}</strong> na Tá Chegar Express foi criada com sucesso.
          Já pode aceder ao portal para acompanhar encomendas, guardar moradas e solicitar recolhas.
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:18px 0;">
          <p style="margin:0 0 8px;color:#475569;">Email de acesso: <strong>${escapeHtml(account.email)}</strong></p>
          ${account.phone ? `<p style="margin:0 0 8px;color:#475569;">Telefone: <strong>${escapeHtml(account.phone)}</strong></p>` : ''}
          ${storeLine}
        </div>
        <p style="text-align:center;margin:24px 0;">
          <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#f97316;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:8px;">
            Entrar no portal
          </a>
        </p>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
          Precisa de ajuda? Fale com a nossa equipa pelo WhatsApp <strong>+244 923 032 816</strong> ou
          responda a este email para <strong>geral@tachegarexpress.ao</strong>.
        </p>
      </div>
      <div style="background:#f8fafc;padding:16px 28px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
        Tá Chegar Express · Base Huambo, Angola · Seg–Sáb, 08h00–18h00
      </div>
    </div>
  </div>`;

  const textContent = [
    `Olá, ${firstName}!`,
    '',
    `A sua conta ${typeLabel} na Tá Chegar Express foi criada com sucesso.`,
    `Email de acesso: ${account.email}`,
    account.phone ? `Telefone: ${account.phone}` : '',
    account.storeName ? `Loja / empresa: ${account.storeName}` : '',
    '',
    `Entre no portal: ${loginUrl}`,
    '',
    'Precisa de ajuda? WhatsApp: +244 923 032 816',
    'Tá Chegar Express · Base Huambo, Angola',
  ]
    .filter((line) => line !== '')
    .join('\n');

  return brevoRequest<{ messageId?: string }>('/smtp/email', {
    sender: {
      name: env.brevoSenderName,
      email: env.brevoSenderEmail,
    },
    to: [{ email: account.email, name: account.name }],
    subject: 'Bem-vindo à Tá Chegar Express',
    htmlContent,
    textContent,
  });
};
