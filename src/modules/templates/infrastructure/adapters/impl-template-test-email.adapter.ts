import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import {
  SendTestTemplateEmailParams,
  TemplateTestEmailPort,
} from '../../domain/ports/template-test-email.port';

@Injectable()
export class ImplTemplateTestEmailAdapter extends TemplateTestEmailPort {
  constructor(private readonly configService: ConfigService) {
    super();
  }

  async sendTestEmail(params: SendTestTemplateEmailParams): Promise<void> {
    const apiKey = this.configService.get<string>('EMAIL_API_KEY')?.trim();
    const emailFrom = this.configService.get<string>('EMAIL_FROM')?.trim();

    if (!apiKey || !emailFrom) {
      throw new BadRequestException(
        'Falta configurar EMAIL_API_KEY o EMAIL_FROM para enviar correos de prueba',
      );
    }

    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: emailFrom,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    if (result.error) {
      throw new BadRequestException(
        `Error al enviar correo de prueba via Resend: ${result.error.message}`,
      );
    }
  }
}
