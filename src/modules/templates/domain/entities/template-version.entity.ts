import { TemplateChangeNote } from '../value-objects/template-change-note.vo';
import { TemplateDesignJson } from '../value-objects/template-design-json.vo';
import { TemplateHtml } from '../value-objects/template-html.vo';
import { TemplateId } from '../value-objects/template-id.vo';
import { TemplateSubject } from '../value-objects/template-subject.vo';
import { TemplateVersionNumber } from '../value-objects/template-version-number.vo';

export class TemplateVersion {
  constructor(
    private readonly id: TemplateId,
    private readonly templateId: TemplateId,
    private readonly versionNumber: TemplateVersionNumber,
    private readonly subject: TemplateSubject,
    private readonly htmlContent: TemplateHtml,
    private readonly designJson: TemplateDesignJson,
    private readonly changeNote: TemplateChangeNote,
    private readonly createdBy: TemplateId | null,
  ) {}

  public static create(data: {
    id: string;
    templateId: string;
    versionNumber: number;
    subject?: string | null;
    htmlContent: string;
    designJson?: unknown;
    changeNote?: string | null;
    createdBy?: string | null;
  }): TemplateVersion {
    return new TemplateVersion(
      new TemplateId(data.id),
      new TemplateId(data.templateId),
      new TemplateVersionNumber(data.versionNumber),
      new TemplateSubject(data.subject),
      new TemplateHtml(data.htmlContent),
      new TemplateDesignJson(data.designJson),
      new TemplateChangeNote(data.changeNote),
      data.createdBy ? new TemplateId(data.createdBy) : null,
    );
  }

  public getId(): TemplateId {
    return this.id;
  }

  public getTemplateId(): TemplateId {
    return this.templateId;
  }

  public getVersionNumber(): TemplateVersionNumber {
    return this.versionNumber;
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

  public getChangeNote(): TemplateChangeNote {
    return this.changeNote;
  }

  public getCreatedBy(): TemplateId | null {
    return this.createdBy;
  }
}
