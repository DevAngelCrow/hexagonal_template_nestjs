import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { PaginationParams } from '@/shared/domain/value-object/pagination-params';
import { TemplateVersionDto } from '../../../dtos/template-version.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { GetTemplateVersionsQuery } from './get-template-versions.query';

@QueryHandler(GetTemplateVersionsQuery)
export class GetTemplateVersionsHandler
  implements IQueryHandler<GetTemplateVersionsQuery>
{
  constructor(private readonly repository: TemplateReadRepository) {}

  async execute(
    query: GetTemplateVersionsQuery,
  ): Promise<Pagination<TemplateVersionDto> | TemplateVersionDto[]> {
    const existing = await this.repository.getById(query.templateId);
    if (!existing) {
      throw new NotFoundException('Template', query.templateId);
    }

    if (query.paginationParams) {
      const paginationParams = PaginationParams.create({
        ...query.paginationParams,
      });
      return this.repository.getVersions(query.templateId, paginationParams);
    }

    return this.repository.getVersions(query.templateId);
  }
}
