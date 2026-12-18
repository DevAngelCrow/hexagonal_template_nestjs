import { PrismaClient } from 'generated/prisma/client';
import { TEMPLATE_CATEGORY_IDS } from './ctl-category-templates.seeder.js';

const EMAIL_OPTIONAL_VARIABLES = [
  'APP_NAME',
  'CURRENT_YEAR',
  'BRAND_HEADER_HTML',
  'COLOR_SURFACE',
  'COLOR_CARD',
  'COLOR_BORDER',
  'COLOR_TEXT',
  'COLOR_TEXT_SECONDARY',
  'COLOR_TEXT_MUTED',
  'COLOR_PRIMARY',
  'COLOR_PRIMARY_HOVER',
  'COLOR_PRIMARY_CONTRAST',
  'COLOR_PRIMARY_SOFT_BG',
  'COLOR_PRIMARY_SOFT_BORDER',
];

const DOCS_OPTIONAL_VARIABLES = [
  'BRAND_BADGE_HTML',
  'BG_FROM',
  'BG_VIA',
  'BG_TO',
  'RADIAL_GLOW',
  'CARD_BG',
  'CARD_BORDER',
  'INPUT_BG',
  'INPUT_BORDER',
  'INPUT_TEXT',
  'INPUT_PLACEHOLDER',
  'COLOR_TEXT',
  'COLOR_TEXT_MUTED',
  'COLOR_PRIMARY',
  'COLOR_PRIMARY_HOVER',
  'COLOR_PRIMARY_ACTIVE',
  'COLOR_PRIMARY_CONTRAST',
  'COLOR_DANGER_BG',
  'COLOR_DANGER_BORDER',
  'COLOR_DANGER_TEXT',
];

export const seedMntTemplates = async (tx: PrismaClient) => {
  console.log('Seeding mnt_templates data ...');
  const emailCategory = await tx.ctl_category_templates.findUnique({
    where: { code: 'EMAIL' },
  });
  const docsCategory = await tx.ctl_category_templates.findUnique({
    where: { code: 'DOCS' },
  });

  const emailCategoryId = emailCategory?.id ?? TEMPLATE_CATEGORY_IDS.EMAIL;
  const docsCategoryId = docsCategory?.id ?? TEMPLATE_CATEGORY_IDS.DOCS;

  await tx.mnt_templates.createMany({
    data: [
      {
        id: '00000000-0000-4000-8000-000000000201',
        id_category: emailCategoryId,
        code: 'VERIFY_EMAIL',
        name: 'Verificación de correo electrónico',
        description:
          'Correo enviado al registrar una cuenta para confirmar la dirección de correo electrónico',
        subject: 'Verifica tu cuenta',
        html_content: null,
        required_variables: ['USER_NAME', 'VERIFICATION_URL'],
        optional_variables: EMAIL_OPTIONAL_VARIABLES,
        is_system: true,
        is_customized: false,
        current_version: 0,
        active: true,
        created_at: new Date(),
      },
      {
        id: '00000000-0000-4000-8000-000000000202',
        id_category: emailCategoryId,
        code: 'FORGOT_PASSWORD',
        name: 'Restablecimiento de contraseña',
        description:
          'Correo enviado cuando el usuario solicita recuperar o restablecer su contraseña',
        subject: 'Restablecer contraseña',
        html_content: null,
        required_variables: ['USER_NAME', 'RESET_PASSWORD_URL'],
        optional_variables: EMAIL_OPTIONAL_VARIABLES,
        is_system: true,
        is_customized: false,
        current_version: 0,
        active: true,
        created_at: new Date(),
      },
      {
        id: '00000000-0000-4000-8000-000000000203',
        id_category: emailCategoryId,
        code: 'EMAIL_CHANGE_CONFIRMATION',
        name: 'Confirmación de cambio de correo',
        description:
          'Correo enviado para confirmar la actualización de dirección de correo electrónico',
        subject: 'Confirma tu cambio de correo electrónico',
        html_content: null,
        required_variables: ['USER_NAME', 'CONFIRMATION_URL'],
        optional_variables: EMAIL_OPTIONAL_VARIABLES,
        is_system: true,
        is_customized: false,
        current_version: 0,
        active: true,
        created_at: new Date(),
      },
      {
        id: '00000000-0000-4000-8000-000000000204',
        id_category: docsCategoryId,
        code: 'DOCS_LOGIN',
        name: 'Login de Documentación API',
        description:
          'Página HTML de autenticación para acceder a Swagger UI y Scalar API Docs (/api/docs/login)',
        subject: null,
        html_content: null,
        required_variables: ['APP_NAME', 'TURNSTILE_SITE_KEY'],
        optional_variables: DOCS_OPTIONAL_VARIABLES,
        is_system: true,
        is_customized: false,
        current_version: 0,
        active: true,
        created_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
};
