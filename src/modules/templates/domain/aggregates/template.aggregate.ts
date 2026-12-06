import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@/shared/domain/aggregate-root';
import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import { TemplateVersion } from '../entities/template-version.entity';
import { TemplateRestoredEvent } from '../events/template-restored.event';
import { TemplateUpdatedEvent } from '../events/template-updated.event';
import { TemplateIntegrityValidatorDomainService } from '../services/template-integrity-validator.domain-service';
import { TemplateCategoryCode } from '../value-objects/template-category-code.vo';
import { TemplateCategoryId } from '../value-objects/template-category-id.vo';
import { TemplateCode } from '../value-objects/template-code.vo';
import { TemplateDescription } from '../value-objects/template-description.vo';
import { TemplateDesignJson } from '../value-objects/template-design-json.vo';
import { TemplateEditorType } from '../value-objects/template-editor-type.vo';
import { TemplateHtml } from '../value-objects/template-html.vo';
import { TemplateId } from '../value-objects/template-id.vo';
import { TemplateName } from '../value-objects/template-name.vo';
import { TemplateSubject } from '../value-objects/template-subject.vo';
import { TemplateVariables } from '../value-objects/template-variables.vo';

export interface RehydrateTemplateProps {
  id: string;
  categoryId: string;
  categoryCode: string;
  editorType: string;
  code: string;
  name: string;
  description: string | null;
  subject: string | null;
  htmlContent: string | null;
  designJson: unknown;
  requiredVariables: unknown;
  optionalVariables: unknown;
  isSystem: boolean;
  isCustomized: boolean;
  currentVersion: number;
  active: boolean;
}

export interface CreateCustomTemplateProps {
  id?: string;
  categoryId: string;
  categoryCode: string;
  editorType: string;
  code: string;
  name: string;
  description?: string | null;
  subject?: string | null;
  htmlContent: string;
  designJson?: unknown;
  requiredVariables?: string[];
  optionalVariables?: string[];
  changeNote?: string | null;
  createdBy?: string | null;
}

export interface CustomizeTemplateProps {
  name?: string;
  description?: string | null;
  subject?: string | null;
  htmlContent: string;
  designJson?: unknown;
  changeNote?: string | null;
  createdBy?: string | null;
}

export class Template extends AggregateRoot {
  private readonly id: TemplateId;
  private categoryId: TemplateCategoryId;
  private categoryCode: TemplateCategoryCode;
  private editorType: TemplateEditorType;
  private readonly code: TemplateCode;
  private name: TemplateName;
  private description: TemplateDescription;
  private subject: TemplateSubject;
  private htmlContent: TemplateHtml;
  private designJson: TemplateDesignJson;
  private requiredVariables: TemplateVariables;
  private optionalVariables: TemplateVariables;
  private readonly isSystem: boolean;
  private isCustomized: boolean;
  private currentVersion: number;
  private active: boolean;

  constructor(props: RehydrateTemplateProps) {
    super();
    this.id = new TemplateId(props.id);
    this.categoryId = new TemplateCategoryId(props.categoryId);
    this.categoryCode = new TemplateCategoryCode(props.categoryCode);
    this.editorType = new TemplateEditorType(props.editorType);
    this.code = new TemplateCode(props.code);
    this.name = new TemplateName(props.name);
    this.description = new TemplateDescription(props.description);
    this.subject = new TemplateSubject(props.subject);
    this.htmlContent = new TemplateHtml(props.htmlContent);
    this.designJson = new TemplateDesignJson(props.designJson);
    this.requiredVariables = new TemplateVariables(props.requiredVariables);
    this.optionalVariables = new TemplateVariables(props.optionalVariables);
    this.isSystem = props.isSystem;
    this.isCustomized = props.isCustomized;
    this.currentVersion = props.currentVersion;
    this.active = props.active;
  }

  public static createCustom(props: CreateCustomTemplateProps): {
    template: Template;
    initialVersion: TemplateVersion;
  } {
    const id = props.id ?? randomUUID();
    const codeVo = new TemplateCode(props.code);
    const editorTypeVo = new TemplateEditorType(props.editorType);
    const subjectVo = new TemplateSubject(props.subject);
    const htmlVo = new TemplateHtml(props.htmlContent);
    const requiredVarsVo = new TemplateVariables(props.requiredVariables ?? []);

    const htmlValue = htmlVo.value();
    if (!htmlValue) {
      throw new BadRequestException('El contenido HTML es obligatorio');
    }

    TemplateIntegrityValidatorDomainService.validate({
      code: codeVo.value(),
      editorType: editorTypeVo.value(),
      subject: subjectVo.value(),
      htmlContent: htmlValue,
      requiredVariables: requiredVarsVo.value(),
    });

    const template = new Template({
      id,
      categoryId: props.categoryId,
      categoryCode: props.categoryCode,
      editorType: editorTypeVo.value(),
      code: codeVo.value(),
      name: props.name,
      description: props.description ?? null,
      subject: subjectVo.value(),
      htmlContent: htmlValue,
      designJson: props.designJson ?? null,
      requiredVariables: requiredVarsVo.value(),
      optionalVariables: props.optionalVariables ?? [],
      isSystem: false,
      isCustomized: true,
      currentVersion: 1,
      active: true,
    });

    const initialVersion = TemplateVersion.create({
      id: randomUUID(),
      templateId: id,
      versionNumber: 1,
      subject: subjectVo.value(),
      htmlContent: htmlValue,
      designJson: props.designJson ?? null,
      changeNote: props.changeNote ?? 'Versión inicial',
      createdBy: props.createdBy ?? null,
    });

    template.record(new TemplateUpdatedEvent(id, codeVo.value(), 1));
    return { template, initialVersion };
  }

