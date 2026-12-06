import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import {
  TEMPLATES_CACHE_KEYS,
  TEMPLATES_CACHE_TTL_SECONDS,
} from '../../../constants/template-cache.constants';
import { TemplateCategoryDto } from '../../../dtos/template-category.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { GetTemplateCategoriesQuery } from './get-template-categories.query';

@QueryHandler(GetTemplateCategoriesQuery)
export class GetTemplateCategoriesHandler
  implements IQueryHandler<GetTemplateCategoriesQuery>
{
  constructor(
    private readonly repository: TemplateReadRepository,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(
    query: GetTemplateCategoriesQuery,
  ): Promise<TemplateCategoryDto[]> {
    if (query.active !== undefined) {
      return this.repository.getCategories(query.active);
    }

    return this.cache.fetch<TemplateCategoryDto[]>(
      TEMPLATES_CACHE_KEYS.CATEGORIES_ALL,
      TEMPLATES_CACHE_TTL_SECONDS,
      () => this.repository.getCategories(),
    );
  }
}
