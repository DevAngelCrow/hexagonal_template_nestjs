import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { setupSwagger } from '@/shared/infrastructure/setup/swagger.setup';
import { TemplateResolverPort } from '@/shared/application/ports/template-resolver.port';

vi.mock('@nestjs/swagger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@nestjs/swagger')>();
  return {
    ...actual,
    SwaggerModule: {
      createDocument: vi.fn().mockReturnValue({ openapi: '3.0.0', paths: {} }),
      setup: vi.fn(),
    },
  };
});

vi.mock('@scalar/nestjs-api-reference', () => ({
  apiReference: vi.fn().mockReturnValue((_req: unknown, _res: unknown, next: () => void) => next()),
}));

function makeConfigService(): ConfigService {
  const values: Record<string, string | boolean> = {
    NODE_ENV: 'development',
    TURNSTILE_ENABLED: true,
    CLOUDFLARE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
    JWT_SECRET: 'test-secret',
    APP_NAME: 'Acme API',
  };
  return {
    get: vi.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

function makeResponse() {
  let body: unknown;
  let statusCode = 200;
  const headers: Record<string, string> = {};
  const res = {
    status: vi.fn((code: number) => {
      statusCode = code;
      return res;
    }),
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
    }),
    send: vi.fn((payload: unknown) => {
      body = payload;
      return res;
    }),
    getStatus: () => statusCode,
    getBody: () => body,
    getHeaders: () => headers,
  };
  return res;
}

function createHarness(getImpl: (token: unknown, options?: unknown) => unknown) {
  let loginHandler: ((req: Request, res: Response) => void) | undefined;
  const app = {
    use: vi.fn((pathOrMiddleware: unknown, handler?: (req: Request, res: Response) => void) => {
      if (pathOrMiddleware === '/api/docs/login' && typeof handler === 'function') {
        loginHandler = handler;
      }
    }),
    get: vi.fn(getImpl),
  } as unknown as INestApplication;

  setupSwagger(app, makeConfigService());

  if (!loginHandler) {
    throw new Error('/api/docs/login handler was not registered');
  }
  return { app, loginHandler };
}

async function flushMicrotasks(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('setupSwagger dynamic DOCS_LOGIN resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves DOCS_LOGIN dynamically via app.get(TemplateResolverPort, { strict: false })', async () => {
    const resolveByCode = vi.fn().mockResolvedValue({
      code: 'DOCS_LOGIN',
      subject: null,
      html: '<html><body><h1>{{APP_NAME}}</h1><div data-sitekey="{{TURNSTILE_SITE_KEY}}"></div>{{BRAND_BADGE_HTML}}</body></html>',
      isCustomized: true,
      version: 3,
    });

    const { app, loginHandler } = createHarness((token) => {
      if (token === TemplateResolverPort) {
        return { resolveByCode };
      }
      return undefined;
    });

    const res = makeResponse();
    loginHandler({ method: 'GET' } as Request, res as unknown as Response);
    await flushMicrotasks();

    expect(app.get).toHaveBeenCalledWith(TemplateResolverPort, { strict: false });
    expect(resolveByCode).toHaveBeenCalledWith('DOCS_LOGIN');
    expect(res.getHeaders()['Content-Type']).toBe('text/html; charset=utf-8');
    expect(res.getBody()).toContain('<h1>Acme API</h1>');
    expect(res.getBody()).toContain('data-sitekey="1x00000000000000000000AA"');
  });

  it('falls back to boot-compiled defaultDocsLoginHtml if TemplateResolverPort throws', async () => {
    const { loginHandler } = createHarness(() => {
      throw new Error('DI or DB failure');
    });

    const res = makeResponse();
    loginHandler({ method: 'GET' } as Request, res as unknown as Response);
    await flushMicrotasks();

    expect(res.getHeaders()['Content-Type']).toBe('text/html; charset=utf-8');
    expect(res.getBody()).toContain('Acme API');
    expect(res.getBody()).toContain('data-turnstile-site-key="1x00000000000000000000AA"');
    expect(res.getBody()).toContain('<form');
  });

  it('rejects non-GET requests on /api/docs/login with 405', () => {
    const { loginHandler } = createHarness(() => ({ resolveByCode: vi.fn() }));
    const res = makeResponse();

    loginHandler({ method: 'POST' } as Request, res as unknown as Response);

    expect(res.getStatus()).toBe(405);
    expect(res.getBody()).toBe('Method Not Allowed');
  });
});
