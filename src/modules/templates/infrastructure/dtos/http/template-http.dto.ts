import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemplateDto } from '../../../application/dtos/template.dto';

export class TemplateHttpDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  id_category: string;

  @ApiProperty({ example: 'EMAIL' })
  category_code: string;

  @ApiProperty({ example: 'Correos Electrónicos' })
  category_name: string;

  @ApiProperty({ example: 'VISUAL_EMAIL', enum: ['VISUAL_EMAIL', 'HTML_CODE'] })
  editor_type: string;

  @ApiProperty({ example: 'VERIFY_EMAIL' })
  code: string;

  @ApiProperty({ example: 'Verificación de correo electrónico' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiPropertyOptional({ nullable: true })
  subject: string | null;

  @ApiPropertyOptional({ nullable: true })
  html_content: string | null;

  @ApiPropertyOptional({ nullable: true })
  design_json: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  default_html: string | null;

  @ApiProperty({ type: [String] })
  required_variables: string[];

  @ApiProperty({ type: [String] })
  optional_variables: string[];

  @ApiProperty()
  is_system: boolean;

  @ApiProperty()
  is_customized: boolean;

  @ApiProperty()
  current_version: number;

  @ApiProperty()
  active: boolean;

  @ApiPropertyOptional({ nullable: true })
  created_at?: Date | null;

  @ApiPropertyOptional({ nullable: true })
  updated_at?: Date | null;

  constructor(dto: TemplateDto) {
    this.id = dto.id;
    this.id_category = dto.id_category;
    this.category_code = dto.category_code;
    this.category_name = dto.category_name;
    this.editor_type = dto.editor_type;
    this.code = dto.code;
    this.name = dto.name;
    this.description = dto.description;
    this.subject = dto.subject;
    this.html_content = dto.html_content;
    this.design_json = dto.design_json;
    this.default_html = dto.default_html ?? null;
    this.required_variables = dto.required_variables;
    this.optional_variables = dto.optional_variables;
    this.is_system = dto.is_system;
    this.is_customized = dto.is_customized;
    this.current_version = dto.current_version;
    this.active = dto.active;
    this.created_at = dto.created_at ?? null;
    this.updated_at = dto.updated_at ?? null;
  }

  public static fromDto(dto: TemplateDto): TemplateHttpDto {
    return new TemplateHttpDto(dto);
  }
}
