import { CreateTemplateCategoryHandler } from '../../application/category/commands/create-template-category/create-template-category.handler';
import { UpdateTemplateCategoryHandler } from '../../application/category/commands/update-template-category/update-template-category.handler';
import { CreateTemplateHandler } from '../../application/template/commands/create-template/create-template.handler';
import { RestoreTemplateDefaultHandler } from '../../application/template/commands/restore-template-default/restore-template-default.handler';
import { RollbackTemplateVersionHandler } from '../../application/template/commands/rollback-template-version/rollback-template-version.handler';
import { SendTestTemplateEmailHandler } from '../../application/template/commands/send-test-template-email/send-test-template-email.handler';
import { ToggleTemplateStatusHandler } from '../../application/template/commands/toggle-template-status/toggle-template-status.handler';
import { UpdateTemplateHandler } from '../../application/template/commands/update-template/update-template.handler';

export const templateCommandHandlerProviders = [
  CreateTemplateHandler,
  UpdateTemplateHandler,
  RestoreTemplateDefaultHandler,
  RollbackTemplateVersionHandler,
  ToggleTemplateStatusHandler,
  SendTestTemplateEmailHandler,
  CreateTemplateCategoryHandler,
  UpdateTemplateCategoryHandler,
];
