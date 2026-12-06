import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateCategory } from '../../../../domain/entities/template-category.entity';
import { TemplateCategoryRepository } from '../../../../domain/repositories/template-category.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateCategoryDto } from '../../../dtos/template-category.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { UpdateTemplateCategoryCommand } from './update-template-category.command';

@CommandHandler(UpdateTemplateCategoryCommand)
export class UpdateTemplateCategoryHandler
  implements ICommandHandler<UpdateTemplateCategoryCommand>
{
  constructor(
    private readonly categoryRepository: TemplateCategoryRepository,
    private readonly readRepository: TemplateReadRepository,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(
    command: UpdateTemplateCategoryCommand,
  ): Promise<TemplateCategoryDto> {
    const existing = await this.categoryRepository.findById(command.id);
    if (!existing) {
      throw new NotFoundException('TemplateCategory', command.id);
    }

    const updatedEntity = TemplateCategory.create({
      id: existing.getId()?.value(),
      code: existing.getCode().value(),
      name: command.payload.name ?? existing.getName().value(),
      description:
        command.payload.description !== undefined
          ? command.payload.description
          : existing.getDescription().value(),
      editorType: existing.getEditorType().value(),
      active:
        command.payload.active !== undefined
          ? command.payload.active
          : existing.getActive().value(),
    });

    await this.categoryRepository.save(updatedEntity);
    await Promise.all([
      this.cache.invalidate(TEMPLATES_CACHE_KEYS.CATEGORIES_ALL),
      this.cache.invalidate(TEMPLATES_CACHE_KEYS.ALL),
    ]);

    const updated = await this.readRepository.getCategoryById(command.id);
    if (!updated) {
      throw new NotFoundException('TemplateCategory', command.id);
    }
    return updated;
  }
}
