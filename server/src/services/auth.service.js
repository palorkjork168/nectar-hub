const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { col, fn, where } = require("sequelize");
const { User, Role } = require("../models");
const generateToken = require("../utils/generateToken");
const emailService = require("./email.service");
const settingsService = require("./settings.service");

// Emails are matched without regard to capital letters, preferring an exact match
const findUserByEmail = async (email, options = {}) => {
  const exact = await User.findOne({ ...options, where: { email } });
  return exact || User.findOne({ ...options, where: where(fn("lower", col("User.email")), email.toLowerCase()) });
};

const register = async (userData) => {
  const { registrationOpen } = await settingsService.getSettings();
  if (!registrationOpen) {
    const error = new Error("New registrations are currently closed");
    error.statusCode = 403;
    throw error;
  }

  const { first_name, last_name, password, phone } = userData;
  const email = userData.email.toLowerCase();

  // Check if email already exists
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new Error("Email is already registered");
  }

  // Hash the password
  const password_hash = await bcrypt.hash(password, 12);

  // Create user
  const user = await User.create({
    first_name,
    last_name,
    email,
    password_hash,
    phone: phone || null,
  });

  // assign role
  const jobSeekerRole = await Role.findOne({
    where: {
      name: "JOB_SEEKER",
    },
  });

  await user.addRole(jobSeekerRole);

  // Asynchronous non-blocking welcome email delivery
  emailService
    .sendTemplateEmail("welcome", user.email, {
      name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Member",
      email: user.email,
    })
    .catch((err) => console.error("Welcome email delivery failed:", err.message));

  return user;
};

const login = async (userData) => {
  const { email, password } = userData;

  // Find user by email with roles
  const user = await findUserByEmail(email, {
    include: [
      {
        model: Role,
        through: { attributes: [] },
        attributes: ["id", "name"],
      },
    ],
  });

  // Check if user exists
  if (!user) {
    throw new Error("Invalid email or password");
  }

  // Check user status
  if (user.status !== "ACTIVE") {
    throw new Error("Your account is not active");
  }

  // Compare password
  const isPasswordValid = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  // Generate JWT
  const token = generateToken(user);

  return {
    user,
    token,
  };
};

const changePassword = async (userId, { current_password, new_password }) => {
  const user = await User.findByPk(userId);
  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(
    current_password,
    user.password_hash
  );

  if (!isPasswordValid) {
    const error = new Error("Current password is incorrect");
    error.statusCode = 400;
    throw error;
  }

  const password_hash = await bcrypt.hash(new_password, 12);
  await user.update({ password_hash });
  await user.increment("token_version");

  return { success: true };
};

const RESET_PURPOSE = "password_reset";

// The link carries the user's token version, so using it (or signing out) makes older links useless
const sendPasswordReset = (user) => {
  const token = jwt.sign(
    { sub: user.id, purpose: RESET_PURPOSE, version: user.token_version },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
  return emailService.sendTemplateEmail("passwordReset", user.email, { name: user.first_name, token });
};

const requestPasswordReset = async (email) => {
  const user = await findUserByEmail(email);
  if (user && user.status === "ACTIVE") await sendPasswordReset(user);
};

const resetPassword = async ({ token, password }) => {
  const invalid = () => {
    const error = new Error("This reset link is invalid or has expired. Please request a new one.");
    error.statusCode = 400;
    return error;
  };

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw invalid();
  }
  if (payload.purpose !== RESET_PURPOSE) throw invalid();

  const password_hash = await bcrypt.hash(password, 12);
  // Matching on the version makes the link single-use, even for simultaneous requests
  const [updated] = await User.update(
    { password_hash, token_version: payload.version + 1 },
    { where: { id: payload.sub, token_version: payload.version } }
  );
  if (!updated) throw invalid();
  return payload.sub;
};

module.exports = {
  register,
  login,
  changePassword,
  sendPasswordReset,
  requestPasswordReset,
  resetPassword,
};