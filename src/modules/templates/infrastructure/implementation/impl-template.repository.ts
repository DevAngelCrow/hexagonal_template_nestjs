import { Injectable } from '@nestjs/common';
import { Prisma, ctl_category_templates, mnt_template_versions, mnt_templates } from 'generated/prisma/client';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { EntityList } from '@/shared/domain/value-object/entity-list';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { PaginationParams } from '@/shared/domain/value-object/pagination-params';
import { TotalItems } from '@/shared/domain/value-object/total-items';
import { TotalPages } from '@/shared/domain/value-object/total-page';
import { DatabaseException } from '@/shared/infrastructure/exceptions/database.exception';
import { PrismaService } from '@/shared/infrastructure/persistence/prisma/prisma.service';
import { TemplateCategoryDto } from '../../application/dtos/template-category.dto';
import { TemplateVersionDto } from '../../application/dtos/template-version.dto';
import { TemplateDto } from '../../application/dtos/template.dto';
import { TemplateReadRepository } from '../../application/repositories/template-read.repository';
import { Template } from '../../domain/aggregates/template.aggregate';
import { TemplateVersion } from '../../domain/entities/template-version.entity';
import { TemplateRepository } from '../../domain/repositories/template.repository';

type TemplateWithCategoryRow = mnt_templates & {
  ctl_category_templates: ctl_category_templates;
};

type VersionWithAuthorRow = mnt_template_versions & {
  mnt_user: { user_name: string } | null;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toJsonRecord(value: unknown): Record<string, unknown> | null {
  if (!isPlainRecord(value)) {
    return null;
  }
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    result[k] = v;
  }
  return result;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function toPrismaJsonValue(value: unknown): Prisma.InputJsonValue | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => toPrismaJsonValue(item));
  }
  if (typeof value === 'object') {
    const obj: { [key: string]: Prisma.InputJsonValue | null } = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        obj[k] = toPrismaJsonValue(v);
      }
    }
    return obj;
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return null;
}

function toNullablePrismaJson(
  value: Record<string, unknown> | null,
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (!value) {
    return Prisma.DbNull;
  }
  return toPrismaJsonValue(value) ?? Prisma.DbNull;
}

