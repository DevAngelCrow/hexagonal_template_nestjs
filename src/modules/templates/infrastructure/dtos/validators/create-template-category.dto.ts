import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { TEMPLATE_EDITOR_TYPES } from '../../../domain/value-objects/template-editor-type.vo';

export class CreateTemplateCategoryDto {
  @ApiProperty({ example: 'SMS', description: 'Código único en UPPER_SNAKE_CASE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string;

  @ApiProperty({ example: 'Notificaciones SMS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'Categoría para plantillas de mensajes' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @ApiProperty({ enum: TEMPLATE_EDITOR_TYPES, example: 'HTML_CODE' })
  @IsString()
  @IsIn(TEMPLATE_EDITOR_TYPES)
  editor_type!: string;
}
