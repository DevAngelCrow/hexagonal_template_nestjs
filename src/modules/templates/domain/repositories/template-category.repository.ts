import { TemplateCategory } from '../entities/template-category.entity';

export abstract class TemplateCategoryRepository {
  abstract save(category: TemplateCategory): Promise<void>;
  abstract findById(id: string): Promise<TemplateCategory | null>;
  abstract findByCode(code: string): Promise<TemplateCategory | null>;
}
