import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import {
  ResolvedTemplate,
  TemplateResolverPort,
} from '@/shared/application/ports/template-resolver.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateDefaultSourcePort } from '../../domain/ports/template-default-source.port';
import { TemplateRepository } from '../../domain/repositories/template.repository';
import {
  TEMPLATES_CACHE_KEYS,
  TEMPLATES_CACHE_TTL_SECONDS,
} from '../constants/template-cache.constants';

export class TemplatesApplicationService extends TemplateResolverPort {
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly defaultSource: TemplateDefaultSourcePort,
    private readonly cache: CatalogCachePort,
  ) {
    super();
  }

  async resolveByCode(code: string): Promise<ResolvedTemplate> {
    const normalizedCode = code.trim().toUpperCase();
    const cacheKey = TEMPLATES_CACHE_KEYS.resolvedByCode(normalizedCode);

    try {
      return await this.cache.fetch<ResolvedTemplate>(
        cacheKey,
        TEMPLATES_CACHE_TTL_SECONDS,
        () => this.loadFromDbOrDefault(normalizedCode),
      );
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      const fallback = await this.defaultSource.getDefaultByCode(normalizedCode);
      if (fallback) {
        return {
          code: normalizedCode,
          subject: fallback.subject,
          html: fallback.html,
          isCustomized: false,
          version: 0,
        };
      }
      throw error;
    }
  }

  private async loadFromDbOrDefault(
    normalizedCode: string,
  ): Promise<ResolvedTemplate> {
    const template = await this.templateRepository.findByCode(normalizedCode);
    const customHtml = template?.getHtmlContent().value() ?? null;

    if (
      template &&
      template.getActive() &&
      template.getIsCustomized() &&
      customHtml !== null
    ) {
      return {
        code: normalizedCode,
        subject: template.getSubject().value(),
        html: customHtml,
        isCustomized: true,
        version: template.getCurrentVersion(),
      };
    }

    const defaultSource =
      await this.defaultSource.getDefaultByCode(normalizedCode);
    if (defaultSource) {
      return {
        code: normalizedCode,
        subject: template?.getSubject().value() ?? defaultSource.subject,
        html: defaultSource.html,
        isCustomized: false,
        version: template?.getCurrentVersion() ?? 0,
      };
    }

    if (template && template.getActive() && customHtml !== null) {
      return {
        code: normalizedCode,
        subject: template.getSubject().value(),
        html: customHtml,
        isCustomized: template.getIsCustomized(),
        version: template.getCurrentVersion(),
      };
    }

    throw new NotFoundException('Template', normalizedCode);
  }
}