@Injectable()
export class ImplTemplateRepository
  implements TemplateRepository, TemplateReadRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async save(template: Template, newVersion?: TemplateVersion): Promise<void> {
    try {
      const id = template.getId().value();
      const designJson = toNullablePrismaJson(template.getDesignJson().value());

      await this.prisma.client.mnt_templates.upsert({
        where: { id },
        create: {
          id,
          id_category: template.getCategoryId().value(),
          code: template.getCode().value(),
          name: template.getName().value(),
          description: template.getDescription().value(),
          subject: template.getSubject().value(),
          html_content: template.getHtmlContent().value(),
          design_json: designJson,
          required_variables: template.getRequiredVariables().value(),
          optional_variables: template.getOptionalVariables().value(),
          is_system: template.getIsSystem(),
          is_customized: template.getIsCustomized(),
          current_version: template.getCurrentVersion(),
          active: template.getActive(),
        },
        update: {
          name: template.getName().value(),
          description: template.getDescription().value(),
          subject: template.getSubject().value(),
          html_content: template.getHtmlContent().value(),
          design_json: designJson,
          is_customized: template.getIsCustomized(),
          current_version: template.getCurrentVersion(),
          active: template.getActive(),
        },
      });

      if (newVersion) {
        const versionHtml = newVersion.getHtmlContent().value() ?? '';
        await this.prisma.client.mnt_template_versions.create({
          data: {
            id: newVersion.getId().value(),
            id_template: newVersion.getTemplateId().value(),
            version_number: newVersion.getVersionNumber().value(),
            subject: newVersion.getSubject().value(),
            html_content: versionHtml,
            design_json: toNullablePrismaJson(
              newVersion.getDesignJson().value(),
            ),
            change_note: newVersion.getChangeNote().value(),
            created_by: newVersion.getCreatedBy()?.value() ?? null,
          },
        });
      }
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error guardando plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'save',
      );
    }
  }

  async findById(id: string): Promise<Template | null> {
    try {
      const record = await this.prisma.client.mnt_templates.findFirst({
        where: { id, deleted_at: null },
        include: { ctl_category_templates: true },
      });
      return record ? this.mapToAggregate(record) : null;
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error buscando plantilla por ID: ${error instanceof Error ? error.message : String(error)}`,
        'findById',
      );
    }
  }

  async findByCode(code: string): Promise<Template | null> {
    try {
      const record = await this.prisma.client.mnt_templates.findFirst({
        where: { code: code.trim().toUpperCase(), deleted_at: null },
        include: { ctl_category_templates: true },
      });
      return record ? this.mapToAggregate(record) : null;
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error buscando plantilla por código: ${error instanceof Error ? error.message : String(error)}`,
        'findByCode',
      );
    }
  }

  async findVersionById(
    templateId: string,
    versionId: string,
  ): Promise<TemplateVersion | null> {
    try {
      const record = await this.prisma.client.mnt_template_versions.findFirst({
        where: { id: versionId, id_template: templateId },
      });
      if (!record) {
        return null;
      }

      return TemplateVersion.create({
        id: record.id,
        templateId: record.id_template,
        versionNumber: record.version_number,
        subject: record.subject,
        htmlContent: record.html_content,
        designJson: toJsonRecord(record.design_json),
        changeNote: record.change_note,
        createdBy: record.created_by,
      });
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error buscando versión de plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'findVersionById',
      );
    }
  }

  async getAll(
    paginationParams?: PaginationParams,
    filter?: string,
    categoryCode?: string,
    isCustomized?: boolean,
    active?: boolean,
  ): Promise<Pagination<TemplateDto> | TemplateDto[]> {
    try {
      const trimmedFilter = filter?.trim();
      const where: Prisma.mnt_templatesWhereInput = {
        deleted_at: null,
        ...(trimmedFilter
          ? {
              OR: [
                { name: { contains: trimmedFilter, mode: 'insensitive' } },
                { code: { contains: trimmedFilter, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(categoryCode
          ? {
              ctl_category_templates: {
                code: categoryCode.trim().toUpperCase(),
                deleted_at: null,
              },
            }
          : {}),
        ...(isCustomized !== undefined ? { is_customized: isCustomized } : {}),
        ...(active !== undefined ? { active } : {}),
      };

      const skip = paginationParams
        ? (paginationParams.getPage().value() - 1) *
          paginationParams.getPerPage().value()
        : undefined;
      const take = paginationParams?.getPerPage().value();

      const [rows, total] = await Promise.all([
        this.prisma.client.mnt_templates.findMany({
          where,
          skip,
          take,
          include: { ctl_category_templates: true },
          orderBy: [{ is_system: 'desc' }, { name: 'asc' }],
        }),
        this.prisma.client.mnt_templates.count({ where }),
      ]);

      const dtos = rows.map((row) => this.mapRowToDto(row));
      if (!paginationParams) {
        return dtos;
      }

      return new Pagination<TemplateDto>(
        new EntityList<TemplateDto>(dtos),
        paginationParams.getPage(),
        paginationParams.getPerPage(),
        new TotalItems(total),
        new TotalPages(
          Math.ceil(total / paginationParams.getPerPage().value()),
        ),
      );
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error listando plantillas: ${error instanceof Error ? error.message : String(error)}`,
        'getAll',
      );
    }
  }

  async getById(id: string): Promise<TemplateDto | null> {
    try {
      const record = await this.prisma.client.mnt_templates.findFirst({
        where: { id, deleted_at: null },
        include: { ctl_category_templates: true },
      });
      return record ? this.mapRowToDto(record) : null;
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new DatabaseException(
        `Error consultando plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'getById',
      );
    }
  }

  async getVersions(
    templateId: string,
    paginationParams?: PaginationParams,
  ): Promise<Pagination<TemplateVersionDto> | TemplateVersionDto[]> {
    try {
      const where: Prisma.mnt_template_versionsWhereInput = {
        id_template: templateId,
      };

      const skip = paginationParams
        ? (paginationParams.getPage().value() - 1) *
          paginationParams.getPerPage().value()
        : undefined;
      const take = paginationParams?.getPerPage().value();

      const [rows, total] = await Promise.all([
        this.prisma.client.mnt_template_versions.findMany({
          where,
          skip,
          take,
          include: {
            mnt_user: {
              select: { user_name: true },
            },
          },
          orderBy: { version_number: 'desc' },
        }),
        this.prisma.client.mnt_template_versions.count({ where }),
      ]);

      const dtos = rows.map((row) => this.mapVersionRowToDto(row));
      if (!paginationParams) {
        return dtos;
      }

      return new Pagination<TemplateVersionDto>(
        new EntityList<TemplateVersionDto>(dtos),
        paginationParams.getPage(),
        paginationParams.getPerPage(),
        new TotalItems(total),
        new TotalPages(
          Math.ceil(total / paginationParams.getPerPage().value()),
        ),
      );
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error listando versiones de plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'getVersions',
      );
    }
  }

  async getCategories(active?: boolean): Promise<TemplateCategoryDto[]> {
    try {
      const rows = await this.prisma.client.ctl_category_templates.findMany({
        where: {
          deleted_at: null,
          ...(active !== undefined ? { active } : {}),
        },
        orderBy: { name: 'asc' },
      });

      return rows.map(
        (c) =>
          new TemplateCategoryDto(
            c.id,
            c.code,
            c.name,
            c.description,
            c.editor_type,
            c.active,
            c.created_at,
            c.updated_at,
          ),
      );
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error listando categorías de plantillas: ${error instanceof Error ? error.message : String(error)}`,
        'getCategories',
      );
    }
  }

  async getCategoryById(id: string): Promise<TemplateCategoryDto | null> {
    try {
      const row = await this.prisma.client.ctl_category_templates.findFirst({
        where: { id, deleted_at: null },
      });
      if (!row) {
        return null;
      }
      return new TemplateCategoryDto(
        row.id,
        row.code,
        row.name,
        row.description,
        row.editor_type,
        row.active,
        row.created_at,
        row.updated_at,
      );
    } catch (error: unknown) {
      throw new DatabaseException(
        `Error consultando categoría de plantilla: ${error instanceof Error ? error.message : String(error)}`,
        'getCategoryById',
      );
    }
  }

  private mapToAggregate(row: TemplateWithCategoryRow): Template {
    return new Template({
      id: row.id,
      categoryId: row.id_category,
      categoryCode: row.ctl_category_templates.code,
      editorType: row.ctl_category_templates.editor_type,
      code: row.code,
      name: row.name,
      description: row.description,
      subject: row.subject,
      htmlContent: row.html_content,
      designJson: toJsonRecord(row.design_json),
      requiredVariables: toStringArray(row.required_variables),
      optionalVariables: toStringArray(row.optional_variables),
      isSystem: row.is_system,
      isCustomized: row.is_customized,
      currentVersion: row.current_version,
      active: row.active,
    });
  }

  private mapRowToDto(row: TemplateWithCategoryRow): TemplateDto {
    return new TemplateDto(
      row.id,
      row.id_category,
      row.ctl_category_templates.code,
      row.ctl_category_templates.name,
      row.ctl_category_templates.editor_type,
      row.code,
      row.name,
      row.description,
      row.subject,
      row.html_content,
      toJsonRecord(row.design_json),
      toStringArray(row.required_variables),
      toStringArray(row.optional_variables),
      row.is_system,
      row.is_customized,
      row.current_version,
      row.active,
      null,
      row.created_at,
      row.updated_at,
    );
  }

  private mapVersionRowToDto(row: VersionWithAuthorRow): TemplateVersionDto {
    return new TemplateVersionDto(
      row.id,
      row.id_template,
      row.version_number,
      row.subject,
      row.html_content,
      toJsonRecord(row.design_json),
      row.change_note,
      row.created_by,
      row.mnt_user?.user_name ?? null,
      row.created_at,
    );
  }
}
