import { describe, it, expect } from 'vitest';
import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import { Template } from './template.aggregate';

const TEMPLATE_ID = '00000000-0000-4000-8000-000000000201';
const CATEGORY_ID = '00000000-0000-4000-8000-000000000101';

describe('Template Aggregate', () => {
  it('customizes a template, increments version, and emits TemplateUpdatedEvent', () => {
    const template = new Template({
      id: TEMPLATE_ID,
      categoryId: CATEGORY_ID,
      categoryCode: 'EMAIL',
      editorType: 'VISUAL_EMAIL',
      code: 'VERIFY_EMAIL',
      name: 'Verificación',
      description: null,
      subject: 'Verifica tu cuenta',
      htmlContent: null,
      designJson: null,
      requiredVariables: ['USER_NAME', 'VERIFICATION_URL'],
      optionalVariables: ['APP_NAME'],
      isSystem: true,
      isCustomized: false,
      currentVersion: 0,
      active: true,
    });

    const version = template.customize({
      subject: 'Nuevo asunto',
      htmlContent: '<p>Hola {{USER_NAME}} {{VERIFICATION_URL}}</p>',
      designJson: { components: [] },
      changeNote: 'Primer diseño',
    });

    expect(template.getIsCustomized()).toBe(true);
    expect(template.getCurrentVersion()).toBe(1);
    expect(version.getVersionNumber().value()).toBe(1);
    expect(template.pullDomainEvents()).toHaveLength(1);
  });

  it('restores a system template to default while preserving currentVersion counter', () => {
    const template = new Template({
      id: TEMPLATE_ID,
      categoryId: CATEGORY_ID,
      categoryCode: 'EMAIL',
      editorType: 'VISUAL_EMAIL',
      code: 'VERIFY_EMAIL',
      name: 'Verificación',
      description: null,
      subject: 'Asunto custom',
      htmlContent: '<p>{{USER_NAME}} {{VERIFICATION_URL}}</p>',
      designJson: { test: true },
      requiredVariables: ['USER_NAME', 'VERIFICATION_URL'],
      optionalVariables: [],
      isSystem: true,
      isCustomized: true,
      currentVersion: 2,
      active: true,
    });

    template.restoreDefault();

    expect(template.getIsCustomized()).toBe(false);
    expect(template.getHtmlContent().value()).toBeNull();
    expect(template.getDesignJson().value()).toBeNull();
    expect(template.getCurrentVersion()).toBe(2);
    expect(template.pullDomainEvents()).toHaveLength(1);
  });

  it('prevents deactivating system templates and allows toggling custom templates', () => {
    const systemTpl = new Template({
      id: TEMPLATE_ID,
      categoryId: CATEGORY_ID,
      categoryCode: 'EMAIL',
      editorType: 'VISUAL_EMAIL',
      code: 'VERIFY_EMAIL',
      name: 'Verificación',
      description: null,
      subject: 'Verifica',
      htmlContent: null,
      designJson: null,
      requiredVariables: ['USER_NAME', 'VERIFICATION_URL'],
      optionalVariables: [],
      isSystem: true,
      isCustomized: false,
      currentVersion: 0,
      active: true,
    });

    expect(() => systemTpl.toggleActive()).toThrowError(BadRequestException);

    const { template: customTpl } = Template.createCustom({
      categoryId: CATEGORY_ID,
      categoryCode: 'EMAIL',
      editorType: 'VISUAL_EMAIL',
      code: 'PROMO_EMAIL',
      name: 'Promo',
      subject: 'Oferta',
      htmlContent: '<p>Hola {{USER_NAME}}</p>',
      requiredVariables: ['USER_NAME'],
    });

    customTpl.pullDomainEvents();
    customTpl.toggleActive();
    expect(customTpl.getActive()).toBe(false);
    expect(customTpl.pullDomainEvents()).toHaveLength(1);
  });
});
