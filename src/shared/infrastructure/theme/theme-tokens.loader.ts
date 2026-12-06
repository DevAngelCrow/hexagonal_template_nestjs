import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface DocsLoginTokens {
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  radialGlow: string;
  cardBg: string;
  cardBorder: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  inputPlaceholder: string;
  textPrimary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryActive: string;
  primaryContrast: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
}

export interface EmailTokens {
  surface: string;
  cardBg: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryContrast: string;
  primarySoftBg: string;
  primarySoftBorder: string;
}

export interface ThemeTokens {
  docsLogin: DocsLoginTokens;
  email: EmailTokens;
}

const DEFAULT_THEME_TOKENS: ThemeTokens = {
  docsLogin: {
    bgFrom: '#020617',
    bgVia: '#0f172a',
    bgTo: '#022c22',
    radialGlow: 'rgba(16, 185, 129, 0.15)',
    cardBg: 'rgba(15, 23, 42, 0.80)',
    cardBorder: 'rgba(51, 65, 85, 0.40)',
    inputBg: '#0f172a',
    inputBorder: '#334155',
    inputText: '#f8fafc',
    inputPlaceholder: '#94a3b8',
    textPrimary: '#ffffff',
    textMuted: '#94a3b8',
    primary: '#059669',
    primaryHover: '#047857',
    primaryActive: '#065f46',
    primaryContrast: '#ffffff',
    dangerBg: 'rgba(239, 68, 68, 0.10)',
    dangerBorder: 'rgba(239, 68, 68, 0.30)',
    dangerText: '#f87171',
  },
  email: {
    surface: '#f8fafc',
    cardBg: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#64748b',
    primary: '#059669',
    primaryHover: '#047857',
    primaryContrast: '#ffffff',
    primarySoftBg: '#ecfdf5',
    primarySoftBorder: '#a7f3d0',
  },
};

