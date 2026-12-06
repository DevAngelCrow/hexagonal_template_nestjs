import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemplateCategoryDto } from '../../../application/dtos/template-category.dto';

export class TemplateCategoryHttpDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'EMAIL' })
  code: string;

  @ApiProperty({ example: 'Correos Electrónicos' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiProperty({ example: 'VISUAL_EMAIL', enum: ['VISUAL_EMAIL', 'HTML_CODE'] })
  editor_type: string;

  @ApiProperty()
  active: boolean;

  @ApiPropertyOptional({ nullable: true })
  created_at?: Date | null;

  @ApiPropertyOptional({ nullable: true })
  updated_at?: Date | null;

  constructor(dto: TemplateCategoryDto) {
    this.id = dto.id;
    this.code = dto.code;
    this.name = dto.name;
    this.description = dto.description;
    this.editor_type = dto.editor_type;
    this.active = dto.active;
    this.created_at = dto.created_at ?? null;
    this.updated_at = dto.updated_at ?? null;
  }

  public static fromDto(dto: TemplateCategoryDto): TemplateCategoryHttpDto {
    return new TemplateCategoryHttpDto(dto);
  }
}
