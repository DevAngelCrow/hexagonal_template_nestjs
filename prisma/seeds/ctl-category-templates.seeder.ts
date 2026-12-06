import { PrismaClient } from 'generated/prisma/client';

export const TEMPLATE_CATEGORY_IDS = {
  EMAIL: '00000000-0000-4000-8000-000000000101',
  DOCS: '00000000-0000-4000-8000-000000000102',
} as const;

export const seedCtlCategoryTemplates = async (tx: PrismaClient) => {
  console.log('Seeding ctl_category_templates data ...');
  await tx.ctl_category_templates.createMany({
    data: [
      {
        id: TEMPLATE_CATEGORY_IDS.EMAIL,
        code: 'EMAIL',
        name: 'Correos Electrónicos',
        description:
          'Plantillas de correo electrónico con editor visual drag-and-drop',
        editor_type: 'VISUAL_EMAIL',
        active: true,
        created_at: new Date(),
      },
      {
        id: TEMPLATE_CATEGORY_IDS.DOCS,
        code: 'DOCS',
        name: 'Documentación API',
        description:
          'Plantillas HTML de acceso a documentación de API con editor de código',
        editor_type: 'HTML_CODE',
        active: true,
        created_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
};
