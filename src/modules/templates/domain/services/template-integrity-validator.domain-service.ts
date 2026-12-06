import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import { TemplateEditorTypeValue } from '../value-objects/template-editor-type.vo';

export interface TemplateIntegrityValidationInput {
  code: string;
  editorType: TemplateEditorTypeValue;
  subject: string | null;
  htmlContent: string;
  requiredVariables: string[];
}

const TEMPLATE_PLACEHOLDER_SRC_REGEX = /^\{\{\s*[A-Z][A-Z0-9_]*\s*\}\}$/;
const IMG_TAG_REGEX = /<img\b([^>]*)>/gi;
const SRC_DOUBLE_QUOTED_REGEX = /\bsrc\s*=\s*"([^"]*)"/i;
const SRC_SINGLE_QUOTED_REGEX = /\bsrc\s*=\s*'([^']*)'/i;
const SRC_UNQUOTED_REGEX = /\bsrc\s*=\s*([^\s"'>]+)/i;
const SCRIPT_TAG_REGEX = /<\s*script\b/i;
const FORM_TAG_REGEX = /<\s*form\b/i;
const PASSWORD_INPUT_REGEX = /<input\b[^>]*\btype\s*=\s*["']?password["']?[^>]*>/i;
const TURNSTILE_MARKER_REGEX = /turnstile/i;
const DOCS_LOGIN_ENDPOINT_REGEX = /\/api\/v1\/auth\/login/i;

const PRIVATE_OR_LOCAL_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
]);

function extractImgSrc(attrs: string): string | null {
  const doubleMatch = SRC_DOUBLE_QUOTED_REGEX.exec(attrs);
  if (doubleMatch) {
    return doubleMatch[1];
  }
  const singleMatch = SRC_SINGLE_QUOTED_REGEX.exec(attrs);
  if (singleMatch) {
    return singleMatch[1];
  }
  const unquotedMatch = SRC_UNQUOTED_REGEX.exec(attrs);
  if (unquotedMatch) {
    return unquotedMatch[1];
  }
  return null;
}

function isAllowedEmailImageSrc(rawSrc: string): boolean {
  const trimmed = rawSrc.trim();
  if (!trimmed) {
    return false;
  }

  if (TEMPLATE_PLACEHOLDER_SRC_REGEX.test(trimmed)) {
    return true;
  }

  if (!trimmed.toLowerCase().startsWith('https://')) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || PRIVATE_OR_LOCAL_HOSTS.has(hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export class TemplateIntegrityValidatorDomainService {
  static validate(input: TemplateIntegrityValidationInput): void {
    const { code, editorType, subject, htmlContent, requiredVariables } = input;

    if (!htmlContent || htmlContent.trim().length === 0) {
      throw new BadRequestException('El contenido HTML de la plantilla no puede estar vacío');
    }

    const missingVariables: string[] = [];
    for (const variable of requiredVariables) {
      const escaped = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const placeholderRegex = new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`);
      if (!placeholderRegex.test(htmlContent)) {
        missingVariables.push(`{{${variable}}}`);
      }
    }

    if (missingVariables.length > 0) {
      throw new BadRequestException(
        `Faltan variables obligatorias en la plantilla: ${missingVariables.join(', ')}`,
      );
    }

    if (editorType === 'VISUAL_EMAIL') {
      if (!subject || subject.trim().length === 0) {
        throw new BadRequestException(
          'El asunto (subject) es obligatorio para plantillas de correo electrónico',
        );
      }

      if (SCRIPT_TAG_REGEX.test(htmlContent)) {
        throw new BadRequestException(
          'Las plantillas de correo electrónico no pueden contener etiquetas <script>',
        );
      }

      const invalidImageSources: string[] = [];
      let imgMatch: RegExpExecArray | null = null;
      IMG_TAG_REGEX.lastIndex = 0;

      while ((imgMatch = IMG_TAG_REGEX.exec(htmlContent)) !== null) {
        const attrs = imgMatch[1] ?? '';
        const src = extractImgSrc(attrs);
        if (src === null || !isAllowedEmailImageSrc(src)) {
          invalidImageSources.push(src ?? '(sin src)');
        }
      }

      if (invalidImageSources.length > 0) {
        throw new BadRequestException(
          `Todas las imágenes (<img>) en plantillas de correo deben usar URLs públicas https:// (o variables {{...}}). URLs inválidas detectadas: ${invalidImageSources.join(', ')}`,
        );
      }
    }

    if (editorType === 'HTML_CODE' && code.toUpperCase() === 'DOCS_LOGIN') {
      if (!FORM_TAG_REGEX.test(htmlContent)) {
        throw new BadRequestException(
          'La plantilla DOCS_LOGIN debe conservar la etiqueta <form> de inicio de sesión',
        );
      }

      if (!PASSWORD_INPUT_REGEX.test(htmlContent)) {
        throw new BadRequestException(
          'La plantilla DOCS_LOGIN debe conservar un campo <input type="password">',
        );
      }

      if (!TURNSTILE_MARKER_REGEX.test(htmlContent)) {
        throw new BadRequestException(
          'La plantilla DOCS_LOGIN debe conservar la integración de Cloudflare Turnstile',
        );
      }

      if (
        !SCRIPT_TAG_REGEX.test(htmlContent) ||
        !DOCS_LOGIN_ENDPOINT_REGEX.test(htmlContent)
      ) {
        throw new BadRequestException(
          'La plantilla DOCS_LOGIN debe conservar el script de autenticación hacia /api/v1/auth/login',
        );
      }
    }
  }
}
