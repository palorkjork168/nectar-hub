const {
  User,
  Role,
  Company,
  Job,
  Application,
  Interview,
} = require("../models");
const sequelize = require("../config/database");
const { Op } = require("sequelize");
const settingsService = require("./settings.service");
const { openJobWhere } = require("../utils/jobVisibility");

/**
 * Standardize and sanitize date range query parameters.
 * Defaults to the last `defaultDays` (default: 30 days) ending at 23:59:59.999 UTC today.
 */
function parseDateRange(queryFrom, queryTo, defaultDays = 30) {
  let toDate = queryTo ? new Date(queryTo) : new Date();
  if (isNaN(toDate.getTime())) toDate = new Date();
  toDate.setUTCHours(23, 59, 59, 999);

  let fromDate;
  if (queryFrom) {
    fromDate = new Date(queryFrom);
    if (isNaN(fromDate.getTime())) {
      fromDate = new Date(toDate.getTime() - defaultDays * 24 * 60 * 60 * 1000);
      fromDate.setUTCHours(0, 0, 0, 0);
    } else {
      fromDate.setUTCHours(0, 0, 0, 0);
    }
  } else {
    fromDate = new Date(toDate.getTime() - defaultDays * 24 * 60 * 60 * 1000);
    fromDate.setUTCHours(0, 0, 0, 0);
  }

  if (fromDate > toDate) {
    fromDate = new Date(toDate.getTime() - defaultDays * 24 * 60 * 60 * 1000);
    fromDate.setUTCHours(0, 0, 0, 0);
  }

  return {
    fromDate,
    toDate,
    fromStr: fromDate.toISOString().split("T")[0],
    toStr: toDate.toISOString().split("T")[0],
  };
}

