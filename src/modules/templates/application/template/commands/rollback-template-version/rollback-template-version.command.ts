export class RollbackTemplateVersionCommand {
  constructor(
    public readonly templateId: string,
    public readonly versionId: string,
    public readonly changeNote?: string | null,
    public readonly createdBy?: string | null,
  ) {}
}
