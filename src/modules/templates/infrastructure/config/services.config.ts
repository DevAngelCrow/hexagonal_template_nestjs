import { Abstract, Provider, Type } from '@nestjs/common';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { TemplateResolverPort } from '@/shared/application/ports/template-resolver.port';
import { registerService } from '@/shared/infrastructure/factories/register-service.factory';
import { TemplatesApplicationService } from '../../application/services/templates-application.service';
import { TemplateDefaultSourcePort } from '../../domain/ports/template-default-source.port';
import { TemplateRepository } from '../../domain/repositories/template.repository';

export const templateServices: Array<{
  service: Type<unknown>;
  deps: Array<Type<unknown> | Abstract<unknown>>;
}> = [
  {
    service: TemplatesApplicationService,
    deps: [TemplateRepository, TemplateDefaultSourcePort, CatalogCachePort],
  },
];

export const templateServiceProviders: Provider[] = [
  ...templateServices.map((uc) => registerService(uc.service, uc.deps)),
  {
    provide: TemplateResolverPort,
    useExisting: TemplatesApplicationService,
  },
];