  public customize(props: CustomizeTemplateProps): TemplateVersion {
    const nextName =
      props.name !== undefined ? new TemplateName(props.name) : this.name;
    const nextDescription =
      props.description !== undefined
        ? new TemplateDescription(props.description)
        : this.description;
    const nextSubject =
      props.subject !== undefined
        ? new TemplateSubject(props.subject)
        : this.subject;
    const nextHtml = new TemplateHtml(props.htmlContent);
    const nextDesignJson = new TemplateDesignJson(props.designJson ?? null);

    const htmlValue = nextHtml.value();
    if (!htmlValue) {
      throw new BadRequestException('El contenido HTML es obligatorio');
    }

    TemplateIntegrityValidatorDomainService.validate({
      code: this.code.value(),
      editorType: this.editorType.value(),
      subject: nextSubject.value(),
      htmlContent: htmlValue,
      requiredVariables: this.requiredVariables.value(),
    });

    const nextVersionNumber = this.currentVersion + 1;
    this.name = nextName;
    this.description = nextDescription;
    this.subject = nextSubject;
    this.htmlContent = nextHtml;
    this.designJson = nextDesignJson;
    this.isCustomized = true;
    this.currentVersion = nextVersionNumber;

    const version = TemplateVersion.create({
      id: randomUUID(),
      templateId: this.id.value(),
      versionNumber: nextVersionNumber,
      subject: nextSubject.value(),
      htmlContent: htmlValue,
      designJson: nextDesignJson.value(),
      changeNote:
        props.changeNote ?? `Actualización a versión ${nextVersionNumber}`,
      createdBy: props.createdBy ?? null,
    });

    this.record(
      new TemplateUpdatedEvent(
        this.id.value(),
        this.code.value(),
        nextVersionNumber,
      ),
    );

    return version;
  }

  public rollbackToVersion(
    targetVersion: TemplateVersion,
    changeNote?: string | null,
    createdBy?: string | null,
  ): TemplateVersion {
    const targetHtml = targetVersion.getHtmlContent().value();
    if (!targetHtml) {
      throw new BadRequestException(
        'La versión seleccionada no contiene HTML válido',
      );
    }

    const targetSubject = targetVersion.getSubject().value();
    const targetDesignJson = targetVersion.getDesignJson().value();

    TemplateIntegrityValidatorDomainService.validate({
      code: this.code.value(),
      editorType: this.editorType.value(),
      subject: targetSubject,
      htmlContent: targetHtml,
      requiredVariables: this.requiredVariables.value(),
    });

    const nextVersionNumber = this.currentVersion + 1;
    this.subject = new TemplateSubject(targetSubject);
    this.htmlContent = new TemplateHtml(targetHtml);
    this.designJson = new TemplateDesignJson(targetDesignJson);
    this.isCustomized = true;
    this.currentVersion = nextVersionNumber;

    const newVersion = TemplateVersion.create({
      id: randomUUID(),
      templateId: this.id.value(),
      versionNumber: nextVersionNumber,
      subject: targetSubject,
      htmlContent: targetHtml,
      designJson: targetDesignJson,
      changeNote:
        changeNote ??
        `Rollback a versión ${targetVersion.getVersionNumber().value()}`,
      createdBy: createdBy ?? null,
    });

    this.record(
      new TemplateUpdatedEvent(
        this.id.value(),
        this.code.value(),
        nextVersionNumber,
      ),
    );

    return newVersion;
  }

  public restoreDefault(): void {
    if (!this.isSystem) {
      throw new BadRequestException(
        'Solo las plantillas del sistema pueden restaurarse a la versión base por defecto',
      );
    }

    this.isCustomized = false;
    this.htmlContent = new TemplateHtml(null);
    this.designJson = new TemplateDesignJson(null);

    this.record(
      new TemplateRestoredEvent(this.id.value(), this.code.value()),
    );
  }

  public toggleActive(): void {
    if (this.isSystem && this.active) {
      throw new BadRequestException(
        'Las plantillas del sistema no pueden desactivarse',
      );
    }

    this.active = !this.active;
    this.record(
      new TemplateUpdatedEvent(
        this.id.value(),
        this.code.value(),
        this.currentVersion,
      ),
    );
  }

  public getId(): TemplateId {
    return this.id;
  }

  public getCategoryId(): TemplateCategoryId {
    return this.categoryId;
  }

  public getCategoryCode(): TemplateCategoryCode {
    return this.categoryCode;
  }

  public getEditorType(): TemplateEditorType {
    return this.editorType;
  }

  public getCode(): TemplateCode {
    return this.code;
  }

  public getName(): TemplateName {
    return this.name;
  }

  public getDescription(): TemplateDescription {
    return this.description;
  }

  public getSubject(): TemplateSubject {
    return this.subject;
  }

  public getHtmlContent(): TemplateHtml {
    return this.htmlContent;
  }

  public getDesignJson(): TemplateDesignJson {
    return this.designJson;
  }

  public getRequiredVariables(): TemplateVariables {
    return this.requiredVariables;
  }

  public getOptionalVariables(): TemplateVariables {
    return this.optionalVariables;
  }

  public getIsSystem(): boolean {
    return this.isSystem;
  }

  public getIsCustomized(): boolean {
    return this.isCustomized;
  }

  public getCurrentVersion(): number {
    return this.currentVersion;
  }

  public getActive(): boolean {
    return this.active;
  }
}
