import { TemplateActive } from '../value-objects/template-active.vo';
import { TemplateCategoryCode } from '../value-objects/template-category-code.vo';
import { TemplateCategoryId } from '../value-objects/template-category-id.vo';
import { TemplateCategoryName } from '../value-objects/template-category-name.vo';
import { TemplateDescription } from '../value-objects/template-description.vo';
import { TemplateEditorType } from '../value-objects/template-editor-type.vo';

export class TemplateCategory {
  constructor(
    private readonly code: TemplateCategoryCode,
    private readonly name: TemplateCategoryName,
    private readonly description: TemplateDescription,
    private readonly editorType: TemplateEditorType,
    private readonly active: TemplateActive,
    private readonly id?: TemplateCategoryId,
  ) {}

  public static create(data: {
    id?: string;
    code: string;
    name: string;
    description?: string | null;
    editorType: string;
    active?: boolean;
  }): TemplateCategory {
    return new TemplateCategory(
      new TemplateCategoryCode(data.code),
      new TemplateCategoryName(data.name),
      new TemplateDescription(data.description),
      new TemplateEditorType(data.editorType),
      new TemplateActive(data.active ?? true),
      data.id ? new TemplateCategoryId(data.id) : undefined,
    );
  }

  public getId(): TemplateCategoryId | undefined {
    return this.id;
  }

  public getCode(): TemplateCategoryCode {
    return this.code;
  }

  public getName(): TemplateCategoryName {
    return this.name;
  }

  public getDescription(): TemplateDescription {
    return this.description;
  }

  public getEditorType(): TemplateEditorType {
    return this.editorType;
  }

  public getActive(): TemplateActive {
    return this.active;
  }
}
