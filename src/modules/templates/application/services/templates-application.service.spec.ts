import { describe, it, expect, vi } from 'vitest';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { Template } from '../../domain/aggregates/template.aggregate';
import { TemplateDefaultSourcePort } from '../../domain/ports/template-default-source.port';
import { TemplateRepository } from '../../domain/repositories/template.repository';
import { TemplatesApplicationService } from './templates-application.service';

const SYSTEM_ID = '00000000-0000-4000-8000-000000000201';
const EMAIL_CAT_ID = '00000000-0000-4000-8000-000000000101';

function createSystemTemplate(overrides?: {
  isCustomized?: boolean;
  htmlContent?: string | null;
  subject?: string | null;
  currentVersion?: number;
  active?: boolean;
}): Template {
  return new Template({
    id: SYSTEM_ID,
    categoryId: EMAIL_CAT_ID,
    categoryCode: 'EMAIL',
    editorType: 'VISUAL_EMAIL',
    code: 'VERIFY_EMAIL',
    name: 'Verificación de correo',
    description: null,
    subject: overrides?.subject ?? 'Verifica tu cuenta',
    htmlContent:
      overrides?.htmlContent !== undefined ? overrides.htmlContent : null,
    designJson: null,
    requiredVariables: ['USER_NAME', 'VERIFICATION_URL'],
    optionalVariables: ['APP_NAME'],
    isSystem: true,
    isCustomized: overrides?.isCustomized ?? false,
    currentVersion: overrides?.currentVersion ?? 0,
    active: overrides?.active ?? true,
  });
}

describe('TemplatesApplicationService (TemplateResolverPort)', () => {
  const createCacheMock = (): CatalogCachePort => ({
    fetch: vi.fn(async (_key, _ttl, factory) => factory()),
    invalidate: vi.fn(async () => undefined),
  });

  const createDefaultSourceMock = (): TemplateDefaultSourcePort => ({
    getDefaultByCode: vi.fn(async (code: string) => {
      if (code === 'VERIFY_EMAIL') {
        return {
          code: 'VERIFY_EMAIL',
          subject: 'Verifica tu cuenta',
          html: '<html>default {{USER_NAME}} {{VERIFICATION_URL}}</html>',
        };
      }
      return null;
    }),
    getEmailPreviewVariables: vi.fn(() => ({ APP_NAME: 'TestApp' })),
  });

  const createRepoMock = (
    findByCodeImpl: () => Promise<Template | null>,
  ): TemplateRepository => ({
    save: vi.fn(async () => undefined),
    findById: vi.fn(async () => null),
    findByCode: vi.fn(findByCodeImpl),
    findVersionById: vi.fn(async () => null),
  });

  it('returns customized template when isCustomized=true and active=true', async () => {
    const customTemplate = createSystemTemplate({
      isCustomized: true,
      subject: 'Asunto personalizado',
      htmlContent: '<html>custom {{USER_NAME}} {{VERIFICATION_URL}}</html>',
      currentVersion: 3,
    });
    const repo = createRepoMock(async () => customTemplate);
    const defaultSource = createDefaultSourceMock();
    const cache = createCacheMock();

    const service = new TemplatesApplicationService(repo, defaultSource, cache);
    const resolved = await service.resolveByCode('verify_email');

    expect(resolved).toEqual({
      code: 'VERIFY_EMAIL',
      subject: 'Asunto personalizado',
      html: '<html>custom {{USER_NAME}} {{VERIFICATION_URL}}</html>',
      isCustomized: true,
      version: 3,
    });
    expect(cache.fetch).toHaveBeenCalledWith(
      'template:resolved:VERIFY_EMAIL',
      3600,
      expect.any(Function),
    );
  });

  it('falls back to default HTML source when isCustomized=false', async () => {
    const systemDefault = createSystemTemplate({ isCustomized: false });
    const repo = createRepoMock(async () => systemDefault);
    const defaultSource = createDefaultSourceMock();
    const cache = createCacheMock();

    const service = new TemplatesApplicationService(repo, defaultSource, cache);
    const resolved = await service.resolveByCode('VERIFY_EMAIL');

    expect(resolved).toEqual({
      code: 'VERIFY_EMAIL',
      subject: 'Verifica tu cuenta',
      html: '<html>default {{USER_NAME}} {{VERIFICATION_URL}}</html>',
      isCustomized: false,
      version: 0,
    });
  });

  it('falls back silently to default source when database throws an error', async () => {
    const repo = createRepoMock(async () => {
      throw new Error('PostgreSQL connection refused');
    });
    const defaultSource = createDefaultSourceMock();
    const cache = createCacheMock();

    const service = new TemplatesApplicationService(repo, defaultSource, cache);
    const resolved = await service.resolveByCode('VERIFY_EMAIL');

    expect(resolved.isCustomized).toBe(false);
    expect(resolved.html).toContain('default');
  });

  it('throws NotFoundException when code does not exist in DB or default sources', async () => {
    const repo = createRepoMock(async () => null);
    const defaultSource = createDefaultSourceMock();
    const cache = createCacheMock();

    const service = new TemplatesApplicationService(repo, defaultSource, cache);

    await expect(service.resolveByCode('UNKNOWN_TEMPLATE')).rejects.toThrowError(
      NotFoundException,
    );
  });
});
