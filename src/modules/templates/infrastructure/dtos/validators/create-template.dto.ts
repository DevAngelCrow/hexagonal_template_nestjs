import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateTemplateDto {
  @ApiProperty({ format: 'uuid', description: 'ID de la categoría de plantilla' })
  @IsUUID()
  id_category!: string;

  @ApiProperty({
    example: 'WELCOME_EMAIL',
    description: 'Código único de la plantilla en UPPER_SNAKE_CASE',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  code!: string;

  @ApiProperty({ example: 'Correo de bienvenida' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ example: 'Correo enviado tras completar el onboarding' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @ApiPropertyOptional({ example: 'Bienvenido a {{APP_NAME}}' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  subject?: string | null;

  @ApiProperty({ description: 'Contenido HTML compilado de la plantilla' })
  @IsString()
  @IsNotEmpty()
  html_content!: string;

  @ApiPropertyOptional({
    description: 'Estado JSON del editor visual GrapesJS (solo VISUAL_EMAIL)',
  })
  @IsOptional()
  @IsObject()
  design_json?: Record<string, unknown> | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['USER_NAME'],
    description: 'Variables obligatorias {{VAR}} que debe conservar el HTML',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  required_variables?: string[];

  @ApiPropertyOptional({
    type: [String],
    example: ['APP_NAME', 'CURRENT_YEAR'],
    description: 'Variables opcionales disponibles en el editor',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  optional_variables?: string[];

  @ApiPropertyOptional({ example: 'Creación inicial de plantilla' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  change_note?: string | null;
}
