const nodemailer = require("nodemailer");

function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

function formatSalary(salary) {
  if (!salary) return "";
  return `<span style="color:#16a34a;font-weight:600;">💰 ${salary}</span>`;
}

function formatTags(tags) {
  if (!tags || !tags.length) return "";
  return tags
    .slice(0, 5)
    .map((t) => `<span style="background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:4px;font-size:12px;margin-right:4px;">${t}</span>`)
    .join("");
}

function buildJobCard(item, index) {
  const { job, coverLetter } = item;
  const letterSection = coverLetter
    ? `
      <div style="margin-top:12px;padding:12px;background:#f8fafc;border-left:3px solid #6366f1;border-radius:0 6px 6px 0;">
        <p style="margin:0 0 6px;font-size:12px;color:#6366f1;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">✍️ Your Cover Letter</p>
        <p style="margin:0;font-size:13px;color:#374151;line-height:1.6;white-space:pre-wrap;">${coverLetter.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
      </div>`
    : "";

  return `
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:20px;margin-bottom:16px;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <div>
        <p style="margin:0;font-size:16px;font-weight:700;color:#1e293b;">${index + 1}. ${job.title}</p>
        <p style="margin:4px 0 0;font-size:14px;color:#64748b;">🏢 ${job.company} &nbsp;|&nbsp; 📍 ${job.location} &nbsp;|&nbsp; 🔗 ${job.source}</p>
      </div>
      <a href="${job.url}" style="background:#4f46e5;color:#fff;text-decoration:none;padding:8px 16px;border-radius:6px;font-size:13px;font-weight:600;white-space:nowrap;">Apply Now →</a>
    </div>
    <div style="margin-top:10px;">
      ${formatSalary(job.salary)}
      <div style="margin-top:8px;">${formatTags(job.tags)}</div>
    </div>
    ${job.description ? `<p style="margin:12px 0 0;font-size:13px;color:#64748b;line-height:1.5;">${job.description.slice(0, 300)}${job.description.length > 300 ? "..." : ""}</p>` : ""}
    ${letterSection}
  </div>`;
}

function buildFollowUpSection(followUps) {
  if (!followUps || !followUps.length) return "";
  const items = followUps
    .map(
      (f) =>
        `<li style="margin-bottom:8px;"><strong>${f.title}</strong> @ ${f.company} — Applied ${new Date(f.appliedAt).toLocaleDateString()} &nbsp; <a href="${f.url}" style="color:#4f46e5;">View Job</a></li>`
    )
    .join("");
  return `
  <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:20px;margin-bottom:24px;">
    <h3 style="margin:0 0 12px;color:#92400e;">⏰ Follow Up on These Applications</h3>
    <ul style="margin:0;padding-left:20px;color:#374151;">${items}</ul>
  </div>`;
}

async function sendDigest(jobsWithLetters, followUps = [], stats = {}) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const jobCards = jobsWithLetters.map((item, i) => buildJobCard(item, i)).join("");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:680px;margin:0 auto;padding:24px 16px;">
    
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:12px;padding:28px;margin-bottom:24px;text-align:center;">
      <h1 style="margin:0;color:#fff;font-size:24px;">🎯 Daily Job Digest</h1>
      <p style="margin:8px 0 0;color:#c7d2fe;font-size:14px;">${today}</p>
    </div>

    <!-- Stats -->
    <div style="display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap;">
      <div style="flex:1;min-width:100px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px;text-align:center;">
        <p style="margin:0;font-size:28px;font-weight:700;color:#4f46e5;">${jobsWithLetters.length}</p>
        <p style="margin:4px 0 0;font-size:12px;color:#64748b;">New Jobs Today</p>
      </div>
      <div style="flex:1;min-width:100px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px;text-align:center;">
        <p style="margin:0;font-size:28px;font-weight:700;color:#16a34a;">${stats.totalApplied || 0}</p>
        <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Total Applied</p>
      </div>
      <div style="flex:1;min-width:100px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px;text-align:center;">
        <p style="margin:0;font-size:28px;font-weight:700;color:#f59e0b;">${followUps.length}</p>
        <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Follow Ups Due</p>
      </div>
    </div>

    <!-- Follow ups -->
    ${buildFollowUpSection(followUps)}

    <!-- Jobs -->
    <h2 style="margin:0 0 16px;color:#1e293b;font-size:18px;">🆕 New Remote Jobs</h2>
    ${jobCards || '<p style="color:#64748b;text-align:center;padding:40px;">No new matching jobs today. Check back tomorrow!</p>'}

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;padding-top:20px;border-top:1px solid #e2e8f0;">
      <p style="margin:0;font-size:12px;color:#94a3b8;">Job Hunter Bot · Running for ${process.env.YOUR_NAME || "Shiva"}</p>
    </div>
  </div>
</body>
</html>`;

  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Job Hunter Bot 🤖" <${process.env.GMAIL_USER}>`,
    to: process.env.DIGEST_EMAIL || process.env.GMAIL_USER,
    subject: `🎯 ${jobsWithLetters.length} New Remote Jobs — ${today}`,
    html,
  });

  console.log(`\n📧 Digest email sent to ${process.env.DIGEST_EMAIL || process.env.GMAIL_USER}`);
}

module.exports = { sendDigest };
