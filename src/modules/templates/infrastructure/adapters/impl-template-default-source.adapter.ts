import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fsPromises from 'node:fs/promises';
import * as path from 'node:path';
import { getEmailTemplateContext } from '@/shared/infrastructure/theme/theme-tokens.loader';
import {
  DefaultTemplateSource,
  TemplateDefaultSourcePort,
} from '../../domain/ports/template-default-source.port';

interface SystemTemplateSourceEntry {
  filePath: string;
  subject: string | null;
}

const SRC_ROOT = path.resolve(__dirname, '../../../..');

const SYSTEM_TEMPLATE_SOURCES: Record<string, SystemTemplateSourceEntry> = {
  VERIFY_EMAIL: {
    filePath: path.join(
      SRC_ROOT,
      'modules',
      'iam',
      'infrastructure',
      'views',
      'verify-email.html',
    ),
    subject: 'Verifica tu cuenta',
  },
  FORGOT_PASSWORD: {
    filePath: path.join(
      SRC_ROOT,
      'modules',
      'iam',
      'infrastructure',
      'views',
      'email-forgot-password.html',
    ),
    subject: 'Restablecer contraseña',
  },
  EMAIL_CHANGE_CONFIRMATION: {
    filePath: path.join(
      SRC_ROOT,
      'modules',
      'iam',
      'infrastructure',
      'views',
      'email-change-confirmation.html',
    ),
    subject: 'Confirma tu cambio de correo electrónico',
  },
  DOCS_LOGIN: {
    filePath: path.join(
      SRC_ROOT,
      'shared',
      'infrastructure',
      'views',
      'docs-login.html',
    ),
    subject: null,
  },
};

@Injectable()
export class ImplTemplateDefaultSourceAdapter extends TemplateDefaultSourcePort {
  private readonly fileCache = new Map<string, string>();

  constructor(private readonly configService: ConfigService) {
    super();
  }

  async getDefaultByCode(code: string): Promise<DefaultTemplateSource | null> {
    const normalizedCode = code.trim().toUpperCase();
    const entry = SYSTEM_TEMPLATE_SOURCES[normalizedCode];
    if (!entry) {
      return null;
    }

    let html = this.fileCache.get(entry.filePath);
    if (!html) {
      html = await fsPromises.readFile(entry.filePath, 'utf-8');
      this.fileCache.set(entry.filePath, html);
    }

    return {
      code: normalizedCode,
      subject: entry.subject,
      html,
    };
  }

  getEmailPreviewVariables(): Record<string, string> {
    const { escapedVars, rawHtmlVars } = getEmailTemplateContext(
      this.configService,
    );
    return {
      ...escapedVars,
      ...rawHtmlVars,
    };
  }
}
