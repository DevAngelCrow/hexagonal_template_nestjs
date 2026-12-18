import { describe, it, expect } from 'vitest';
import { BadRequestException } from '@/shared/domain/exceptions/bad-request.exception';
import { TemplateIntegrityValidatorDomainService } from './template-integrity-validator.domain-service';

describe('TemplateIntegrityValidatorDomainService', () => {
  describe('VISUAL_EMAIL validation', () => {
    const baseEmailInput = {
      code: 'VERIFY_EMAIL',
      editorType: 'VISUAL_EMAIL' as const,
      subject: 'Verifica tu cuenta',
      requiredVariables: ['USER_NAME', 'VERIFICATION_URL'],
    };

    it('accepts valid email HTML with required variables and public HTTPS images', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent: `
            <div>
              {{BRAND_HEADER_HTML}}
              <h1>Hola {{USER_NAME}}</h1>
              <img src="https://cdn.example.com/banner.png" alt="Banner" />
              <img src="{{CUSTOM_LOGO_URL}}" alt="Var" />
              <a href="{{ VERIFICATION_URL }}">Verificar</a>
            </div>
          `,
        }),
      ).not.toThrow();
    });

    it('rejects email HTML missing any required variable', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent: '<h1>Hola {{USER_NAME}}</h1>',
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects email template without subject', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          subject: '   ',
          htmlContent:
            '<p>Hola {{USER_NAME}} <a href="{{VERIFICATION_URL}}">Link</a></p>',
        }),
      ).toThrowError(BadRequestException);
    });

    it('forbids <script> tags in email HTML', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent:
            '<p>Hola {{USER_NAME}} {{VERIFICATION_URL}}</p><script>alert(1)</script>',
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects http:// image URLs in email HTML', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent:
            '<p>{{USER_NAME}} {{VERIFICATION_URL}}</p><img src="http://cdn.example.com/logo.png" />',
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects data: base64 image URLs in email HTML', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent:
            '<p>{{USER_NAME}} {{VERIFICATION_URL}}</p><img src="data:image/png;base64,AAA" />',
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects relative image paths in email HTML', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent:
            '<p>{{USER_NAME}} {{VERIFICATION_URL}}</p><img src="/assets/logo.png" />',
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects localhost https image URLs in email HTML', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseEmailInput,
          htmlContent:
            '<p>{{USER_NAME}} {{VERIFICATION_URL}}</p><img src="https://localhost:3000/logo.png" />',
        }),
      ).toThrowError(BadRequestException);
    });
  });

  describe('HTML_CODE DOCS_LOGIN validation', () => {
    const baseDocsInput = {
      code: 'DOCS_LOGIN',
      editorType: 'HTML_CODE' as const,
      subject: null,
      requiredVariables: ['APP_NAME', 'TURNSTILE_SITE_KEY'],
    };

    const validDocsHtml = `
      <!DOCTYPE html>
      <html>
        <body data-turnstile-site-key="{{TURNSTILE_SITE_KEY}}">
          <h1>{{APP_NAME}}</h1>
          <form id="form">
            <input id="user" type="text" />
            <input id="pass" type="password" />
            <div id="turnstile-widget"></div>
            <button type="submit">Entrar</button>
          </form>
          <script>
            fetch('/api/v1/auth/login', { method: 'POST' });
          </script>
        </body>
      </html>
    `;

    it('accepts valid DOCS_LOGIN HTML with form, password, turnstile, and login script', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseDocsInput,
          htmlContent: validDocsHtml,
        }),
      ).not.toThrow();
    });

    it('rejects DOCS_LOGIN when <form> is removed', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseDocsInput,
          htmlContent: validDocsHtml.replace('<form id="form">', '<div>').replace('</form>', '</div>'),
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects DOCS_LOGIN when password input is removed', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseDocsInput,
          htmlContent: validDocsHtml.replace('type="password"', 'type="text"'),
        }),
      ).toThrowError(BadRequestException);
    });

    it('rejects DOCS_LOGIN when /api/v1/auth/login script is removed', () => {
      expect(() =>
        TemplateIntegrityValidatorDomainService.validate({
          ...baseDocsInput,
          htmlContent: validDocsHtml.replace('/api/v1/auth/login', '/other'),
        }),
      ).toThrowError(BadRequestException);
    });
  });
});
