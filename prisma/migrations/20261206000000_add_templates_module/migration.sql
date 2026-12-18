-- CreateTable
CREATE TABLE "ctl_category_templates" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "editor_type" VARCHAR(30) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0),
    "deleted_at" TIMESTAMP(0),

    CONSTRAINT "ctl_category_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mnt_templates" (
    "id" UUID NOT NULL,
    "id_category" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(255),
    "subject" VARCHAR(255),
    "html_content" TEXT,
    "design_json" JSONB,
    "required_variables" JSONB NOT NULL DEFAULT '[]',
    "optional_variables" JSONB NOT NULL DEFAULT '[]',
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_customized" BOOLEAN NOT NULL DEFAULT false,
    "current_version" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0),
    "deleted_at" TIMESTAMP(0),

    CONSTRAINT "mnt_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mnt_template_versions" (
    "id" UUID NOT NULL,
    "id_template" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "subject" VARCHAR(255),
    "html_content" TEXT NOT NULL,
    "design_json" JSONB,
    "change_note" VARCHAR(255),
    "created_by" UUID,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mnt_template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ctl_category_templates_code_key" ON "ctl_category_templates"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ctl_category_templates_name_key" ON "ctl_category_templates"("name");

-- CreateIndex
CREATE INDEX "ctl_category_templates_active_idx" ON "ctl_category_templates"("active");

-- CreateIndex
CREATE UNIQUE INDEX "mnt_templates_code_key" ON "mnt_templates"("code");

-- CreateIndex
CREATE INDEX "mnt_templates_id_category_idx" ON "mnt_templates"("id_category");

-- CreateIndex
CREATE INDEX "mnt_templates_active_idx" ON "mnt_templates"("active");

-- CreateIndex
CREATE INDEX "mnt_templates_is_system_idx" ON "mnt_templates"("is_system");

-- CreateIndex
CREATE UNIQUE INDEX "mnt_template_versions_template_version_unique" ON "mnt_template_versions"("id_template", "version_number");

-- CreateIndex
CREATE INDEX "mnt_template_versions_id_template_idx" ON "mnt_template_versions"("id_template");

-- CreateIndex
CREATE INDEX "mnt_template_versions_created_by_idx" ON "mnt_template_versions"("created_by");

-- AddForeignKey
ALTER TABLE "mnt_templates" ADD CONSTRAINT "mnt_templates_id_category_foreign" FOREIGN KEY ("id_category") REFERENCES "ctl_category_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "mnt_template_versions" ADD CONSTRAINT "mnt_template_versions_id_template_foreign" FOREIGN KEY ("id_template") REFERENCES "mnt_templates"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "mnt_template_versions" ADD CONSTRAINT "mnt_template_versions_created_by_foreign" FOREIGN KEY ("created_by") REFERENCES "mnt_user"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
