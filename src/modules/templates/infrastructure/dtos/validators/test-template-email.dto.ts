import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class TestTemplateEmailDto {
  @ApiProperty({
    example: 'qa@example.com',
    description: 'Dirección de correo destinataria para la prueba',
  })
  @IsEmail()
  to_email!: string;

  @ApiPropertyOptional({
    example: 'Verifica tu cuenta en {{APP_NAME}}',
    description: 'Asunto en borrador (opcional; si se omite usa el guardado/default)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  subject?: string | null;

  @ApiPropertyOptional({
    description: 'HTML en borrador del editor (opcional; si se omite usa el guardado/default)',
  })
  @IsOptional()
  @IsString()
  html_content?: string | null;
}