class AnalyticsService {
  /**
   * ==========================================
   * 1. ADMIN PLATFORM-WIDE ANALYTICS
   * ==========================================
   */
  async getAdminPlatformOverview(queryFrom, queryTo) {
    const { fromDate, toDate, fromStr, toStr } = parseDateRange(queryFrom, queryTo, 30);
    const { jobAutoExpireDays } = await settingsService.getSettings();
    const dateRangeFilter = { [Op.between]: [fromDate, toDate] };

    // Headline Totals (Promise.all for optimal query concurrency)
    const [
      totalUsers,
      newUsersInPeriod,
      totalCompanies,
      newCompaniesInPeriod,
      totalJobs,
      publishedJobs,
      newJobsInPeriod,
      totalApplications,
      applicationsInPeriod,
      totalInterviews,
      interviewsInPeriod,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { created_at: dateRangeFilter } }),
      Company.count(),
      Company.count({ where: { created_at: dateRangeFilter } }),
      Job.count(),
      Job.count({ where: openJobWhere(jobAutoExpireDays) }),
      Job.count({ where: { created_at: dateRangeFilter } }),
      Application.count(),
      Application.count({ where: { created_at: dateRangeFilter } }),
      Interview.count(),
      Interview.count({ where: { created_at: dateRangeFilter } }),
    ]);

    // System Distributions
    // 1. Users by Role
    const usersByRoleRaw = await sequelize.query(
      `SELECT r.name as role_name, COUNT(ur.user_id)::int as count
       FROM roles r
       LEFT JOIN user_roles ur ON r.id = ur.role_id
       GROUP BY r.id, r.name
       ORDER BY count DESC`,
      { type: sequelize.QueryTypes.SELECT }
    );

    // 2. Jobs by Status
    const jobsByStatusRaw = await Job.findAll({
      attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      group: ["status"],
      raw: true,
    });

    // 3. Applications by Status
    const applicationsByStatusRaw = await Application.findAll({
      attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      group: ["status"],
      raw: true,
    });

    // Time-Series Trends within Range (daily grouping)
    const [userTrendRaw, appTrendRaw, jobTrendRaw] = await Promise.all([
      sequelize.query(
        `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as date, COUNT(*)::int as count
         FROM users
         WHERE created_at BETWEEN :fromDate AND :toDate
         GROUP BY date_trunc('day', created_at)
         ORDER BY date ASC`,
        {
          replacements: { fromDate, toDate },
          type: sequelize.QueryTypes.SELECT,
        }
      ),
      sequelize.query(
        `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as date, COUNT(*)::int as count
         FROM applications
         WHERE created_at BETWEEN :fromDate AND :toDate
         GROUP BY date_trunc('day', created_at)
         ORDER BY date ASC`,
        {
          replacements: { fromDate, toDate },
          type: sequelize.QueryTypes.SELECT,
        }
      ),
      sequelize.query(
        `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as date, COUNT(*)::int as count
         FROM jobs
         WHERE created_at BETWEEN :fromDate AND :toDate
         GROUP BY date_trunc('day', created_at)
         ORDER BY date ASC`,
        {
          replacements: { fromDate, toDate },
          type: sequelize.QueryTypes.SELECT,
        }
      ),
    ]);

    return {
      range: {
        from: fromStr,
        to: toStr,
      },
      overview: {
        totalUsers,
        newUsersInPeriod,
        totalCompanies,
        newCompaniesInPeriod,
        totalJobs,
        publishedJobs,
        newJobsInPeriod,
        totalApplications,
        applicationsInPeriod,
        totalInterviews,
        interviewsInPeriod,
      },
      distributions: {
        usersByRole: usersByRoleRaw.map((r) => ({ role: r.role_name, count: Number(r.count) })),
        jobsByStatus: jobsByStatusRaw.map((j) => ({ status: j.status, count: Number(j.count) })),
        applicationsByStatus: applicationsByStatusRaw.map((a) => ({ status: a.status, count: Number(a.count) })),
      },
      trends: {
        userRegistrations: userTrendRaw,
        applicationsSubmitted: appTrendRaw,
        jobsCreated: jobTrendRaw,
      },
    };
  }

  /**
   * ==========================================
   * 2. EMPLOYER COMPANY ANALYTICS
   * ==========================================
   */
  async getCompanyOverview(companyId, queryFrom, queryTo) {
    const company = await Company.findByPk(companyId);
    if (!company) {
      const err = new Error("Company not found");
      err.statusCode = 404;
      throw err;
    }

    const { fromDate, toDate, fromStr, toStr } = parseDateRange(queryFrom, queryTo, 30);
    const { jobAutoExpireDays } = await settingsService.getSettings();
    const dateRangeFilter = { [Op.between]: [fromDate, toDate] };

    // 1. Company Overview Counts
    const [
      jobsTotal,
      jobsPublished,
    ] = await Promise.all([
      Job.count({ where: { company_id: companyId } }),
      Job.count({ where: { ...openJobWhere(jobAutoExpireDays), company_id: companyId } }),
    ]);

    // Fetch all jobs for company
    const companyJobs = await Job.findAll({
      where: { company_id: companyId },
      attributes: ["id", "title", "status", "created_at"],
    });
    const jobIds = companyJobs.map((j) => j.id);

    // 2. Recruitment Funnel and Job Application Aggregates
    let funnel = {
      applications: 0,
      reviewing: 0,
      interview: 0,
      accepted: 0,
      hired: 0,
      conversionRates: {
        applicationToReviewRate: null,
        reviewToInterviewRate: null,
        interviewToAcceptedRate: null,
        acceptedToHireRate: null,
        overallConversionRate: null,
      },
    };

    let jobsPerformance = [];
    let interviewsTotal = 0;
    let applicationsTotal = 0;
    let hiresTotal = 0;

    if (jobIds.length > 0) {
      // Find applications submitted within date range for company jobs
      const applications = await Application.findAll({
        where: {
          job_id: { [Op.in]: jobIds },
          created_at: dateRangeFilter,
        },
        attributes: ["id", "job_id", "user_id", "status", "created_at"],
        include: [
          {
            model: Interview,
            as: "interviews",
            attributes: ["id", "status"],
            required: false,
          },
        ],
      });

      applicationsTotal = applications.length;

      let reviewingCount = 0;
      let interviewCount = 0;
      let acceptedCount = 0;
      let hiredCount = 0;

      // Group by job for table breakdown
      const jobStatsMap = {};
      companyJobs.forEach((j) => {
        jobStatsMap[j.id] = {
          id: j.id,
          title: j.title,
          status: j.status,
          applicationCount: 0,
          interviewCount: 0,
          acceptedCount: 0,
          hireCount: 0,
        };
      });

      applications.forEach((app) => {
        const hasInterview = (app.interviews && app.interviews.length > 0) || app.status === "INTERVIEW";
        // ACCEPTED is the legacy name for HIRED, matching the CSV export below.
        const isHired = ["HIRED", "ACCEPTED"].includes(app.status);
        const isAccepted = isHired || app.status === "OFFERED";
        const isReviewingOrBeyond =
          isAccepted || ["REVIEWING", "SHORTLISTED", "INTERVIEW"].includes(app.status);

        if (isReviewingOrBeyond) reviewingCount++;
        if (hasInterview) interviewCount++;
        if (isAccepted) acceptedCount++;
        if (isHired) hiredCount++;

        if (jobStatsMap[app.job_id]) {
          jobStatsMap[app.job_id].applicationCount++;
          if (hasInterview) jobStatsMap[app.job_id].interviewCount++;
          if (isAccepted) jobStatsMap[app.job_id].acceptedCount++;
          if (isHired) jobStatsMap[app.job_id].hireCount++;
        }
      });

      interviewsTotal = applications.reduce(
        (sum, app) => sum + (app.interviews ? app.interviews.length : 0),
        0
      );
      hiresTotal = hiredCount;

      // Conversion rates (only calculate when denominator > 0)
      const calcRate = (numerator, denominator) =>
        denominator > 0 ? Number(((numerator / denominator) * 100).toFixed(1)) : null;

      funnel = {
        applications: applicationsTotal,
        reviewing: reviewingCount,
        interview: interviewCount,
        accepted: acceptedCount,
        hired: hiredCount,
        conversionRates: {
          applicationToReviewRate: calcRate(reviewingCount, applicationsTotal),
          reviewToInterviewRate: calcRate(interviewCount, reviewingCount),
          interviewToAcceptedRate: calcRate(acceptedCount, interviewCount),
          acceptedToHireRate: calcRate(hiredCount, acceptedCount),
          overallConversionRate: calcRate(hiredCount, applicationsTotal),
        },
      };

      jobsPerformance = Object.values(jobStatsMap).sort(
        (a, b) => b.applicationCount - a.applicationCount
      );
    }

    return {
      company: {
        id: company.id,
        name: company.name,
      },
      range: {
        from: fromStr,
        to: toStr,
      },
      overview: {
        jobsTotal,
        jobsPublished,
        applicationsTotal,
        interviewsTotal,
        hiresTotal,
      },
      funnel,
      topJobs: jobsPerformance.slice(0, 10),
    };
  }

  /**
   * ==========================================
   * 3. EXPORT RECRUITMENT REPORT (AGGREGATED CSV)
   * Strictly aggregated metrics only - no personal candidate data or CVs.
   * ==========================================
   */
  async exportCompanyRecruitment(companyId, query = {}) {
    const company = await Company.findByPk(companyId);
    if (!company) {
      const err = new Error("Company not found");
      err.statusCode = 404;
      throw err;
    }

    const { fromDate, toDate, fromStr, toStr } = parseDateRange(query.from, query.to, 90);

    const jobs = await Job.findAll({
      where: { company_id: companyId },
      include: [
        {
          model: Application,
          attributes: ["id", "status", "created_at"],
          where: {
            created_at: { [Op.between]: [fromDate, toDate] },
          },
          required: false,
        },
      ],
      order: [["created_at", "DESC"]],
    });

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      "Job Title",
      "Department",
      "Workplace Type",
      "Employment Type",
      "Job Status",
      "Date Posted",
      "Total Applications",
      "Reviewing",
      "Shortlisted",
      "Interview Stage",
      "Offered",
      "Hired",
      "Rejected",
      "Conversion Rate (%)",
    ];

    let totalApps = 0;
    let totalHires = 0;

    const rows = jobs.map((job) => {
      const apps = job.Applications || [];
      const total = apps.length;
      totalApps += total;

      const reviewing = apps.filter((a) => a.status === "REVIEWING").length;
      const shortlisted = apps.filter((a) => a.status === "SHORTLISTED").length;
      const interview = apps.filter((a) => a.status === "INTERVIEW").length;
      const offered = apps.filter((a) => a.status === "OFFERED").length;
      const hired = apps.filter((a) => a.status === "HIRED" || a.status === "ACCEPTED").length;
      const rejected = apps.filter((a) => a.status === "REJECTED").length;
      totalHires += hired;

      const conversion = total > 0 ? ((hired / total) * 100).toFixed(1) : "0.0";
      const datePostedStr = job.created_at ? new Date(job.created_at).toISOString().split("T")[0] : "";

      return [
        escapeCsv(job.title),
        escapeCsv(job.department || "General"),
        escapeCsv(job.workplace_type || (job.is_remote ? "REMOTE" : "ONSITE")),
        escapeCsv(job.employment_type),
        escapeCsv(job.status),
        escapeCsv(datePostedStr),
        escapeCsv(total),
        escapeCsv(reviewing),
        escapeCsv(shortlisted),
        escapeCsv(interview),
        escapeCsv(offered),
        escapeCsv(hired),
        escapeCsv(rejected),
        escapeCsv(conversion),
      ].join(",");
    });

    const overallConversion = totalApps > 0 ? ((totalHires / totalApps) * 100).toFixed(1) : "0.0";
    const summaryRow = [
      escapeCsv("TOTAL / AGGREGATE"),
      escapeCsv("-"),
      escapeCsv("-"),
      escapeCsv("-"),
      escapeCsv(`${jobs.length} Jobs`),
      escapeCsv(`${fromStr} to ${toStr}`),
      escapeCsv(totalApps),
      escapeCsv("-"),
      escapeCsv("-"),
      escapeCsv("-"),
      escapeCsv("-"),
      escapeCsv(totalHires),
      escapeCsv("-"),
      escapeCsv(overallConversion),
    ].join(",");

    const csvContent = [headers.join(","), ...rows, "", summaryRow].join("\n");
    const sanitizedCompanyName = company.name.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const filename = `recruitment-report-${sanitizedCompanyName}-${fromStr}-to-${toStr}.csv`;

    return {
      filename,
      csvContent,
      jobCount: jobs.length,
      totalApplications: totalApps,
      totalHires,
    };
  }
}

module.exports = new AnalyticsService();
