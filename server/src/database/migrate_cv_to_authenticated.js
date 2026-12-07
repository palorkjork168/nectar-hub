require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Op } = require("sequelize");
const cloudinary = require("../config/cloudinary");
const { UserProfile, Application } = require("../models");

/**
 * Helper: Retry asynchronous operation with exponential backoff.
 */
async function retryWithBackoff(operation, retries = 3, baseDelayMs = 500) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      // Do not retry client 404s (not found) or 409s (already authenticated)
      if (
        err.message &&
        (err.message.includes("not found") ||
          err.message.includes("already exists") ||
          err.http_code === 404)
      ) {
        throw err;
      }

      if (attempt < retries) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

/**
 * Migration script: Migrates legacy public raw resumes on Cloudinary
 * from type: "upload" (public CDN) to type: "authenticated" (private delivery).
 *
 * Scans both UserProfile (resume_url) and Application (cv_url).
 *
 * @param {Object} [options]
 * @param {boolean} [options.dryRun=false] - When true, simulates scan and generates backup manifest without mutating assets or DB
 * @returns {Promise<Object>} Summary of migration results
 */
async function migrateLegacyResumes(options = {}) {
  const isDryRun =
    Boolean(options.dryRun) || process.argv.includes("--dry-run");
  const timestamp = Date.now();
  const snapshotDir = path.join(__dirname, "snapshots");

  if (!fs.existsSync(snapshotDir)) {
    fs.mkdirSync(snapshotDir, { recursive: true });
  }

  console.log("=== NECTAR HUB: CLOUDINARY CV PRIVACY MIGRATION ===");
  if (isDryRun) {
    console.log(">>> RUNNING IN DRY-RUN MODE (Zero changes will be applied) <<<\n");
  }

  // 1. Scan UserProfile table
  console.log("1. Scanning UserProfile records...");
  const profiles = await UserProfile.findAll({
    where: {
      [Op.or]: [
        { resume_public_id: { [Op.ne]: null } },
        { resume_url: { [Op.ne]: null } },
      ],
    },
    attributes: ["id", "user_id", "resume_url", "resume_public_id"],
  });

  // 2. Scan Application table
  console.log("2. Scanning Application records...");
  const applications = await Application.findAll({
    where: {
      cv_url: { [Op.ne]: null },
    },
    attributes: ["id", "user_id", "job_id", "cv_url"],
  });

  const extractPublicId = (url) => {
    if (!url || typeof url !== "string") return null;
    const match = url.match(/sakol-universe\/resumes\/[^/?#]+/);
    return match ? match[0] : null;
  };

  const profileTargets = profiles
    .map((p) => {
      const publicId = p.resume_public_id || extractPublicId(p.resume_url);
      return {
        type: "UserProfile",
        id: p.id,
        userId: p.user_id,
        url: p.resume_url,
        publicId,
        record: p,
      };
    })
    .filter((item) => item.publicId);

  const applicationTargets = applications
    .map((a) => {
      const publicId = extractPublicId(a.cv_url);
      return {
        type: "Application",
        id: a.id,
        userId: a.user_id,
        jobId: a.job_id,
        url: a.cv_url,
        publicId,
        record: a,
      };
    })
    .filter((item) => item.publicId);

  const allTargets = [...profileTargets, ...applicationTargets];
  console.log(`Found ${profileTargets.length} profile resume records.`);
  console.log(`Found ${applicationTargets.length} application CV records.`);
  console.log(`Total target CV records to evaluate: ${allTargets.length}`);

  // 3. Generate Pre-Migration Backup Manifest
  const backupManifestPath = path.join(
    snapshotDir,
    `cv_migration_backup_${timestamp}.json`
  );
  const backupData = {
    timestamp: new Date().toISOString(),
    isDryRun,
    totalRecords: allTargets.length,
    records: allTargets.map((t) => ({
      type: t.type,
      id: t.id,
      userId: t.userId,
      publicId: t.publicId,
      originalUrl: t.url,
    })),
  };
  fs.writeFileSync(backupManifestPath, JSON.stringify(backupData, null, 2));
  console.log(`✓ Pre-migration backup manifest saved: ${backupManifestPath}\n`);

  let migratedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  const failedRecords = [];

  // Track unique Cloudinary public IDs already converted in this run
  const convertedPublicIds = new Set();

  for (const target of allTargets) {
    const { publicId, type, id, record, url } = target;

    // Check if asset is already converted or in dry run
    if (isDryRun) {
      console.log(`[DRY-RUN] Would evaluate/convert ${type} #${id} (publicId: ${publicId})`);
      migratedCount++;
      continue;
    }

    try {
      if (!convertedPublicIds.has(publicId)) {
        // Convert asset on Cloudinary from 'upload' to 'authenticated' with exponential backoff
        await retryWithBackoff(async () => {
          return await cloudinary.uploader.rename(publicId, publicId, {
            resource_type: "raw",
            type: "upload",
            to_type: "authenticated",
            overwrite: true,
          });
        }, 3, 500);

        convertedPublicIds.add(publicId);
        console.log(`✓ Cloudinary converted to authenticated: ${publicId}`);
      }

      // Update Database URL only after Cloudinary confirmation
      if (type === "UserProfile") {
        const updatedUrl = url ? url.replace("/raw/upload/", "/raw/authenticated/") : url;
        await record.update({
          resume_public_id: publicId,
          resume_url: updatedUrl,
        });
      } else if (type === "Application") {
        const updatedUrl = url ? url.replace("/raw/upload/", "/raw/authenticated/") : url;
        await record.update({
          cv_url: updatedUrl,
        });
      }

      migratedCount++;
    } catch (err) {
      if (
        err.message &&
        (err.message.includes("already exists") ||
          err.message.includes("not found") ||
          err.http_code === 404)
      ) {
        // Already authenticated or deleted asset
        skippedCount++;
        // Still ensure database has resume_public_id populated if found
        if (type === "UserProfile" && !record.resume_public_id) {
          await record.update({ resume_public_id: publicId }).catch(() => {});
        }
      } else {
        console.warn(`! Failed to migrate ${type} #${id} (${publicId}):`, err.message);
        errorCount++;
        failedRecords.push({
          type,
          id,
          publicId,
          error: err.message,
        });
      }
    }
  }

  // 4. Generate Failed Assets Manifest if any failures occurred
  if (failedRecords.length > 0) {
    const failedManifestPath = path.join(
      snapshotDir,
      `cv_migration_failed_${timestamp}.json`
    );
    fs.writeFileSync(
      failedManifestPath,
      JSON.stringify({ timestamp: new Date().toISOString(), failedRecords }, null, 2)
    );
    console.warn(`\n⚠️ Warning: ${failedRecords.length} assets failed. Manifest written to: ${failedManifestPath}`);
  }

  console.log("\n--- Migration Summary ---");
  console.log(`Migrated / Updated in DB: ${migratedCount}`);
  console.log(`Skipped / Already Safe:   ${skippedCount}`);
  console.log(`Errors / Unreachable:      ${errorCount}`);
  console.log(`Backup manifest:           ${backupManifestPath}`);
  console.log("Migration evaluation completed.\n");

  return {
    migratedCount,
    skippedCount,
    errorCount,
    backupManifestPath,
    failedCount: failedRecords.length,
  };
}

module.exports = { migrateLegacyResumes, retryWithBackoff };

if (require.main === module) {
  migrateLegacyResumes()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Migration failed with fatal error:", err);
      process.exit(1);
    });
}
