import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

const MAX_HTML_LENGTH = 500_000;

export class TemplateHtml {
  private readonly _value: string | null;

  constructor(value: string | null | undefined) {
    if (value === null || value === undefined) {
      this._value = null;
      return;
    }

    const validated = Validator.of(
      value,
      (msg) => new InvalidValueObjectException('TemplateHtml', msg),
    )
      .string('El contenido HTML debe ser una cadena')
      .custom((v) => v.trim().length > 0, 'El contenido HTML no puede estar vacío')
      .maxLength(
        MAX_HTML_LENGTH,
        `El contenido HTML no puede exceder ${MAX_HTML_LENGTH} caracteres`,
      )
      .getValue();

    this._value = validated;
  }

  public value(): string | null {
    return this._value;
  }
}
