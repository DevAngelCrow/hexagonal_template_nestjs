import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateCategoryName {
  private readonly _value: string;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim() : value;
    this._value = Validator.of(
      normalized,
      (msg) => new InvalidValueObjectException('TemplateCategoryName', msg),
    )
      .required('El nombre de la categoría es obligatorio')
      .string('El nombre de la categoría debe ser una cadena')
      .minLength(2, 'El nombre de la categoría debe tener al menos 2 caracteres')
      .maxLength(100, 'El nombre de la categoría no puede exceder 100 caracteres')
      .getValue();
  }

  public value(): string {
    return this._value;
  }
}
