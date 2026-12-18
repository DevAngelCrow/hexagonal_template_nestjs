export class TemplateCategoryDto {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly editor_type: string,
    public readonly active: boolean,
    public readonly created_at?: Date | null,
    public readonly updated_at?: Date | null,
  ) {}
}
