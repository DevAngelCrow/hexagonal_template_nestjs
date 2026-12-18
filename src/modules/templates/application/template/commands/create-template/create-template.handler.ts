import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { EventPublisherPort } from '@/shared/application/ports/event-publisher.port';
import { ConflictException } from '@/shared/domain/exceptions/conflict-exception';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { Template } from '../../../../domain/aggregates/template.aggregate';
import { TemplateCategoryRepository } from '../../../../domain/repositories/template-category.repository';
import { TemplateRepository } from '../../../../domain/repositories/template.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { CreateTemplateCommand } from './create-template.command';

@CommandHandler(CreateTemplateCommand)
export class CreateTemplateHandler implements ICommandHandler<CreateTemplateCommand> {
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly templateCategoryRepository: TemplateCategoryRepository,
    private readonly templateReadRepository: TemplateReadRepository,
    private readonly eventPublisher: EventPublisherPort,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(command: CreateTemplateCommand): Promise<TemplateDto> {
    const { payload } = command;
    const normalizedCode = payload.code.trim().toUpperCase();

    const existing = await this.templateRepository.findByCode(normalizedCode);
    if (existing) {
      throw new ConflictException(
        `Ya existe una plantilla registrada con el código '${normalizedCode}'`,
      );
    }

    const category = await this.templateCategoryRepository.findById(
      payload.id_category,
    );
    if (!category || !category.getActive().value()) {
      throw new NotFoundException('TemplateCategory', payload.id_category);
    }

    const { template, initialVersion } = Template.createCustom({
      categoryId: payload.id_category,
      categoryCode: category.getCode().value(),
      editorType: category.getEditorType().value(),
      code: normalizedCode,
      name: payload.name,
      description: payload.description ?? null,
      subject: payload.subject ?? null,
      htmlContent: payload.html_content,
      designJson: payload.design_json ?? null,
      requiredVariables: payload.required_variables ?? [],
      optionalVariables: payload.optional_variables ?? [],
      changeNote: payload.change_note ?? 'Versión inicial',
      createdBy: payload.created_by ?? null,
    });

    await this.templateRepository.save(template, initialVersion);
    await this.eventPublisher.publish(template.pullDomainEvents());

    await Promise.all([
      this.cache.invalidate(TEMPLATES_CACHE_KEYS.ALL),
      this.cache.invalidate(
        TEMPLATES_CACHE_KEYS.resolvedByCode(template.getCode().value()),
      ),
    ]);

    const created = await this.templateReadRepository.getById(
      template.getId().value(),
    );
    if (!created) {
      throw new NotFoundException('Template', template.getId().value());
    }
    return created;
  }
}
