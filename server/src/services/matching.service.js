const {
  Job,
  JobSkill,
  UserSkill,
  Company,
} = require("../models");
const settingsService = require("./settings.service");
const { PUBLIC_COMPANY_ATTRIBUTES, openJobWhere, redactHiddenSalary } = require("../utils/jobVisibility");

const normalizeSkill = (skill) => {
  return skill
    .trim()
    .toLowerCase();
};

const calculateSkillMatch = (
  userSkills,
  jobSkills
) => {
  if (!jobSkills.length) {
    return 0;
  }

  const userSkillSet = new Set(
    userSkills.map((skill) =>
      normalizeSkill(skill.skill_name)
    )
  );

  const matchedSkills =
    jobSkills.filter((skill) =>
      userSkillSet.has(
        normalizeSkill(skill.skill_name)
      )
    );

  const percentage =
    (matchedSkills.length /
      jobSkills.length) *
    100;

  return Math.round(percentage);
};

const getRecommendedJobs = async (
  userId
) => {
  const userSkills =
    await UserSkill.findAll({
      where: {
        user_id: userId,
      },
    });

  const { jobAutoExpireDays } = await settingsService.getSettings();

  const jobs =
    await Job.findAll({
      where: openJobWhere(jobAutoExpireDays),

      include: [
        {
          model: JobSkill,
          as: "skills",
        },
        {
          model: Company,
          attributes: PUBLIC_COMPANY_ATTRIBUTES,
          where: { status: "ACTIVE" },
        },
      ],
    });

  const recommendations =
    jobs
      .map((job) => {
        const matchPercentage =
          calculateSkillMatch(
            userSkills,
            job.skills
          );

        return {
          job: redactHiddenSalary(job),
          match_percentage:
            matchPercentage,
        };
      })
      .filter(
        (item) =>
          item.match_percentage > 0
      )
      .sort(
        (a, b) =>
          b.match_percentage -
          a.match_percentage
      );

  return recommendations;
};

module.exports = {
  calculateSkillMatch,
  getRecommendedJobs,
};