let cachedTokens: ThemeTokens | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickTokenString(
  source: Record<string, unknown> | undefined,
  key: string,
  fallback: string,
): string {
  if (!source) return fallback;
  const raw = source[key];
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function parseDocsLoginTokens(raw: unknown): DocsLoginTokens {
  const source = isRecord(raw) ? raw : undefined;
  const defaults = DEFAULT_THEME_TOKENS.docsLogin;
  return {
    bgFrom: pickTokenString(source, 'bgFrom', defaults.bgFrom),
    bgVia: pickTokenString(source, 'bgVia', defaults.bgVia),
    bgTo: pickTokenString(source, 'bgTo', defaults.bgTo),
    radialGlow: pickTokenString(source, 'radialGlow', defaults.radialGlow),
    cardBg: pickTokenString(source, 'cardBg', defaults.cardBg),
    cardBorder: pickTokenString(source, 'cardBorder', defaults.cardBorder),
    inputBg: pickTokenString(source, 'inputBg', defaults.inputBg),
    inputBorder: pickTokenString(source, 'inputBorder', defaults.inputBorder),
    inputText: pickTokenString(source, 'inputText', defaults.inputText),
    inputPlaceholder: pickTokenString(
      source,
      'inputPlaceholder',
      defaults.inputPlaceholder,
    ),
    textPrimary: pickTokenString(source, 'textPrimary', defaults.textPrimary),
    textMuted: pickTokenString(source, 'textMuted', defaults.textMuted),
    primary: pickTokenString(source, 'primary', defaults.primary),
    primaryHover: pickTokenString(
      source,
      'primaryHover',
      defaults.primaryHover,
    ),
    primaryActive: pickTokenString(
      source,
      'primaryActive',
      defaults.primaryActive,
    ),
    primaryContrast: pickTokenString(
      source,
      'primaryContrast',
      defaults.primaryContrast,
    ),
    dangerBg: pickTokenString(source, 'dangerBg', defaults.dangerBg),
    dangerBorder: pickTokenString(
      source,
      'dangerBorder',
      defaults.dangerBorder,
    ),
    dangerText: pickTokenString(source, 'dangerText', defaults.dangerText),
  };
}

function parseEmailTokens(raw: unknown): EmailTokens {
  const source = isRecord(raw) ? raw : undefined;
  const defaults = DEFAULT_THEME_TOKENS.email;
  return {
    surface: pickTokenString(source, 'surface', defaults.surface),
    cardBg: pickTokenString(source, 'cardBg', defaults.cardBg),
    border: pickTokenString(source, 'border', defaults.border),
    text: pickTokenString(source, 'text', defaults.text),
    textSecondary: pickTokenString(
      source,
      'textSecondary',
      defaults.textSecondary,
    ),
    textMuted: pickTokenString(source, 'textMuted', defaults.textMuted),
    primary: pickTokenString(source, 'primary', defaults.primary),
    primaryHover: pickTokenString(
      source,
      'primaryHover',
      defaults.primaryHover,
    ),
    primaryContrast: pickTokenString(
      source,
      'primaryContrast',
      defaults.primaryContrast,
    ),
    primarySoftBg: pickTokenString(
      source,
      'primarySoftBg',
      defaults.primarySoftBg,
    ),
    primarySoftBorder: pickTokenString(
      source,
      'primarySoftBorder',
      defaults.primarySoftBorder,
    ),
  };
}

export function resetThemeTokensCache(): void {
  cachedTokens = null;
}

export function loadThemeTokens(
  tokensFilePath = path.join(__dirname, 'theme-tokens.json'),
): ThemeTokens {
  if (cachedTokens && tokensFilePath === path.join(__dirname, 'theme-tokens.json')) {
    return cachedTokens;
  }

  let parsed: unknown = null;
  try {
    if (fs.existsSync(tokensFilePath)) {
      const rawContent = fs.readFileSync(tokensFilePath, 'utf-8');
      parsed = JSON.parse(rawContent);
    }
  } catch {
    parsed = null;
  }

  const root = isRecord(parsed) ? parsed : {};
  const result: ThemeTokens = {
    docsLogin: parseDocsLoginTokens(root.docsLogin),
    email: parseEmailTokens(root.email),
  };

  if (tokensFilePath === path.join(__dirname, 'theme-tokens.json')) {
    cachedTokens = result;
  }

  return result;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

export function resolveSafeHttpUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getBrandLogoOrigin(configService: ConfigService): string | null {
  const safeUrl = resolveSafeHttpUrl(
    configService.get<string>('BRAND_LOGO_URL'),
  );
  if (!safeUrl) return null;
  try {
    return new URL(safeUrl).origin;
  } catch {
    return null;
  }
}

function getAppName(configService: ConfigService): string {
  const configured = configService.get<string>('APP_NAME')?.trim();
  return configured && configured.length > 0 ? configured : 'TemplateNestApp';
}

function getAppInitials(appName: string): string {
  const words = appName
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter((word) => word.length > 0);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] ?? 'AP';
  return single.slice(0, 2).toUpperCase();
}

export function buildDocsBrandBadgeHtml(
  configService: ConfigService,
  tokens: DocsLoginTokens,
): string {
  const appName = getAppName(configService);
  const safeLogoUrl = resolveSafeHttpUrl(
    configService.get<string>('BRAND_LOGO_URL'),
  );
  if (safeLogoUrl) {
    return `<img src="${escapeHtml(safeLogoUrl)}" alt="${escapeHtml(appName)}" class="brand-logo-img" />`;
  }
  return `<div class="brand-badge" style="background-color: ${tokens.primary};" aria-hidden="true">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  </div>`;
}

export function buildEmailBrandHeaderHtml(
  configService: ConfigService,
  tokens: EmailTokens,
): string {
  const appName = getAppName(configService);
  const safeAppName = escapeHtml(appName);
  const safeLogoUrl = resolveSafeHttpUrl(
    configService.get<string>('BRAND_LOGO_URL'),
  );

  if (safeLogoUrl) {
    return `<img src="${escapeHtml(safeLogoUrl)}" alt="${safeAppName}" style="max-height: 48px; width: auto; display: block; margin: 0 auto;" />`;
  }

  const initials = escapeHtml(getAppInitials(appName));
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto;">
    <tr>
      <td align="center" valign="middle" width="44" height="44" style="background-color: ${tokens.primary}; border-radius: 12px; color: ${tokens.primaryContrast}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">
        ${initials}
      </td>
      <td style="padding-left: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 18px; font-weight: 700; color: ${tokens.text}; letter-spacing: -0.02em;">
        ${safeAppName}
      </td>
    </tr>
  </table>`;
}

export function compileHtmlTemplate(
  html: string,
  escapedVariables: Record<string, string>,
  rawTrustedHtmlVariables: Record<string, string> = {},
): string {
  const merged: Record<string, string> = {};
  for (const [key, value] of Object.entries(escapedVariables)) {
    merged[key] = escapeHtml(value ?? '');
  }
  for (const [key, value] of Object.entries(rawTrustedHtmlVariables)) {
    merged[key] = value ?? '';
  }

  return Object.entries(merged).reduce((acc, [key, value]) => {
    const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
    return acc.replaceAll(regex, value);
  }, html);
}

export function getDocsLoginTemplateContext(configService: ConfigService): {
  escapedVars: Record<string, string>;
  rawHtmlVars: Record<string, string>;
} {
  const { docsLogin } = loadThemeTokens();
  const appName = getAppName(configService);
  return {
    escapedVars: {
      APP_NAME: appName,
      BG_FROM: docsLogin.bgFrom,
      BG_VIA: docsLogin.bgVia,
      BG_TO: docsLogin.bgTo,
      RADIAL_GLOW: docsLogin.radialGlow,
      CARD_BG: docsLogin.cardBg,
      CARD_BORDER: docsLogin.cardBorder,
      INPUT_BG: docsLogin.inputBg,
      INPUT_BORDER: docsLogin.inputBorder,
      INPUT_TEXT: docsLogin.inputText,
      INPUT_PLACEHOLDER: docsLogin.inputPlaceholder,
      COLOR_TEXT: docsLogin.textPrimary,
      COLOR_TEXT_MUTED: docsLogin.textMuted,
      COLOR_PRIMARY: docsLogin.primary,
      COLOR_PRIMARY_HOVER: docsLogin.primaryHover,
      COLOR_PRIMARY_ACTIVE: docsLogin.primaryActive,
      COLOR_PRIMARY_CONTRAST: docsLogin.primaryContrast,
      COLOR_DANGER_BG: docsLogin.dangerBg,
      COLOR_DANGER_BORDER: docsLogin.dangerBorder,
      COLOR_DANGER_TEXT: docsLogin.dangerText,
    },
    rawHtmlVars: {
      BRAND_BADGE_HTML: buildDocsBrandBadgeHtml(configService, docsLogin),
    },
  };
}

export function getEmailTemplateContext(configService: ConfigService): {
  escapedVars: Record<string, string>;
  rawHtmlVars: Record<string, string>;
} {
  const { email } = loadThemeTokens();
  const appName = getAppName(configService);
  return {
    escapedVars: {
      APP_NAME: appName,
      CURRENT_YEAR: String(new Date().getFullYear()),
      COLOR_SURFACE: email.surface,
      COLOR_CARD: email.cardBg,
      COLOR_BORDER: email.border,
      COLOR_TEXT: email.text,
      COLOR_TEXT_SECONDARY: email.textSecondary,
      COLOR_TEXT_MUTED: email.textMuted,
      COLOR_PRIMARY: email.primary,
      COLOR_PRIMARY_HOVER: email.primaryHover,
      COLOR_PRIMARY_CONTRAST: email.primaryContrast,
      COLOR_PRIMARY_SOFT_BG: email.primarySoftBg,
      COLOR_PRIMARY_SOFT_BORDER: email.primarySoftBorder,
    },
    rawHtmlVars: {
      BRAND_HEADER_HTML: buildEmailBrandHeaderHtml(configService, email),
    },
  };
}
