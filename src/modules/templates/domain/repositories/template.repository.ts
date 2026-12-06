import { Template } from '../aggregates/template.aggregate';
import { TemplateVersion } from '../entities/template-version.entity';

export abstract class TemplateRepository {
  abstract save(template: Template, newVersion?: TemplateVersion): Promise<void>;
  abstract findById(id: string): Promise<Template | null>;
  abstract findByCode(code: string): Promise<Template | null>;
  abstract findVersionById(
    templateId: string,
    versionId: string,
  ): Promise<TemplateVersion | null>;
}
