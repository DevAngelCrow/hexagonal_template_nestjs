import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateActive {
  private readonly _value: boolean;

  constructor(value: boolean) {
    this._value = Validator.of(
      value,
      (msg) => new InvalidValueObjectException('TemplateActive', msg),
    )
      .boolean('El estado activo debe ser un booleano')
      .getValue();
  }

  public value(): boolean {
    return this._value;
  }
}
