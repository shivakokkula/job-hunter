const axios = require("axios");
const RSSParser = require("rss-parser");
const parser = new RSSParser();

const KEYWORDS = (process.env.JOB_KEYWORDS || "node.js,typescript,backend,fullstack")
  .split(",")
  .map((k) => k.trim().toLowerCase());

const EXCLUDE = (process.env.JOB_EXCLUDE_KEYWORDS || "10+ years,8+ years,staff,principal")
  .split(",")
  .map((k) => k.trim().toLowerCase());

function matchesKeywords(job) {
  const text = `${job.title} ${job.description || ""}`.toLowerCase();
  const hasKeyword = KEYWORDS.some((k) => text.includes(k));
  const hasExclude = EXCLUDE.some((k) => text.includes(k));
  return hasKeyword && !hasExclude;
}

// ─── Source 1: Remotive API ───────────────────────────────────────────────────
async function scrapeRemotive() {
  try {
    const res = await axios.get("https://remotive.com/api/remote-jobs", {
      params: { category: "software-dev", limit: 100 },
      timeout: 10000,
    });
    const jobs = res.data.jobs || [];
    return jobs
      .filter(matchesKeywords)
      .map((j) => ({
        id: `remotive-${j.id}`,
        title: j.title,
        company: j.company_name,
        location: j.candidate_required_location || "Worldwide",
        url: j.url,
        salary: j.salary || null,
        tags: j.tags || [],
        postedAt: j.publication_date,
        source: "Remotive",
        description: j.description?.replace(/<[^>]*>/g, "").slice(0, 500) || "",
      }));
  } catch (err) {
    console.error("❌ Remotive scrape failed:", err.message);
    return [];
  }
}

// ─── Source 2: We Work Remotely RSS ──────────────────────────────────────────
async function scrapeWWR() {
  try {
    const feed = await parser.parseURL(
      "https://weworkremotely.com/categories/remote-programming-jobs.rss"
    );
    return feed.items
      .filter((item) => {
        const text = `${item.title} ${item.contentSnippet || ""}`.toLowerCase();
        const hasKeyword = KEYWORDS.some((k) => text.includes(k));
        const hasExclude = EXCLUDE.some((k) => text.includes(k));
        return hasKeyword && !hasExclude;
      })
      .map((item) => {
        const parts = (item.title || "").split(":");
        return {
          id: `wwr-${Buffer.from(item.link || item.title).toString("base64").slice(0, 12)}`,
          title: parts[1]?.trim() || item.title,
          company: parts[0]?.trim() || "Unknown",
          location: "Remote",
          url: item.link,
          salary: null,
          tags: [],
          postedAt: item.pubDate,
          source: "WeWorkRemotely",
          description: item.contentSnippet?.slice(0, 500) || "",
        };
      });
  } catch (err) {
    console.error("❌ WWR scrape failed:", err.message);
    return [];
  }
}

// ─── Source 3: Himalayas API ──────────────────────────────────────────────────
async function scrapeHimalayas() {
  try {
    const searches = ["nodejs", "typescript backend", "fullstack remote"];
    const results = [];
    for (const q of searches) {
      const res = await axios.get("https://himalayas.app/jobs/api", {
        params: { q, limit: 30 },
        timeout: 10000,
      });
      const jobs = res.data.jobs || [];
      jobs.forEach((j) => {
        results.push({
          id: `himalayas-${j.slug || j.id}`,
          title: j.title,
          company: j.companyName || j.company?.name,
          location: j.locationRestrictions?.join(", ") || "Worldwide",
          url: `https://himalayas.app/jobs/${j.slug}`,
          salary: j.salaryCurrency
            ? `${j.salaryCurrency} ${j.salaryMin || ""}–${j.salaryMax || ""}`
            : null,
          tags: j.skills || [],
          postedAt: j.postedAt,
          source: "Himalayas",
          description: j.description?.replace(/<[^>]*>/g, "").slice(0, 500) || "",
        });
      });
    }
    // dedupe by id
    const seen = new Set();
    return results.filter((j) => {
      if (seen.has(j.id)) return false;
      seen.add(j.id);
      return matchesKeywords(j);
    });
  } catch (err) {
    console.error("❌ Himalayas scrape failed:", err.message);
    return [];
  }
}

// ─── Source 4: Remoteok RSS ───────────────────────────────────────────────────
async function scrapeRemoteOK() {
  try {
    const res = await axios.get("https://remoteok.com/api", {
      headers: { "User-Agent": "job-hunter-bot/1.0" },
      timeout: 10000,
    });
    const jobs = (res.data || []).filter((j) => j.slug); // filter legal notice entry
    return jobs
      .filter(matchesKeywords)
      .slice(0, 50)
      .map((j) => ({
        id: `remoteok-${j.id}`,
        title: j.position,
        company: j.company,
        location: j.location || "Remote",
        url: `https://remoteok.com/remote-jobs/${j.slug}`,
        salary: j.salary || null,
        tags: j.tags || [],
        postedAt: new Date(j.epoch * 1000).toISOString(),
        source: "RemoteOK",
        description: j.description?.replace(/<[^>]*>/g, "").slice(0, 500) || "",
      }));
  } catch (err) {
    console.error("❌ RemoteOK scrape failed:", err.message);
    return [];
  }
}

// ─── Main: scrape all sources + dedupe ───────────────────────────────────────
async function scrapeAllJobs() {
  console.log("🔍 Scraping job boards...");
  const [remotive, wwr, himalayas, remoteok] = await Promise.all([
    scrapeRemotive(),
    scrapeWWR(),
    scrapeHimalayas(),
    scrapeRemoteOK(),
  ]);

  const all = [...remotive, ...wwr, ...himalayas, ...remoteok];

  // Global dedupe by URL
  const seen = new Set();
  const deduped = all.filter((j) => {
    if (!j.url || seen.has(j.url)) return false;
    seen.add(j.url);
    return true;
  });

  console.log(
    `✅ Found ${deduped.length} jobs (Remotive: ${remotive.length}, WWR: ${wwr.length}, Himalayas: ${himalayas.length}, RemoteOK: ${remoteok.length})`
  );
  return deduped;
}

module.exports = { scrapeAllJobs };
