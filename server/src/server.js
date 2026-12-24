const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

// Startup Environment Validation
const REQUIRED_ENV_VARS = ["JWT_SECRET"];
const missingEnvs = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
if (missingEnvs.length > 0) {
  console.error(`FATAL CONFIGURATION ERROR: Missing required environment variable(s): ${missingEnvs.join(", ")}`);
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  const secret = process.env.JWT_SECRET;
  if (secret.length < 32 || secret === "your_super_secret_jwt_key_at_least_32_characters_long") {
    console.error("FATAL CONFIGURATION ERROR: JWT_SECRET must be a private random value of at least 32 characters. Generate one with: openssl rand -hex 64");
    process.exit(1);
  }
  if (process.env.EMAIL_PROVIDER !== "smtp") {
    console.warn("WARNING: EMAIL_PROVIDER is not smtp, so password reset, contact and hiring emails will not be delivered.");
  }
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.warn("WARNING: Cloudinary is not configured, so avatar and CV uploads will fail.");
  }
}

const app = require("./app");
const sequelize = require("./config/database");
const seedRoles = require("./database/seedRoles");
const { seedPermissions } = require("./database/seedPermissions");
const { ensureAdminTables } = require("./services/adminInit.service");

require("./models");

const PORT = process.env.PORT || 5001;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

let server;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connected successfully!");

    if (!IS_PRODUCTION) {
      await sequelize.sync();
      console.log("Database models synchronized (development mode).");
    } else {
      console.log("Production mode: Skipping auto-sync. Database schema is managed via migrations.");
    }

    await seedRoles();
    await seedPermissions();
    await ensureAdminTables();

    server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Nectar Hub API running on port ${PORT} [Mode: ${process.env.NODE_ENV || "development"}]`);
    });
  } catch (error) {
    console.error("Unable to start server or connect to database:", error.message);
    process.exit(1);
  }
};

// Graceful Shutdown
const handleShutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Initiating graceful shutdown...`);
  if (server) {
    server.close(async () => {
      console.log("HTTP server closed.");
      try {
        await sequelize.close();
        console.log("Database connection pool closed successfully.");
        process.exit(0);
      } catch (err) {
        console.error("Error closing database connection pool:", err);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => handleShutdown("SIGTERM"));
process.on("SIGINT", () => handleShutdown("SIGINT"));

startServer();