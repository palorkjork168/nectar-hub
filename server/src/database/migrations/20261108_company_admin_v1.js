require("dotenv").config();
const sequelize = require("../../config/database");

async function up() {
  const queryInterface = sequelize.getQueryInterface();

  // 1. Update enum_companies_status to include REJECTED if missing
  try {
    await sequelize.query(`
      ALTER TYPE "enum_companies_status" ADD VALUE IF NOT EXISTS 'REJECTED';
    `);
    console.log("✓ Added 'REJECTED' to enum_companies_status");
  } catch (err) {
    console.log("enum_companies_status update note:", err.message);
  }

  // 2. Add missing columns to companies table
  const [companyCols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'companies';
  `);
  const existingCompCols = companyCols.map(c => c.column_name);

  if (!existingCompCols.includes("business_registration_number")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN business_registration_number VARCHAR(255);`);
    console.log("✓ Added business_registration_number to companies");
  }
  if (!existingCompCols.includes("business_registration_doc_url")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN business_registration_doc_url VARCHAR(255);`);
    console.log("✓ Added business_registration_doc_url to companies");
  }
  if (!existingCompCols.includes("contact_person_name")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN contact_person_name VARCHAR(255);`);
    console.log("✓ Added contact_person_name to companies");
  }
  if (!existingCompCols.includes("contact_person_position")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN contact_person_position VARCHAR(255);`);
    console.log("✓ Added contact_person_position to companies");
  }
  if (!existingCompCols.includes("rejection_reason")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN rejection_reason TEXT;`);
    console.log("✓ Added rejection_reason to companies");
  }
  if (!existingCompCols.includes("resubmitted_at")) {
    await sequelize.query(`ALTER TABLE companies ADD COLUMN resubmitted_at TIMESTAMP WITH TIME ZONE;`);
    console.log("✓ Added resubmitted_at to companies");
  }

  // 3. Add missing columns to jobs table
  const [jobCols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'jobs';
  `);
  const existingJobCols = jobCols.map(c => c.column_name);

  if (!existingJobCols.includes("workplace_type")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN workplace_type VARCHAR(50) DEFAULT 'ON_SITE';`);
    console.log("✓ Added workplace_type to jobs");
  }
  if (!existingJobCols.includes("salary_type")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN salary_type VARCHAR(50) DEFAULT 'RANGE';`);
    console.log("✓ Added salary_type to jobs");
  }
  if (!existingJobCols.includes("pay_period")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN pay_period VARCHAR(50) DEFAULT 'MONTHLY';`);
    console.log("✓ Added pay_period to jobs");
  }
  if (!existingJobCols.includes("is_salary_visible")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN is_salary_visible BOOLEAN DEFAULT true;`);
    console.log("✓ Added is_salary_visible to jobs");
  }
  if (!existingJobCols.includes("vacancy_count")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN vacancy_count INTEGER DEFAULT 1;`);
    console.log("✓ Added vacancy_count to jobs");
  }
  if (!existingJobCols.includes("department")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN department VARCHAR(255);`);
    console.log("✓ Added department to jobs");
  }
  if (!existingJobCols.includes("benefits")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN benefits JSONB DEFAULT '[]'::jsonb;`);
    console.log("✓ Added benefits to jobs");
  }
  if (!existingJobCols.includes("application_requirements")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN application_requirements JSONB DEFAULT '{"req_cv":true,"req_cover_letter":false,"req_expected_salary":false,"req_experience_years":false,"req_education":false,"req_portfolio":false}'::jsonb;`);
    console.log("✓ Added application_requirements to jobs");
  }
  if (!existingJobCols.includes("category_id")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN category_id UUID;`);
    console.log("✓ Added category_id to jobs");
  }
  if (!existingJobCols.includes("deleted_at")) {
    await sequelize.query(`ALTER TABLE jobs ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;`);
    console.log("✓ Added deleted_at to jobs");
  }

  // Update enum_jobs_status to include PAUSED and ARCHIVED if needed
  try {
    await sequelize.query(`ALTER TYPE "enum_jobs_status" ADD VALUE IF NOT EXISTS 'PAUSED';`);
    await sequelize.query(`ALTER TYPE "enum_jobs_status" ADD VALUE IF NOT EXISTS 'ARCHIVED';`);
    console.log("✓ Added 'PAUSED' and 'ARCHIVED' to enum_jobs_status");
  } catch (err) {
    console.log("enum_jobs_status update note:", err.message);
  }

  // 4. Update applications table
  const [appCols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'applications';
  `);
  const existingAppCols = appCols.map(c => c.column_name);

  if (!existingAppCols.includes("timeline")) {
    await sequelize.query(`ALTER TABLE applications ADD COLUMN timeline JSONB DEFAULT '[]'::jsonb;`);
    console.log("✓ Added timeline to applications");
  }
  if (!existingAppCols.includes("rejection_reason")) {
    await sequelize.query(`ALTER TABLE applications ADD COLUMN rejection_reason TEXT;`);
    console.log("✓ Added rejection_reason to applications");
  }
  if (!existingAppCols.includes("candidate_snapshot")) {
    await sequelize.query(`ALTER TABLE applications ADD COLUMN candidate_snapshot JSONB;`);
    console.log("✓ Added candidate_snapshot to applications");
  }
  if (!existingAppCols.includes("custom_data")) {
    await sequelize.query(`ALTER TABLE applications ADD COLUMN custom_data JSONB;`);
    console.log("✓ Added custom_data to applications");
  }

  // Update enum_applications_status to include SHORTLISTED, OFFERED, HIRED
  try {
    await sequelize.query(`ALTER TYPE "enum_applications_status" ADD VALUE IF NOT EXISTS 'SHORTLISTED';`);
    await sequelize.query(`ALTER TYPE "enum_applications_status" ADD VALUE IF NOT EXISTS 'OFFERED';`);
    await sequelize.query(`ALTER TYPE "enum_applications_status" ADD VALUE IF NOT EXISTS 'HIRED';`);
    console.log("✓ Added 'SHORTLISTED', 'OFFERED', 'HIRED' to enum_applications_status");
  } catch (err) {
    console.log("enum_applications_status update note:", err.message);
  }

  // 5. Update interviews table to include candidate response
  const [intCols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'interviews';
  `);
  const existingIntCols = intCols.map(c => c.column_name);

  if (!existingIntCols.includes("decline_reason")) {
    await sequelize.query(`ALTER TABLE interviews ADD COLUMN decline_reason TEXT;`);
    console.log("✓ Added decline_reason to interviews");
  }

  try {
    await sequelize.query(`ALTER TYPE "enum_interviews_status" ADD VALUE IF NOT EXISTS 'ACCEPTED';`);
    await sequelize.query(`ALTER TYPE "enum_interviews_status" ADD VALUE IF NOT EXISTS 'DECLINED';`);
    await sequelize.query(`ALTER TYPE "enum_interviews_status" ADD VALUE IF NOT EXISTS 'RESCHEDULED';`);
    console.log("✓ Updated enum_interviews_status");
  } catch (err) {
    console.log("enum_interviews_status note:", err.message);
  }

  // 6. Create messages table for application-linked messaging
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      read_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await sequelize.query(`CREATE INDEX IF NOT EXISTS idx_messages_application_id ON messages(application_id);`);
  await sequelize.query(`CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);`);
  await sequelize.query(`CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);`);
  console.log("✓ Created messages table");
}

