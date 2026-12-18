import { randomUUID } from 'node:crypto';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { ConflictException } from '@/shared/domain/exceptions/conflict-exception';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateCategory } from '../../../../domain/entities/template-category.entity';
import { TemplateCategoryRepository } from '../../../../domain/repositories/template-category.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateCategoryDto } from '../../../dtos/template-category.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { CreateTemplateCategoryCommand } from './create-template-category.command';

@CommandHandler(CreateTemplateCategoryCommand)
export class CreateTemplateCategoryHandler
  implements ICommandHandler<CreateTemplateCategoryCommand>
{
  constructor(
    private readonly categoryRepository: TemplateCategoryRepository,
    private readonly readRepository: TemplateReadRepository,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(
    command: CreateTemplateCategoryCommand,
  ): Promise<TemplateCategoryDto> {
    const normalizedCode = command.payload.code.trim().toUpperCase();
    const existing = await this.categoryRepository.findByCode(normalizedCode);
    if (existing) {
      throw new ConflictException(
        `Ya existe una categoría de plantilla con el código '${normalizedCode}'`,
      );
    }

    const id = randomUUID();
    const category = TemplateCategory.create({
      id,
      code: normalizedCode,
      name: command.payload.name,
      description: command.payload.description ?? null,
      editorType: command.payload.editor_type,
      active: true,
    });

    await this.categoryRepository.save(category);
    await this.cache.invalidate(TEMPLATES_CACHE_KEYS.CATEGORIES_ALL);

    const created = await this.readRepository.getCategoryById(id);
    if (!created) {
      throw new NotFoundException('TemplateCategory', id);
    }
    return created;
  }
}
