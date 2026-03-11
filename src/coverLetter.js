const axios = require("axios");

const YOUR_BIO = `
Name: ${process.env.YOUR_NAME || "Shivakumar Kokkula"}
Experience: ${process.env.YOUR_EXPERIENCE_YEARS || "4"}+ years as a Software Engineer
Current role: Software Engineer at ISS (Institutional Shareholder Services) - financial data company
Previous: Tata Consultancy Services (TCS)

Core skills:
- Backend: Node.js, TypeScript, Python, REST APIs, Microservices
- Database: PostgreSQL, SQL
- Cloud: AWS (EC2, S3, RDS) — AWS Certified Developer Associate
- Frontend: React
- Tools: Docker, Git

Domain experience: Financial data, institutional research, B2B enterprise software

GitHub: ${process.env.YOUR_GITHUB || "https://github.com/shivakokkula"}
LinkedIn: ${process.env.YOUR_LINKEDIN || "https://linkedin.com/in/shivakokkula01"}

Key strengths:
- Strong backend architecture and API design experience
- AWS certified with hands-on cloud infrastructure experience  
- Experience in financial/enterprise domain (ISS processes institutional data for major asset managers globally)
- Full-stack capable but strongest in backend/Node.js
- Open to remote work, available for async collaboration across timezones
`.trim();

async function generateCoverLetter(job) {
  const prompt = `You are helping a software engineer apply for a remote job. 

Here is the engineer's background:
${YOUR_BIO}

Here is the job they are applying for:
Title: ${job.title}
Company: ${job.company}
Source: ${job.source}
Description: ${job.description || "No description available"}

Write a concise, genuine cover letter (3 short paragraphs, max 200 words total). 
- First paragraph: why you're excited about this specific role/company (be specific to the job)
- Second paragraph: 2-3 most relevant achievements/skills from your background
- Third paragraph: brief closing, mention availability for remote work

Do NOT use generic phrases like "I am writing to express my interest". 
Be direct, confident, and specific. Sound like a real person, not a template.
Do not include subject lines or headers — just the letter body.`;

  try {
    const res = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-20250514",
        max_tokens: 500,
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );
    return res.data.content[0]?.text || "";
  } catch (err) {
    console.error("❌ Cover letter generation failed:", err.message);
    return null;
  }
}

async function generateCoverLetters(jobs) {
  console.log(`\n✍️  Generating cover letters for ${jobs.length} jobs...`);
  const results = [];
  for (const job of jobs) {
    process.stdout.write(`   Generating for ${job.title} @ ${job.company}... `);
    const letter = await generateCoverLetter(job);
    results.push({ job, coverLetter: letter });
    console.log(letter ? "✅" : "❌");
    // Small delay to avoid rate limiting
    await new Promise((r) => setTimeout(r, 1000));
  }
  return results;
}

module.exports = { generateCoverLetter, generateCoverLetters };
