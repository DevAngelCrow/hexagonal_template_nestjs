import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateTemplateDto {
  @ApiPropertyOptional({ example: 'Verificación de correo electrónico' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({ example: 'Plantilla personalizada de verificación' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @ApiPropertyOptional({ example: 'Verifica tu cuenta en {{APP_NAME}}' })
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

  @ApiPropertyOptional({ example: 'Actualización de diseño corporativo' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  change_note?: string | null;
}
