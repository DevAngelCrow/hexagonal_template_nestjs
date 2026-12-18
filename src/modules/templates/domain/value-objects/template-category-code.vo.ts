import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

const CATEGORY_CODE_REGEX = /^[A-Z][A-Z0-9_]{1,49}$/;

export class TemplateCategoryCode {
  private readonly _value: string;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim().toUpperCase() : value;
    this._value = Validator.of(
      normalized,
      (msg) => new InvalidValueObjectException('TemplateCategoryCode', msg),
    )
      .required('El código de la categoría es obligatorio')
      .string('El código de la categoría debe ser una cadena')
      .minLength(2, 'El código de la categoría debe tener al menos 2 caracteres')
      .maxLength(50, 'El código de la categoría no puede exceder 50 caracteres')
      .pattern(
        CATEGORY_CODE_REGEX,
        'El código de la categoría debe usar formato UPPER_SNAKE_CASE',
      )
      .getValue();
  }

  public value(): string {
    return this._value;
  }
}
