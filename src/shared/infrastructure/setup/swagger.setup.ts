import { INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { verify as jwtVerify } from 'jsonwebtoken';
import { extractSafeCookie } from '@/shared/infrastructure/http/utils/cookie-parser.util';
import { isDocsAccessTokenPayload } from '@/shared/infrastructure/http/middleware/docs-auth.middleware';
import { TemplateResolverPort } from '@/shared/application/ports/template-resolver.port';
import {
  compileHtmlTemplate,
  getBrandLogoOrigin,
  getDocsLoginTemplateContext,
} from '@/shared/infrastructure/theme/theme-tokens.loader';

async function resolveDocsLoginHtml(
  app: INestApplication,
  configService: ConfigService,
  turnstileSiteKey: string,
  defaultDocsLoginHtml: string,
): Promise<string> {
  try {
    const templateResolver = app.get(TemplateResolverPort, { strict: false });
    const resolved = await templateResolver.resolveByCode('DOCS_LOGIN');
    if (!resolved.html || resolved.html.trim().length === 0) {
      return defaultDocsLoginHtml;
    }
    const { escapedVars, rawHtmlVars } =
      getDocsLoginTemplateContext(configService);
    return compileHtmlTemplate(
      resolved.html,
      {
        ...escapedVars,
        TURNSTILE_SITE_KEY: turnstileSiteKey,
      },
      rawHtmlVars,
    );
  } catch {
    return defaultDocsLoginHtml;
  }
}

export function setupSwagger(
  app: INestApplication,
  configService: ConfigService,
): void {
  const isDevelopment =
    configService.get<string>('NODE_ENV')?.trim() === 'development';

  const config = new DocumentBuilder()
    .setTitle('Backend template api')
    .setDescription('API Docs')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        in: 'header',
        description: 'Ingrese el JWT',
      },
      'JWT-auth',
    )
    .build();

  const turnstileEnabled =
    configService.get<boolean>('TURNSTILE_ENABLED') === true;
  const turnstileSiteKey = turnstileEnabled
    ? (configService.get<string>('CLOUDFLARE_TURNSTILE_SITE_KEY')?.trim() ?? '')
    : '';
  if (turnstileEnabled && !turnstileSiteKey) {
    Logger.warn(
      'TURNSTILE_ENABLED=true sin CLOUDFLARE_TURNSTILE_SITE_KEY: el login de /api/docs/login no podrá emitir token Turnstile.',
      'SwaggerSetup',
    );
  }
  const brandLogoOrigin = getBrandLogoOrigin(configService);

  // Looser CSP only for docs routes — Swagger/Scalar inject inline scripts
  // and styles, and Scalar pulls assets from cdn.jsdelivr.net.
  const docsCsp = helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          'https://cdn.jsdelivr.net',
          ...(turnstileSiteKey ? ['https://challenges.cloudflare.com'] : []),
        ],
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
        ],
        'img-src': [
          "'self'",
          'data:',
          'https://cdn.jsdelivr.net',
          ...(brandLogoOrigin ? [brandLogoOrigin] : []),
        ],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        ...(turnstileSiteKey
          ? {
              'frame-src': ["'self'", 'https://challenges.cloudflare.com'],
              'connect-src': ["'self'", 'https://challenges.cloudflare.com'],
            }
          : {}),
      },
    },
    strictTransportSecurity: isDevelopment
      ? false
      : {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        },
  });

  app.use(
    [
      '/api/docs',
      '/api/docs-json',
      '/api/docs/login',
      '/api/docs/logout',
      '/docs',
    ],
    docsCsp,
  );

  const jwtSecret = configService.get<string>('JWT_SECRET') ?? '';

  const templatePath = path.join(
    __dirname,
    '..',
    'views',
    'docs-login.html',
  );

  const { escapedVars, rawHtmlVars } =
    getDocsLoginTemplateContext(configService);

  const defaultDocsLoginHtml = compileHtmlTemplate(
    fs.readFileSync(templatePath, 'utf-8'),
    {
      ...escapedVars,
      TURNSTILE_SITE_KEY: turnstileSiteKey,
    },
    rawHtmlVars,
  );

  // ── Login page ──────────────────────────────────────────────────────────
  app.use('/api/docs/login', (req: Request, res: Response): void => {
    if (req.method !== 'GET') {
      res.status(405).send('Method Not Allowed');
      return;
    }
    void resolveDocsLoginHtml(
      app,
      configService,
      turnstileSiteKey,
      defaultDocsLoginHtml,
    ).then((html) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    });
  });

  // ── Logout ───────────────────────────────────────────────────────────────
  app.use('/api/docs/logout', (req: Request, res: Response) => {
    if (req.method !== 'GET') {
      return res.status(405).send('Method Not Allowed');
    }
    res.clearCookie('docs_access', {
      httpOnly: true,
      sameSite: 'strict',
      secure: !isDevelopment,
      path: '/',
    });
    res.redirect('/api/docs/login');
  });

  // ── JWT-cookie middleware ────────────────────────────────────────────────
  const docsJwtCookieMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const token = extractSafeCookie(req, 'docs_access');
    if (!token) {
      const redirect = encodeURIComponent(req.originalUrl);
      return res.redirect(`/api/docs/login?redirect=${redirect}`);
    }

    try {
      const decoded: unknown = jwtVerify(token, jwtSecret);
      if (!isDocsAccessTokenPayload(decoded)) {
        const redirect = encodeURIComponent(req.originalUrl);
        return res.redirect(`/api/docs/login?redirect=${redirect}`);
      }
      return next();
    } catch {
      const redirect = encodeURIComponent(req.originalUrl);
      return res.redirect(`/api/docs/login?redirect=${redirect}`);
    }
  };

  app.use(['/api/docs', '/api/docs-json', '/docs'], docsJwtCookieMiddleware);

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'API Docs - Swagger UI',
    swaggerOptions: {
      persistAuthorization: true,
    },
    jsonDocumentUrl: 'api/docs-json',
  });

  app.use(
    '/docs',
    apiReference({
      spec: {
        content: document,
      },
      theme: 'bluePlanet',
      layout: 'modern',
      metaData: {
        title: 'Backend Template API - Scalar',
        description: 'Documentación interactiva de la API',
        favicon: 'https://docs.scalar.com/favicon.png',
      },
    }),
  );
}
