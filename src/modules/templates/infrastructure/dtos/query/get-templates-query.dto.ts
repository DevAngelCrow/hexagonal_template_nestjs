import { IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import {
  FilterNameDto,
  StatusBooleanFilterDto,
} from '@/shared/infrastructure/http/dtos/filters';
import { PaginationQueryDto } from '@/shared/infrastructure/http/dtos/pagination-query.dto';

export class GetTemplatesQueryDto extends IntersectionType(
  PaginationQueryDto,
  FilterNameDto,
  StatusBooleanFilterDto,
) {
  @IsOptional()
  @IsString()
  category_code?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  is_customized?: boolean;
}
