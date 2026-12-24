const companyService = require("../services/company.service");

const createCompany = async (req, res, next) => {
  try {
    const company = await companyService.createCompany(
      req.user.id,
      req.body,
      req
    );

    res.status(201).json({
      success: true,
      message:
        company.status === "ACTIVE"
          ? "Company registered. You can start posting jobs."
          : "Company registration submitted for Super Admin review!",
      data: {
        company,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMyCompanies = async (req, res, next) => {
  try {
    const companies = await companyService.getMyCompanies(
      req.user
    );

    res.status(200).json({
      success: true,
      data: {
        companies,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateCompany = async (req, res, next) => {
  try {
    const { company, requiresReVerification } = await companyService.updateCompany(
      req.params.id,
      req.user,
      req.body,
      req
    );

    res.status(200).json({
      success: true,
      message: requiresReVerification
        ? "Sensitive details updated. Company has been queued for Super Admin re-verification."
        : "Company updated successfully!",
      data: {
        company,
        requiresReVerification,
      },
    });
  } catch (error) {
    next(error);
  }
};

const resubmitCompany = async (req, res, next) => {
  try {
    const company = await companyService.resubmitCompany(
      req.params.id,
      req.user,
      req.body,
      req
    );

    res.status(200).json({
      success: true,
      message: "Company details corrected and resubmitted for Super Admin approval!",
      data: {
        company,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCompany,
  getMyCompanies,
  updateCompany,
  resubmitCompany,
};
