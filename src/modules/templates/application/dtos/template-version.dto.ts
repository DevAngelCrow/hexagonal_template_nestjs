export class TemplateVersionDto {
  constructor(
    public readonly id: string,
    public readonly id_template: string,
    public readonly version_number: number,
    public readonly subject: string | null,
    public readonly html_content: string,
    public readonly design_json: Record<string, unknown> | null,
    public readonly change_note: string | null,
    public readonly created_by: string | null,
    public readonly created_by_name: string | null,
    public readonly created_at: Date,
  ) {}
}
