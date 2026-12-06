import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateDefaultSourcePort } from '../../../../domain/ports/template-default-source.port';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { GetTemplateByIdQuery } from './get-template-by-id.query';

@QueryHandler(GetTemplateByIdQuery)
export class GetTemplateByIdHandler implements IQueryHandler<GetTemplateByIdQuery> {
  constructor(
    private readonly repository: TemplateReadRepository,
    private readonly defaultSource: TemplateDefaultSourcePort,
  ) {}

  async execute(query: GetTemplateByIdQuery): Promise<TemplateDto> {
    const template = await this.repository.getById(query.id);
    if (!template) {
      throw new NotFoundException('Template', query.id);
    }

    const defaultSource = await this.defaultSource.getDefaultByCode(
      template.code,
    );

    return new TemplateDto(
      template.id,
      template.id_category,
      template.category_code,
      template.category_name,
      template.editor_type,
      template.code,
      template.name,
      template.description,
      template.subject,
      template.html_content,
      template.design_json,
      template.required_variables,
      template.optional_variables,
      template.is_system,
      template.is_customized,
      template.current_version,
      template.active,
      defaultSource?.html ?? null,
      template.created_at,
      template.updated_at,
    );
  }
}
