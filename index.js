require("dotenv").config();
const cron = require("node-cron");
const chalk = require("chalk");

const { scrapeAllJobs } = require("./src/scraper");
const { generateCoverLetters } = require("./src/coverLetter");
const { filterNewJobs, markAsSeen, getFollowUps, printStats } = require("./src/tracker");
const { sendDigest } = require("./src/mailer");
const fs = require("fs");

// ─── Validate env ──────────────────────────────────────────────────────────────
function validateEnv() {
  const required = ["GMAIL_USER", "GMAIL_APP_PASSWORD", "ANTHROPIC_API_KEY"];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(chalk.red(`\n❌ Missing env vars: ${missing.join(", ")}`));
    console.error(chalk.yellow("   Copy .env.example to .env and fill in your values.\n"));
    process.exit(1);
  }
}

// ─── Core pipeline ────────────────────────────────────────────────────────────
async function runPipeline() {
  console.log(chalk.bold.blue("\n🚀 Job Hunter starting...\n"));
  const startTime = Date.now();

  try {
    // 1. Scrape all job boards
    const allJobs = await scrapeAllJobs();

    // 2. Filter out already seen/applied jobs
    const newJobs = filterNewJobs(allJobs);
    console.log(chalk.green(`📋 ${newJobs.length} new jobs (${allJobs.length - newJobs.length} already seen)`));

    if (newJobs.length === 0) {
      console.log(chalk.yellow("No new jobs today. Sending empty digest..."));
    }

    // 3. Take top 15 jobs for cover letter generation (to save API calls)
    const topJobs = newJobs.slice(0, 15);

    // 4. Generate cover letters via Claude API
    let jobsWithLetters = [];
    if (process.env.ANTHROPIC_API_KEY && topJobs.length > 0) {
      jobsWithLetters = await generateCoverLetters(topJobs);
    } else {
      jobsWithLetters = topJobs.map((job) => ({ job, coverLetter: null }));
    }

    // 5. Mark all new jobs as seen
    markAsSeen(newJobs);

    // 6. Get follow-ups due
    const followUps = getFollowUps();

    // 7. Load stats
    const db = JSON.parse(fs.readFileSync("./data/tracker.json", "utf8"));
    const stats = { totalApplied: db.applied.length };

    // 8. Send digest email
    await sendDigest(jobsWithLetters, followUps, stats);

    // 9. Print stats
    printStats();

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(chalk.bold.green(`\n✅ Pipeline complete in ${elapsed}s\n`));
  } catch (err) {
    console.error(chalk.red("\n❌ Pipeline error:"), err.message);
    process.exit(1);
  }
}

// ─── CLI args ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);

if (args.includes("--run-now")) {
  // Run immediately (for testing)
  validateEnv();
  runPipeline();
} else if (args.includes("--stats")) {
  // Just show tracker stats
  printStats();
} else if (args.includes("--schedule")) {
  // Run on cron schedule (every day at 8:30 AM IST)
  validateEnv();
  console.log(chalk.bold.blue("⏰ Job Hunter scheduled — runs daily at 8:30 AM IST"));
  console.log(chalk.gray("   Keep this process running. Use pm2 for production.\n"));

  // Run immediately on start
  runPipeline();

  // Then every day at 8:30 AM
  cron.schedule("30 8 * * *", () => {
    console.log(chalk.blue("\n⏰ Cron triggered — running pipeline..."));
    runPipeline();
  }, {
    timezone: "Asia/Kolkata"
  });
} else {
  console.log(`
${chalk.bold.blue("🎯 Job Hunter Bot")}

${chalk.bold("Usage:")}
  node index.js --run-now      Run the pipeline once right now
  node index.js --schedule     Run on schedule (daily 8:30 AM IST)
  node index.js --stats        Show application tracker stats

${chalk.bold("Setup:")}
  1. Copy .env.example to .env
  2. Fill in your Gmail credentials and Anthropic API key
  3. npm install
  4. node index.js --run-now    (test it)
  5. node index.js --schedule   (run daily)

${chalk.bold("To run in background:")}
  npm install -g pm2
  pm2 start index.js -- --schedule
  pm2 save
`);
}
