import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemplateVersionDto } from '../../../application/dtos/template-version.dto';

export class TemplateVersionHttpDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  id_template: string;

  @ApiProperty({ example: 1 })
  version_number: number;

  @ApiPropertyOptional({ nullable: true })
  subject: string | null;

  @ApiProperty()
  html_content: string;

  @ApiPropertyOptional({ nullable: true })
  design_json: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  change_note: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  created_by: string | null;

  @ApiPropertyOptional({ nullable: true })
  created_by_name: string | null;

  @ApiProperty()
  created_at: Date;

  constructor(dto: TemplateVersionDto) {
    this.id = dto.id;
    this.id_template = dto.id_template;
    this.version_number = dto.version_number;
    this.subject = dto.subject;
    this.html_content = dto.html_content;
    this.design_json = dto.design_json;
    this.change_note = dto.change_note;
    this.created_by = dto.created_by;
    this.created_by_name = dto.created_by_name;
    this.created_at = dto.created_at;
  }

  public static fromDto(dto: TemplateVersionDto): TemplateVersionHttpDto {
    return new TemplateVersionHttpDto(dto);
  }
}
