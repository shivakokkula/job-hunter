const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "../data/tracker.json");
const FOLLOWUP_DAYS = 5;

function loadDB() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify({ seen: [], applied: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// Filter out jobs already seen or applied
function filterNewJobs(jobs) {
  const db = loadDB();
  const seenIds = new Set(db.seen);
  const appliedIds = new Set(db.applied.map((a) => a.id));
  return jobs.filter((j) => !seenIds.has(j.id) && !appliedIds.has(j.id));
}

// Mark jobs as seen (shown in digest)
function markAsSeen(jobs) {
  const db = loadDB();
  const seenSet = new Set(db.seen);
  jobs.forEach((j) => seenSet.add(j.id));
  db.seen = [...seenSet];
  saveDB(db);
}

// Mark a job as applied
function markAsApplied(jobId, jobTitle, company, url) {
  const db = loadDB();
  const already = db.applied.find((a) => a.id === jobId);
  if (!already) {
    db.applied.push({
      id: jobId,
      title: jobTitle,
      company,
      url,
      appliedAt: new Date().toISOString(),
      status: "applied",
      followedUp: false,
    });
    saveDB(db);
    console.log(`✅ Marked as applied: ${jobTitle} @ ${company}`);
  }
}

// Update status of an application
function updateStatus(jobId, status) {
  const db = loadDB();
  const job = db.applied.find((a) => a.id === jobId);
  if (job) {
    job.status = status;
    job.updatedAt = new Date().toISOString();
    saveDB(db);
  }
}

// Get jobs needing follow-up
function getFollowUps() {
  const db = loadDB();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - FOLLOWUP_DAYS);
  return db.applied.filter((a) => {
    return (
      a.status === "applied" &&
      !a.followedUp &&
      new Date(a.appliedAt) < cutoff
    );
  });
}

// Mark as followed up
function markFollowedUp(jobId) {
  const db = loadDB();
  const job = db.applied.find((a) => a.id === jobId);
  if (job) {
    job.followedUp = true;
    job.followedUpAt = new Date().toISOString();
    saveDB(db);
  }
}

// Print full tracker stats
function printStats() {
  const db = loadDB();
  const byStatus = {};
  db.applied.forEach((a) => {
    byStatus[a.status] = (byStatus[a.status] || 0) + 1;
  });
  console.log("\n📊 Application Tracker Stats:");
  console.log(`   Total seen:    ${db.seen.length}`);
  console.log(`   Total applied: ${db.applied.length}`);
  Object.entries(byStatus).forEach(([s, c]) => {
    console.log(`   ${s}: ${c}`);
  });
  const followUps = getFollowUps();
  if (followUps.length > 0) {
    console.log(`\n⏰ Follow-ups needed (${followUps.length}):`);
    followUps.forEach((f) => console.log(`   - ${f.title} @ ${f.company} → ${f.url}`));
  }
}

module.exports = {
  filterNewJobs,
  markAsSeen,
  markAsApplied,
  updateStatus,
  getFollowUps,
  markFollowedUp,
  printStats,
};
