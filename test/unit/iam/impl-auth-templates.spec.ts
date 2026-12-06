import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { Cache } from 'cache-manager';
import type { PrismaService } from '@/shared/infrastructure/persistence/prisma/prisma.service';
import type { TransactionContextService } from '@/shared/infrastructure/services/transaction-context.service';
import type { TemplateResolverPort } from '@/shared/application/ports/template-resolver.port';
import { ImplAuthPort } from '@/modules/iam/infrastructure/persistence/auth/auth-port-implementation/impl-auth.port';
import { PersonEmail } from '@/modules/iam/domain/value-objects/profile/person-value-object/person-email';
import { UserName } from '@/modules/iam/domain/value-objects/user/user-value-object/user-name';

const sendEmailMock = vi.fn().mockResolvedValue({ data: { id: 'email-1' }, error: null });

vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(function MockResend() {
    return {
      emails: {
        send: sendEmailMock,
      },
    };
  }),
}));

function makeConfigService(overrides: Record<string, string> = {}): ConfigService {
  const values: Record<string, string> = {
    EMAIL_API_KEY: 're_test_123',
    EMAIL_FROM: 'no-reply@acme.test',
    APP_NAME: 'Acme & Co',
    CLIENT_URL: 'https://app.acme.test',
    API_URL: 'https://api.acme.test/api/v1',
    CLIENT_VERIFY_EMAIL_ROUTE: '/verify-email',
    CLIENT_FORGOTTEN_PASSWORD: '/reset-password',
    CLIENT_CHANGE_EMAIL_ROUTE: '/change-email-confirm',
    ...overrides,
  };
  return {
    get: vi.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

describe('ImplAuthPort template resolution integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves VERIFY_EMAIL, FORGOT_PASSWORD, and EMAIL_CHANGE_CONFIRMATION dynamically without local caching', async () => {
    const resolveByCode = vi
      .fn()
      .mockResolvedValueOnce({
        code: 'VERIFY_EMAIL',
        subject: 'Hola {{USER_NAME}} — Verifica en {{APP_NAME}}',
        html: '<p>Hola {{USER_NAME}}</p><a href="{{VERIFICATION_URL}}">Verify</a>',
        isCustomized: true,
        version: 1,
      })
      .mockResolvedValueOnce({
        code: 'VERIFY_EMAIL',
        subject: null,
        html: '<p>V2 {{USER_NAME}}</p><a href="{{VERIFICATION_URL}}">Verify V2</a>',
        isCustomized: true,
        version: 2,
      })
      .mockResolvedValueOnce({
        code: 'FORGOT_PASSWORD',
        subject: 'Reset para {{USER_NAME}}\r\nExtra',
        html: '<p>{{USER_NAME}}</p><a href="{{RESET_PASSWORD_URL}}">Reset</a>',
        isCustomized: true,
        version: 1,
      })
      .mockResolvedValueOnce({
        code: 'EMAIL_CHANGE_CONFIRMATION',
        subject: '   ',
        html: '<p>{{USER_NAME}}</p><a href="{{CONFIRMATION_URL}}">Confirm</a>',
        isCustomized: false,
        version: 0,
      });

    const templateResolver: TemplateResolverPort = {
      resolveByCode,
    };

    const port = new ImplAuthPort(
      {} as PrismaService,
      {} as TransactionContextService,
      {} as JwtService,
      makeConfigService(),
      {} as Cache,
      templateResolver,
    );

    await port.sendVerificationEmail(
      new PersonEmail('ana@acme.test'),
      new UserName('Ana <Admin>'),
      { id: 'v-1', token: 'tok-1' },
    );

    expect(resolveByCode).toHaveBeenNthCalledWith(1, 'VERIFY_EMAIL');
    expect(sendEmailMock).toHaveBeenNthCalledWith(1, {
      from: 'no-reply@acme.test',
      to: 'ana@acme.test',
      subject: 'Hola Ana <Admin> — Verifica en Acme & Co',
      html: '<p>Hola Ana &lt;Admin&gt;</p><a href="https://app.acme.test/verify-email?url=https://api.acme.test/api/v1/auth/verify-email&amp;id=v-1&amp;token=tok-1">Verify</a>',
    });

    // Second call must pick up updated v2 template immediately (no stale process-local Map)
    await port.sendVerificationEmail(
      new PersonEmail('ana@acme.test'),
      new UserName('Ana'),
      { id: 'v-2', token: 'tok-2' },
    );

    expect(resolveByCode).toHaveBeenNthCalledWith(2, 'VERIFY_EMAIL');
    expect(sendEmailMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        subject: 'Verifica tu cuenta',
        html: expect.stringContaining('V2 Ana'),
      }),
    );

    await port.sendForgottenPasswordEmail(
      new PersonEmail('ana@acme.test'),
      new UserName('Carlos'),
      { id: 'f-1', token: 'tok-f' },
    );

    expect(resolveByCode).toHaveBeenNthCalledWith(3, 'FORGOT_PASSWORD');
    expect(sendEmailMock).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        subject: 'Reset para Carlos Extra',
        html: expect.stringContaining(
          'https://app.acme.test/reset-password?id=f-1&amp;token=tok-f',
        ),
      }),
    );

    await port.sendEmailChangeConfirmation(
      new PersonEmail('new@acme.test'),
      new UserName('Lucia'),
      { id: 'c-1', token: 'tok-c' },
    );

    expect(resolveByCode).toHaveBeenNthCalledWith(4, 'EMAIL_CHANGE_CONFIRMATION');
    expect(sendEmailMock).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({
        subject: 'Confirma tu cambio de correo electrónico',
        html: expect.stringContaining(
          'https://app.acme.test/change-email-confirm?url=https://api.acme.test/api/v1/auth/change-email/confirm&amp;id=c-1&amp;token=tok-c',
        ),
      }),
    );
  });
});