async function down() {
  // 1. Drop messages table
  await sequelize.query(`DROP TABLE IF EXISTS messages CASCADE;`);
  console.log("✓ Dropped messages table");

  // 2. Drop added columns from interviews
  await sequelize.query(`ALTER TABLE interviews DROP COLUMN IF EXISTS decline_reason;`);
  console.log("✓ Dropped decline_reason from interviews");

  // 3. Drop added columns from applications
  await sequelize.query(`
    ALTER TABLE applications
      DROP COLUMN IF EXISTS candidate_snapshot,
      DROP COLUMN IF EXISTS timeline,
      DROP COLUMN IF EXISTS custom_data,
      DROP COLUMN IF EXISTS rejection_reason;
  `);
  console.log("✓ Dropped added columns from applications");

  // 4. Drop added columns from jobs
  await sequelize.query(`
    ALTER TABLE jobs
      DROP COLUMN IF EXISTS workplace_type,
      DROP COLUMN IF EXISTS salary_type,
      DROP COLUMN IF EXISTS pay_period,
      DROP COLUMN IF EXISTS is_salary_visible,
      DROP COLUMN IF EXISTS vacancy_count,
      DROP COLUMN IF EXISTS department,
      DROP COLUMN IF EXISTS benefits,
      DROP COLUMN IF EXISTS application_requirements,
      DROP COLUMN IF EXISTS category_id,
      DROP COLUMN IF EXISTS deleted_at;
  `);
  console.log("✓ Dropped added columns from jobs");

  // 5. Drop added columns from companies
  await sequelize.query(`
    ALTER TABLE companies
      DROP COLUMN IF EXISTS business_registration_number,
      DROP COLUMN IF EXISTS business_registration_doc_url,
      DROP COLUMN IF EXISTS contact_person_name,
      DROP COLUMN IF EXISTS contact_person_position,
      DROP COLUMN IF EXISTS rejection_reason,
      DROP COLUMN IF EXISTS resubmitted_at;
  `);
  console.log("✓ Dropped added columns from companies");
}

module.exports = { up, down };

if (require.main === module) {
  require("dotenv").config();
  up()
    .then(() => {
      console.log("Migration completed successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Migration error:", err);
      process.exit(1);
    });
}
