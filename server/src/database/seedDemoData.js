// Local, fictional demo data. Existing records are never deleted or overwritten.
require('dotenv').config({ path: require('path').join(__dirname, '../../.env'), quiet: true });
const { createHash } = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const M = require('../models');

const PASSWORD = process.env.SEED_DEMO_PASSWORD || 'NectarDemo!2026';
const DAY = 86400000;
// Anchor dates to the current day in Cambodia, including when run on another OS timezone.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const date = (offset, time = '09:00') => new Date(new Date(`${today}T${time}:00+07:00`).getTime() + offset * DAY);
const day = offset => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date(offset));
const id = key => {
  const hex = createHash('sha256').update(`nectar-fictional-demo-v1:${key}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

// Each company has its own owner, employee, department, position and recruitment story.
const stories = [
  ['Mekong Digital Studio', 'Software & Digital Products', 'Phnom Penh', 'Engineering', 'Frontend Engineer', 'React', 'Software Development', 'Sokha', 'Chan', 'Dara', 'Sok', 'Royal University of Phnom Penh', 'Computer Science', 900, 1500, 'Build accessible React interfaces for Cambodian small businesses.', 'HIRED'],
  ['Lotus Creative House', 'Design & Marketing', 'Phnom Penh', 'Creative', 'Brand Designer', 'Adobe Illustrator', 'Design & Creative', 'Sreypov', 'Lim', 'Sophea', 'Chea', 'Royal University of Fine Arts', 'Visual Communication', 650, 1100, 'Develop thoughtful visual identities, packaging, and campaign artwork for local brands.', 'OFFERED'],
  ['Tonle Accounting Partners', 'Accounting & Advisory', 'Phnom Penh', 'Finance', 'Senior Accountant', 'Financial Reporting', 'Finance & Accounting', 'Vannak', 'Heng', 'Rachana', 'Mao', 'National University of Management', 'Accounting', 800, 1400, 'Support growing businesses with monthly accounts, financial reporting, and tax preparation.', 'INTERVIEW'],
  ['Palm Grove Hospitality', 'Hospitality & Tourism', 'Siem Reap', 'Guest Services', 'Guest Relations Supervisor', 'Guest Relations', 'Customer Support & Success', 'Bopha', 'Keo', 'Piseth', 'Kim', 'University of South-East Asia', 'Hospitality Management', 500, 850, 'Lead welcoming guest experiences and coordinate front desk operations at a boutique hotel.', 'HIRED'],
  ['Angkor Harvest Foods', 'Food & Agriculture', 'Battambang', 'Commercial', 'Sales Executive', 'Account Management', 'Sales & Business Development', 'Sovann', 'Phan', 'Chenda', 'Long', 'National University of Battambang', 'Business Administration', 550, 950, 'Build partnerships with retailers and bring responsibly sourced Cambodian produce to market.', 'SHORTLISTED'],
  ['Bamboo People Advisory', 'Human Resources', 'Phnom Penh', 'People Operations', 'Talent Acquisition Specialist', 'Recruitment', 'Human Resources & Talent', 'Sreymom', 'Ouk', 'Visal', 'Touch', 'Royal University of Law and Economics', 'Human Resource Management', 700, 1200, 'Help local teams hire well through thoughtful interviews and a clear candidate experience.', 'HIRED'],
  ['Coastal Route Logistics', 'Transport & Logistics', 'Sihanoukville', 'Operations', 'Logistics Coordinator', 'Supply Chain Planning', 'Logistics & Operations', 'Rithy', 'Chhun', 'Nary', 'Seng', 'National University of Management', 'Logistics Management', 600, 1000, 'Coordinate delivery schedules, warehouse handovers, and reliable updates for customers.', 'REJECTED'],
  ['Saffron Market Collective', 'Retail & E-commerce', 'Phnom Penh', 'Marketing', 'Digital Marketing Specialist', 'Content Strategy', 'Marketing & Growth', 'Kanika', 'Meas', 'Sreynich', 'Ly', 'Pannasastra University of Cambodia', 'Marketing', 650, 1100, 'Plan useful social content and measure campaigns for a marketplace of independent makers.', 'INTERVIEW'],
  ['Green Canopy Engineering', 'Renewable Energy', 'Kampot', 'Project Delivery', 'Project Coordinator', 'Project Planning', 'Product & Project Management', 'Sambath', 'Prak', 'Bunthoeun', 'Yin', 'Institute of Technology of Cambodia', 'Industrial Engineering', 750, 1300, 'Coordinate solar installation projects with engineers, suppliers, and community partners.', 'HIRED'],
  ['Jasmine Learning Centre', 'Education & Training', 'Siem Reap', 'Academic Programs', 'English Language Instructor', 'Lesson Planning', 'Education & Training', 'Malin', 'Ros', 'Sreyneang', 'Hun', 'Royal University of Phnom Penh', 'English Education', 500, 900, 'Deliver practical English lessons that help young adults build confidence at work.', 'OFFERED'],
];

async function main() {
  if (process.env.NODE_ENV !== 'development' || !['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST)) {
    throw new Error('Demo seeding requires NODE_ENV=development and a local database host.');
  }
  await db.authenticate();
  const password_hash = await bcrypt.hash(PASSWORD, 12);
  const before = {};
  for (const [name, model] of Object.entries(M)) before[name] = await model.count();

  await db.transaction(async transaction => {
    const put = async (name, key, values) => {
      const [row] = await M[name].findOrCreate({ where: { id: id(`${name}:${key}`) }, defaults: values, transaction });
      return row;
    };
    const roles = Object.fromEntries((await M.Role.findAll({ transaction })).map(role => [role.name, role]));
    for (const name of ['ADMIN', 'EMPLOYER', 'EMPLOYEE', 'JOB_SEEKER', 'HR']) {
      if (!roles[name]) throw new Error(`Missing role ${name}; start the development server first.`);
    }
    const grant = (user, role) => M.UserRole.findOrCreate({ where: { user_id: user.id, role_id: roles[role].id }, transaction });
    const admin = await put('User', 'admin', { first_name: 'Sothea', last_name: 'Nhem', email: 'sothea.nhem@nectar.example', password_hash, status: 'ACTIVE', email_notifications_enabled: false });
    await grant(admin, 'ADMIN');

    for (const [i, story] of stories.entries()) {
      const [name, industry, city, departmentName, title, skill, categoryName, ownerFirst, ownerLast, first, last, institution, field, min, max, description, stage] = story;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const email = `${first}.${last}@nectar.example`.toLowerCase();
      const owner = await put('User', `${slug}:owner`, { first_name: ownerFirst, last_name: ownerLast, email: `${ownerFirst}.${ownerLast}@nectar.example`.toLowerCase(), password_hash, status: 'ACTIVE', email_notifications_enabled: false });
      const employee = await put('User', `${slug}:employee`, { first_name: first, last_name: last, email, password_hash, status: 'ACTIVE', email_notifications_enabled: false });
      await grant(owner, 'EMPLOYER');
      await grant(employee, 'EMPLOYEE');
      await grant(employee, 'JOB_SEEKER');
      const company = await put('Company', slug, { owner_id: owner.id, name, description: `${name} is a locally focused ${industry.toLowerCase()} team based in ${city}. We value thoughtful work, professional growth, and lasting community relationships.`, industry, city, country: 'Cambodia', company_size: i % 3 === 0 ? '51-200' : '11-50', website: `https://${slug}.example`, email: `careers@${slug}.example`, address: `${city} business district`, status: 'ACTIVE', contact_person_name: `${ownerFirst} ${ownerLast}`, contact_person_position: 'People & Operations Manager' });
      await put('CompanyUserRole', slug, { user_id: owner.id, company_id: company.id, role_id: roles.HR.id, created_by: owner.id });
      const [category] = await M.Category.findOrCreate({ where: { name: categoryName }, defaults: { slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-'), description: `Career opportunities in ${categoryName.toLowerCase()}.`, icon: 'Briefcase' }, transaction });
      const department = await put('Department', slug, { company_id: company.id, name: departmentName, description: `The ${departmentName.toLowerCase()} team at ${name}.` });
      const position = await put('Position', slug, { company_id: company.id, department_id: department.id, title, description });
      const schedule = await put('WorkSchedule', slug, { company_id: company.id, name: 'Standard weekday schedule', description: 'Monday to Friday, 09:00–17:00.', start_time: '09:00', end_time: '17:00', grace_period_minutes: 15, expected_hours: 8 });
      const coordinates = { 'Phnom Penh': [11.5564, 104.9282], 'Siem Reap': [13.3633, 103.8564], Battambang: [13.0957, 103.2022], Sihanoukville: [10.6253, 103.5234], Kampot: [10.6104, 104.1815] };
      const [latitude, longitude] = coordinates[city];
      const location = await put('CompanyLocation', slug, { company_id: company.id, name: `${city} office`, address: `${city} business district`, latitude, longitude, radius_meters: 150 });
      const employment = await put('EmploymentRecord', slug, { user_id: employee.id, company_id: company.id, department_id: department.id, position_id: position.id, work_schedule_id: schedule.id, location_id: location.id, start_date: day(-180), employment_type: 'FULL_TIME', status: 'ACTIVE' });
      await put('EmployeeProfile', slug, { user_id: employee.id, department: departmentName, joined_date: date(-180) });
      const bio = `${title} based in ${city}, with practical experience in ${skill.toLowerCase()}. I enjoy collaborative teams and work that makes daily life easier for customers.`;
      await put('UserProfile', slug, { user_id: employee.id, professional_title: title, bio, city, country: 'Cambodia' });
      await put('UserSkill', slug, { user_id: employee.id, skill_name: skill, level: 'ADVANCED' });
      const education = await put('Education', slug, { user_id: employee.id, institution, degree: "Bachelor's degree", field_of_study: field, start_date: '2018-10-01', end_date: '2022-07-15', description: `Completed coursework and a practical final project in ${field.toLowerCase()}.` });
      await put('Experience', slug, { user_id: employee.id, company_name: name, position: title, employment_type: 'FULL_TIME', location: `${city}, Cambodia`, start_date: day(-180), is_current: true, description });
      const job = await put('Job', slug, { company_id: company.id, category_id: category.id, title, department: departmentName, description: `${description}\n\nYou will join a supportive team with clear goals, regular feedback, and opportunities to learn.`, requirements: `Relevant education or equivalent practical experience. Confident use of ${skill}. Strong communication in Khmer and working English.`, responsibilities: `${description}\nCollaborate with colleagues and share clear weekly progress updates.`, employment_type: 'FULL_TIME', workplace_type: i === 0 || i === 1 ? 'HYBRID' : 'ON_SITE', experience_level: 'MID', salary_min: min, salary_max: max, salary_currency: 'USD', pay_period: 'MONTHLY', location: `${city}, Cambodia`, benefits: ['Paid annual leave', 'Professional development', 'Team wellbeing activities'], vacancy_count: 2, application_requirements: { req_cv: false, req_cover_letter: false }, application_deadline: date(45), status: 'PUBLISHED', createdAt: date(-240) });
      await put('JobSkill', slug, { job_id: job.id, skill_name: skill, is_required: true });
      // Hired applicants joined through this role; other employees are pursuing an internal opening.
      const applied = stage === 'HIRED' ? -210 : -12;
      const changed = stage === 'HIRED' ? -180 : -3;
      const application = await put('Application', slug, { user_id: employee.id, job_id: job.id, status: stage, cover_letter: `Dear ${name} team, I would like to apply for the ${title} opening. My experience with ${skill.toLowerCase()} and interest in ${industry.toLowerCase()} would help me contribute to your team. Thank you for considering my application.`, candidate_snapshot: { name: `${first} ${last}`, email, bio, location: `${city}, Cambodia`, skills: [skill], education: [{ institution, degree: education.degree, field_of_study: field }], experience: stage === 'HIRED' ? [] : [{ company: name, position: title, start_date: day(-180), description }] }, custom_data: { expected_salary: Math.round((min + max) / 2), years_of_experience: 3 }, timeline: [{ stage: 'APPLIED', changed_at: date(applied).toISOString(), changed_by: employee.id, notes: 'Application submitted.' }, { stage: stage === 'INTERVIEW' ? 'INTERVIEWING' : stage, changed_at: date(changed).toISOString(), changed_by: owner.id, notes: stage === 'HIRED' ? 'Offer accepted and onboarding completed.' : 'Recruitment team updated the application.' }], rejection_reason: stage === 'REJECTED' ? 'This opening requires more experience coordinating cross-border shipments. We welcome a future application.' : null, createdAt: date(applied), updatedAt: date(changed) });
      await put('Interview', slug, { application_id: application.id, created_by: owner.id, scheduled_at: date(stage === 'HIRED' ? -195 : stage === 'INTERVIEW' || stage === 'SHORTLISTED' ? 3 + i : -5, '10:00'), duration_minutes: 45, interview_type: 'IN_PERSON', location: `${name}, ${city} office`, notes: `Discuss practical experience in ${skill.toLowerCase()}, team collaboration, and expectations for the ${title.toLowerCase()} role.`, status: ['INTERVIEW', 'SHORTLISTED'].includes(stage) ? 'SCHEDULED' : 'COMPLETED' });
      await put('SavedJob', slug, { user_id: employee.id, job_id: job.id });
      await put('Message', slug, { application_id: application.id, sender_id: owner.id, recipient_id: employee.id, content: stage === 'HIRED' ? `Hi ${first}, welcome to ${name}! We are looking forward to working with you. Your team will share the onboarding plan before your first day.` : stage === 'REJECTED' ? `Hi ${first}, thank you for taking the time to meet us. We have shared feedback on your application and appreciate your interest in the role.` : `Hi ${first}, thank you for your interest in the ${title} role. Please review the latest application update and let us know if you have any questions.`, read_at: i % 2 ? null : date(-1), createdAt: date(changed) });
      const leaveType = await put('LeaveType', slug, { company_id: company.id, name: 'Annual Leave', description: 'Paid time off for rest and personal commitments.', default_days: 18, is_paid: true });
      const leaveStatus = ['APPROVED', 'PENDING', 'REJECTED', 'APPROVED', 'CANCELLED'][i % 5];
      await put('LeaveRequest', slug, { user_id: employee.id, company_id: company.id, leave_type_id: leaveType.id, start_date: day(10 + i), end_date: day(11 + i), reason: ['Visiting family in my home province.', 'Taking a short break after completing our quarterly project.', 'Attending a family wedding.', 'Personal appointments and time with family.', 'A planned weekend trip with an extra day of rest.'][i % 5], status: leaveStatus, reviewed_by: ['APPROVED', 'REJECTED'].includes(leaveStatus) ? owner.id : null, reviewed_at: ['APPROVED', 'REJECTED'].includes(leaveStatus) ? date(-1) : null, review_note: leaveStatus === 'APPROVED' ? 'Approved. Please share handover notes before your leave.' : leaveStatus === 'REJECTED' ? 'Please discuss alternative dates so the team has enough coverage.' : null });
      const missingCheckout = i % 3 === 0;
      const attendance = await put('Attendance', slug, { user_id: employee.id, company_id: company.id, employment_record_id: employment.id, work_schedule_id: schedule.id, location_id: location.id, check_in_time: date(-2, '09:00'), check_out_time: missingCheckout ? null : date(-2, '17:00'), check_in_lat: latitude, check_in_long: longitude, check_out_lat: missingCheckout ? null : latitude, check_out_long: missingCheckout ? null : longitude, actual_hours: missingCheckout ? null : 8, completion_percentage: missingCheckout ? null : 100, status: missingCheckout ? 'IN_PROGRESS' : 'COMPLETED' });
      await put('AttendanceCorrectionRequest', slug, { attendance_id: attendance.id, user_id: employee.id, company_id: company.id, employment_record_id: employment.id, work_schedule_id: schedule.id, correction_type: missingCheckout ? 'MISSING_CHECK_OUT' : 'INCORRECT_TIMES', original_check_in_time: attendance.check_in_time, original_check_out_time: attendance.check_out_time, requested_check_in_time: date(-2, '09:00'), requested_check_out_time: date(-2, '17:15'), reason: missingCheckout ? 'My phone battery ran out before I could check out. I left the office at 17:15 after finishing the handover.' : 'The recorded checkout missed the final fifteen minutes spent completing the team handover. Please review the requested time.', status: 'PENDING' });
      await put('ShiftAssignment', slug, { company_id: company.id, employment_record_id: employment.id, user_id: employee.id, work_schedule_id: schedule.id, shift_date: day(2), notes: 'Regular office shift. Start with the morning team check-in.' });
      await put('Notification', slug, { user_id: employee.id, type: 'APPLICATION_STATUS_CHANGED', title: stage === 'HIRED' ? 'Welcome to your new team' : 'Your application has an update', message: `${name} updated your application for ${title}.`, link: '/job-seeker/applications', is_read: i % 2 === 0, read_at: i % 2 === 0 ? date(-1) : null, metadata: { application_id: application.id, status: stage }, createdAt: date(changed) });
      await put('AuditLog', slug, { company_id: company.id, actor_user_id: owner.id, action: 'APPLICATION_STATUS_CHANGED', entity_type: 'Application', entity_id: application.id, description: `${ownerFirst} ${ownerLast} updated the ${title} application to ${stage.toLowerCase()}.`, metadata: { demo: true, status: stage }, createdAt: date(changed) });
      await put('ModerationReport', slug, { reporter_id: employee.id, entity_type: 'JOB', entity_id: job.id, reason: ['Please clarify whether the salary range is monthly or annual.', 'The listing could be clearer about which days require office attendance.', 'Please confirm whether equivalent practical experience is accepted.', 'The office location description needs more detail for interview visitors.', 'Please clarify the responsibilities shared with other team members.'][i % 5], status: i % 3 === 0 ? 'INVESTIGATING' : 'RESOLVED', investigation_notes: i % 3 === 0 ? 'The moderation team has asked the employer to clarify the listing.' : 'The employer clarified the listing and the updated details were reviewed.', action_taken: i % 3 === 0 ? null : 'Listing clarified', resolved_by: i % 3 === 0 ? null : admin.id });
    }
  });

  console.log('Demo seed complete (existing records preserved).');
  for (const [name, model] of Object.entries(M)) {
    const total = await model.count();
    console.log(`${model.tableName}: ${total} total (+${total - before[name]})`);
  }
  console.log('Demo accounts: sothea.nhem@nectar.example (admin), sokha.chan@nectar.example (employer), dara.sok@nectar.example (employee/job seeker).');
  console.log('New demo accounts use SEED_DEMO_PASSWORD or the documented local demo password. Existing passwords are unchanged.');
}

main().catch(error => { console.error('Demo seed failed:', error.message); process.exitCode = 1; }).finally(() => db.close());
