import { Provider } from '@nestjs/common';
import { TemplateReadRepository } from '../../application/repositories/template-read.repository';
import { TemplateDefaultSourcePort } from '../../domain/ports/template-default-source.port';
import { TemplateTestEmailPort } from '../../domain/ports/template-test-email.port';
import { TemplateCategoryRepository } from '../../domain/repositories/template-category.repository';
import { TemplateRepository } from '../../domain/repositories/template.repository';
import { ImplTemplateDefaultSourceAdapter } from '../adapters/impl-template-default-source.adapter';
import { ImplTemplateTestEmailAdapter } from '../adapters/impl-template-test-email.adapter';
import { ImplTemplateCategoryRepository } from '../implementation/impl-template-category.repository';
import { ImplTemplateRepository } from '../implementation/impl-template.repository';

export const templateRepositories: Provider[] = [
  ImplTemplateRepository,
  ImplTemplateCategoryRepository,
  {
    provide: TemplateRepository,
    useExisting: ImplTemplateRepository,
  },
  {
    provide: TemplateReadRepository,
    useExisting: ImplTemplateRepository,
  },
  {
    provide: TemplateCategoryRepository,
    useExisting: ImplTemplateCategoryRepository,
  },
  {
    provide: TemplateDefaultSourcePort,
    useClass: ImplTemplateDefaultSourceAdapter,
  },
  {
    provide: TemplateTestEmailPort,
    useClass: ImplTemplateTestEmailAdapter,
  },
];
