import { Controller, Get, HttpCode, Query } from '@nestjs/common';

import { HttpPaginatedResponseDto } from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import { ApiPaginatedResponse } from '@/shared/infrastructure/http/decorators/api-paginated-response.decorator';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { GetGendersQueryDto } from '@/modules/catalogs/infrastructure/dtos/query/get-genders-query.dto';

import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { QueryBus } from '@nestjs/cqrs';
import { GenderHttpDto } from '@/modules/catalogs/infrastructure/dtos/http/gender-http-dto/gender-http.dto';
import { GetGendersQuery } from '@/modules/catalogs/application/gender/queries/get-genders/get-genders.query';
import { GenderDto } from '@/modules/catalogs/application/dtos/gender.dto';
import { Permissions } from '@/shared/infrastructure/decorators/permissions.decorator';

@Controller('genders')
@ApiBearerAuth('JWT-auth')
export class GenderController {
  constructor(private readonly queryBus: QueryBus) {}
  @Permissions('listar-generos', 'ver-mi-perfil')
  @Get()
  @HttpCode(200)
  @ApiPaginatedResponse(GenderHttpDto, 'Genders retrieved successfully')
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'per_page', required: false, type: Number })
  @ApiQuery({ name: 'filter', required: false, type: String })
  async getAll(
    @Query() query: GetGendersQueryDto,
  ): Promise<HttpPaginatedResponseDto<GenderHttpDto>> {
    const appQuery = new GetGendersQuery(query, query.filter);
    const result = await this.queryBus.execute<
      GetGendersQuery,
      Pagination<GenderDto> | GenderDto[]
    >(appQuery);

    return HttpPaginatedResponseDto.fromPagination(
      result,
      (gender) => GenderHttpDto.fromDto({ ...gender }),
      'Genders retrieved successfully',
      query,
    );
  }
}
