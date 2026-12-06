import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  compileHtmlTemplate,
  getBrandLogoOrigin,
  getDocsLoginTemplateContext,
  getEmailTemplateContext,
  loadThemeTokens,
  resetThemeTokensCache,
} from '@/shared/infrastructure/theme/theme-tokens.loader';

const makeConfigService = (values: Record<string, string | undefined>): ConfigService =>
  ({
    get: vi.fn((key: string) => values[key]),
  }) as unknown as ConfigService;

describe('theme-tokens.loader & HTML views', () => {
  beforeEach(() => {
    resetThemeTokensCache();
  });

  it('loads theme-tokens.json aligned with frontend Emerald/Slate palette', () => {
    const tokens = loadThemeTokens();

    expect(tokens.docsLogin.bgFrom).toBe('#020617');
    expect(tokens.docsLogin.bgVia).toBe('#0f172a');
    expect(tokens.docsLogin.bgTo).toBe('#022c22');
    expect(tokens.docsLogin.primary).toBe('#059669');

    expect(tokens.email.surface).toBe('#f8fafc');
    expect(tokens.email.cardBg).toBe('#ffffff');
    expect(tokens.email.border).toBe('#e2e8f0');
    expect(tokens.email.primary).toBe('#059669');
  });

  it('uses fallback defaults safely if JSON path does not exist', () => {
    const tokens = loadThemeTokens('/non-existent/path/theme-tokens.json');
    expect(tokens.docsLogin.primary).toBe('#059669');
    expect(tokens.email.surface).toBe('#f8fafc');
  });

  it('renders safe brand badge/header and blocks unsafe BRAND_LOGO_URL protocols', () => {
    const unsafeConfig = makeConfigService({
      APP_NAME: '<script>alert(1)</script>App',
      BRAND_LOGO_URL: 'javascript:alert(1)',
    });

    const docsCtx = getDocsLoginTemplateContext(unsafeConfig);
    expect(docsCtx.rawHtmlVars.BRAND_BADGE_HTML).toContain('<svg');
    expect(docsCtx.rawHtmlVars.BRAND_BADGE_HTML).not.toContain('javascript:');
    expect(getBrandLogoOrigin(unsafeConfig)).toBeNull();

    const emailCtx = getEmailTemplateContext(unsafeConfig);
    expect(emailCtx.rawHtmlVars.BRAND_HEADER_HTML).not.toContain('<script>');
    expect(emailCtx.rawHtmlVars.BRAND_HEADER_HTML).toContain('&lt;script&gt;');
    expect(emailCtx.rawHtmlVars.BRAND_HEADER_HTML).not.toContain('javascript:');
  });

  it('renders BRAND_LOGO_URL img and extracts CSP origin when URL is valid HTTPS', () => {
    const config = makeConfigService({
      APP_NAME: 'Acme Suite',
      BRAND_LOGO_URL: 'https://cdn.acme.test/assets/logo.png',
    });

    const docsCtx = getDocsLoginTemplateContext(config);
    expect(docsCtx.rawHtmlVars.BRAND_BADGE_HTML).toContain(
      '<img src="https://cdn.acme.test/assets/logo.png"',
    );
    expect(getBrandLogoOrigin(config)).toBe('https://cdn.acme.test');

    const emailCtx = getEmailTemplateContext(config);
    expect(emailCtx.rawHtmlVars.BRAND_HEADER_HTML).toContain(
      '<img src="https://cdn.acme.test/assets/logo.png"',
    );
  });

  it('compiles docs-login.html with zero unresolved placeholders and escapes Turnstile key', () => {
    const templatePath = path.resolve(
      __dirname,
      '../../../src/shared/infrastructure/views/docs-login.html',
    );
    const rawHtml = fs.readFileSync(templatePath, 'utf-8');
    const config = makeConfigService({ APP_NAME: 'Enterprise API' });
    const { escapedVars, rawHtmlVars } = getDocsLoginTemplateContext(config);

    const compiled = compileHtmlTemplate(
      rawHtml,
      {
        ...escapedVars,
        TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      },
      rawHtmlVars,
    );

    expect(compiled).not.toMatch(/\{\{[^}]+\}\}/);
    expect(compiled).toContain('Enterprise API');
    expect(compiled).toContain('data-turnstile-site-key="1x00000000000000000000AA"');
    expect(compiled).toContain('#020617');
    expect(compiled).toContain('#059669');
  });

  it.each([
    {
      file: 'verify-email.html',
      vars: { USER_NAME: 'Ana <Admin>', VERIFICATION_URL: 'https://app.test/verify?id=1&token=abc' },
    },
    {
      file: 'email-forgot-password.html',
      vars: { USER_NAME: 'Carlos', RESET_PASSWORD_URL: 'https://app.test/reset?id=2&token=xyz' },
    },
    {
      file: 'email-change-confirmation.html',
      vars: { USER_NAME: 'Lucia', CONFIRMATION_URL: 'https://app.test/confirm?id=3&token=qwe' },
    },
  ])(
    'compiles $file cleanly without unresolved placeholders or broken LogoFacturacion.png',
    ({ file, vars }) => {
      const templatePath = path.resolve(
        __dirname,
        '../../../src/modules/iam/infrastructure/views',
        file,
      );
      const rawHtml = fs.readFileSync(templatePath, 'utf-8');
      const config = makeConfigService({ APP_NAME: 'TemplateNestApp' });
      const { escapedVars, rawHtmlVars } = getEmailTemplateContext(config);

      const compiled = compileHtmlTemplate(
        rawHtml,
        {
          ...escapedVars,
          ...vars,
        },
        rawHtmlVars,
      );

      expect(compiled).not.toMatch(/\{\{[^}]+\}\}/);
      expect(compiled).not.toContain('LogoFacturacion.png');
      expect(compiled).toContain('#f8fafc');
      expect(compiled).toContain('#059669');
      expect(compiled).not.toContain('<script>');
    },
  );
});
