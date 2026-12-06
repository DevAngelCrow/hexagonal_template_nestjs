import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { PaginationParams } from '@/shared/domain/value-object/pagination-params';
import {
  TEMPLATES_CACHE_KEYS,
  TEMPLATES_CACHE_TTL_SECONDS,
} from '../../../constants/template-cache.constants';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { GetTemplatesQuery } from './get-templates.query';

@QueryHandler(GetTemplatesQuery)
export class GetTemplatesHandler implements IQueryHandler<GetTemplatesQuery> {
  constructor(
    private readonly repository: TemplateReadRepository,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(
    query: GetTemplatesQuery,
  ): Promise<Pagination<TemplateDto> | TemplateDto[]> {
    if (query.paginationParams) {
      const paginationParams = PaginationParams.create({
        ...query.paginationParams,
      });
      return this.repository.getAll(
        paginationParams,
        query.filter,
        query.categoryCode,
        query.isCustomized,
        query.active,
      );
    }

    if (
      query.filter ||
      query.categoryCode ||
      query.isCustomized !== undefined ||
      query.active !== undefined
    ) {
      return this.repository.getAll(
        undefined,
        query.filter,
        query.categoryCode,
        query.isCustomized,
        query.active,
      );
    }

    return this.cache.fetch<TemplateDto[]>(
      TEMPLATES_CACHE_KEYS.ALL,
      TEMPLATES_CACHE_TTL_SECONDS,
      async () => {
        const result = await this.repository.getAll(
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
        );
        return Array.isArray(result) ? result : result.getEntityList();
      },
    );
  }
}
