import { Pagination } from '@/shared/domain/value-object/pagination';
import { PaginationParams } from '@/shared/domain/value-object/pagination-params';
import { TemplateCategoryDto } from '../dtos/template-category.dto';
import { TemplateVersionDto } from '../dtos/template-version.dto';
import { TemplateDto } from '../dtos/template.dto';

export abstract class TemplateReadRepository {
  abstract getAll(
    paginationParams?: PaginationParams,
    filter?: string,
    categoryCode?: string,
    isCustomized?: boolean,
    active?: boolean,
  ): Promise<Pagination<TemplateDto> | TemplateDto[]>;

  abstract getById(id: string): Promise<TemplateDto | null>;

  abstract getVersions(
    templateId: string,
    paginationParams?: PaginationParams,
  ): Promise<Pagination<TemplateVersionDto> | TemplateVersionDto[]>;

  abstract getCategories(active?: boolean): Promise<TemplateCategoryDto[]>;

  abstract getCategoryById(id: string): Promise<TemplateCategoryDto | null>;
}
