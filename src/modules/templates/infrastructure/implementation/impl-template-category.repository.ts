import { Injectable } from '@nestjs/common';
import { DatabaseException } from '@/shared/infrastructure/exceptions/database.exception';
import { PrismaService } from '@/shared/infrastructure/persistence/prisma/prisma.service';
import { TemplateCategory } from '../../domain/entities/template-category.entity';
import { TemplateCategoryRepository } from '../../domain/repositories/template-category.repository';

@Injectable()
export class ImplTemplateCategoryRepository implements TemplateCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(category: TemplateCategory): Promise<void> {
    try {
      const id = category.getId()?.value();
      if (!id) {
        await this.prisma.client.ctl_category_templates.create({
          data: {
            code: category.getCode().value(),
            name: category.getName().value(),
            description: category.getDescription().value(),
            editor_type: category.getEditorType().value(),
            active: category.getActive().value(),
          },
        });
        return;
      }

      await this.prisma.client.ctl_category_templates.upsert({
        where: { id },
        create: {
          id,
          code: category.getCode().value(),
          name: category.getName().value(),
          description: category.getDescription().value(),
          editor_type: category.getEditorType().value(),
          active: category.getActive().value(),
        },
        update: {
          name: category.getName().value(),
          description: category.getDescription().value(),
          active: category.getActive().value(),
        },
      });
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error guardando categoría de plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'save',
      );
    }
  }

  async findById(id: string): Promise<TemplateCategory | null> {
    try {
      const row = await this.prisma.client.ctl_category_templates.findFirst({
        where: { id, deleted_at: null },
      });
      if (!row) {
        return null;
      }
      return TemplateCategory.create({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        editorType: row.editor_type,
        active: row.active,
      });
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error buscando categoría de plantilla por ID: ${error instanceof Error ? error.message : String(error)}`,
        'findById',
      );
    }
  }

  async findByCode(code: string): Promise<TemplateCategory | null> {
    try {
      const row = await this.prisma.client.ctl_category_templates.findFirst({
        where: { code: code.trim().toUpperCase(), deleted_at: null },
      });
      if (!row) {
        return null;
      }
      return TemplateCategory.create({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        editorType: row.editor_type,
        active: row.active,
      });
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error buscando categoría de plantilla por código: ${error instanceof Error ? error.message : String(error)}`,
        'findByCode',
      );
    }
  }
}
