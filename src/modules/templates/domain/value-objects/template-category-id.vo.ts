import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateCategoryId {
  private readonly _value: string;

  constructor(value: string) {
    this._value = Validator.of(
      value,
      (msg) => new InvalidValueObjectException('TemplateCategoryId', msg),
    )
      .required('El ID de la categoría es obligatorio')
      .string('El ID de la categoría debe ser una cadena')
      .uuid('El ID de la categoría debe tener formato UUID válido')
      .getValue();
  }

  public value(): string {
    return this._value;
  }
}
