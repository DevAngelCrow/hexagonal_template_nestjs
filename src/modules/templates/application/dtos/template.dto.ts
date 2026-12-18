export class TemplateDto {
  constructor(
    public readonly id: string,
    public readonly id_category: string,
    public readonly category_code: string,
    public readonly category_name: string,
    public readonly editor_type: string,
    public readonly code: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly subject: string | null,
    public readonly html_content: string | null,
    public readonly design_json: Record<string, unknown> | null,
    public readonly required_variables: string[],
    public readonly optional_variables: string[],
    public readonly is_system: boolean,
    public readonly is_customized: boolean,
    public readonly current_version: number,
    public readonly active: boolean,
    public readonly default_html: string | null = null,
    public readonly created_at?: Date | null,
    public readonly updated_at?: Date | null,
  ) {}
}
