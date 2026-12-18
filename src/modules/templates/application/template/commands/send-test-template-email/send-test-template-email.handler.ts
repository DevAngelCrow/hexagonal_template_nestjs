import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateDefaultSourcePort } from '../../../../domain/ports/template-default-source.port';
import { TemplateTestEmailPort } from '../../../../domain/ports/template-test-email.port';
import { TemplateRepository } from '../../../../domain/repositories/template.repository';
import { TemplateIntegrityValidatorDomainService } from '../../../../domain/services/template-integrity-validator.domain-service';
import { SendTestTemplateEmailCommand } from './send-test-template-email.command';

const SAMPLE_VARIABLE_VALUES: Record<string, string> = {
  USER_NAME: 'Usuario de Prueba',
  VERIFICATION_URL: 'https://example.com/verify-email?token=demo-preview',
  RESET_PASSWORD_URL: 'https://example.com/reset-password?token=demo-preview',
  CONFIRMATION_URL: 'https://example.com/change-email/confirm?token=demo-preview',
};

function compilePreviewVariables(
  templateText: string,
  variables: Record<string, string>,
): string {
  return Object.entries(variables).reduce((acc, [key, value]) => {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, 'g');
    return acc.replaceAll(regex, value);
  }, templateText);
}

@CommandHandler(SendTestTemplateEmailCommand)
export class SendTestTemplateEmailHandler
  implements ICommandHandler<SendTestTemplateEmailCommand>
{
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly defaultSource: TemplateDefaultSourcePort,
    private readonly testEmailPort: TemplateTestEmailPort,
  ) {}

  async execute(command: SendTestTemplateEmailCommand): Promise<void> {
    const template = await this.templateRepository.findById(command.templateId);
    if (!template) {
      throw new NotFoundException('Template', command.templateId);
    }

    if (template.getEditorType().value() !== 'VISUAL_EMAIL') {
      throw new BadRequestException(
        'El envío de correo de prueba solo está disponible para plantillas de categoría EMAIL',
      );
    }

    const code = template.getCode().value();
    let htmlToCompile = command.draftHtml ?? null;
    let subjectToCompile =
      command.draftSubject ?? template.getSubject().value() ?? template.getName().value();

    if (htmlToCompile !== null) {
      TemplateIntegrityValidatorDomainService.validate({
        code,
        editorType: template.getEditorType().value(),
        subject: subjectToCompile,
        htmlContent: htmlToCompile,
        requiredVariables: template.getRequiredVariables().value(),
      });
    } else if (template.getIsCustomized() && template.getHtmlContent().value()) {
      htmlToCompile = template.getHtmlContent().value();
    } else {
      const defaultTpl = await this.defaultSource.getDefaultByCode(code);
      if (!defaultTpl) {
        throw new NotFoundException('TemplateDefaultSource', code);
      }
      htmlToCompile = defaultTpl.html;
      subjectToCompile = defaultTpl.subject ?? subjectToCompile;
    }

    if (!htmlToCompile) {
      throw new BadRequestException(
        'La plantilla no tiene contenido HTML disponible para enviar prueba',
      );
    }

    const themeVariables = this.defaultSource.getEmailPreviewVariables();
    const mergedVariables: Record<string, string> = {
      ...themeVariables,
      ...SAMPLE_VARIABLE_VALUES,
    };

    for (const reqVar of template.getRequiredVariables().value()) {
      if (!(reqVar in mergedVariables)) {
        mergedVariables[reqVar] = `[${reqVar}]`;
      }
    }
    for (const optVar of template.getOptionalVariables().value()) {
      if (!(optVar in mergedVariables)) {
        mergedVariables[optVar] = `[${optVar}]`;
      }
    }

    const compiledHtml = compilePreviewVariables(htmlToCompile, mergedVariables);
    const compiledSubject = `[PRUEBA] ${compilePreviewVariables(
      subjectToCompile,
      mergedVariables,
    )}`;

    await this.testEmailPort.sendTestEmail({
      to: command.toEmail.trim(),
      subject: compiledSubject,
      html: compiledHtml,
    });
  }
}
