import { GetTemplateCategoriesHandler } from '../../application/category/queries/get-template-categories/get-template-categories.handler';
import { GetTemplateByIdHandler } from '../../application/template/queries/get-template-by-id/get-template-by-id.handler';
import { GetTemplateVersionsHandler } from '../../application/template/queries/get-template-versions/get-template-versions.handler';
import { GetTemplatesHandler } from '../../application/template/queries/get-templates/get-templates.handler';

export const templateQueryHandlerProviders = [
  GetTemplatesHandler,
  GetTemplateByIdHandler,
  GetTemplateVersionsHandler,
  GetTemplateCategoriesHandler,
];
