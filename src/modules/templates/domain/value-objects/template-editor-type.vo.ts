import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export const TEMPLATE_EDITOR_TYPES = ['VISUAL_EMAIL', 'HTML_CODE'] as const;
export type TemplateEditorTypeValue = (typeof TEMPLATE_EDITOR_TYPES)[number];

export function isTemplateEditorType(
  value: string,
): value is TemplateEditorTypeValue {
  return value === 'VISUAL_EMAIL' || value === 'HTML_CODE';
}

export class TemplateEditorType {
  private readonly _value: TemplateEditorTypeValue;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim().toUpperCase() : value;
    const validated = Validator.of(
      normalized,
      (msg) => new InvalidValueObjectException('TemplateEditorType', msg),
    )
      .required('El tipo de editor es obligatorio')
      .string('El tipo de editor debe ser una cadena')
      .custom(
        (v) => isTemplateEditorType(v),
        'El tipo de editor debe ser VISUAL_EMAIL o HTML_CODE',
      )
      .getValue();

    if (!isTemplateEditorType(validated)) {
      throw new InvalidValueObjectException(
        'TemplateEditorType',
        'El tipo de editor debe ser VISUAL_EMAIL o HTML_CODE',
      );
    }

    this._value = validated;
  }

  public value(): TemplateEditorTypeValue {
    return this._value;
  }
}
