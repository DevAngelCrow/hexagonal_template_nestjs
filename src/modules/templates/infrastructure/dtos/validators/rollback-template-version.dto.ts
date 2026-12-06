import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RollbackTemplateVersionDto {
  @ApiPropertyOptional({ example: 'Reversión a versión estable anterior' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  change_note?: string | null;
}
