// Background crawler cron entrypoint.
//
// Run on a schedule (e.g. hourly for jobs/deadlines, daily for schemes) to keep
// the scheme/job pool fresh so the default browse is instant. It simply POSTs
// to the protected /api/admin/crawl endpoint with the shared cron token.
//
//   APP_BASE_URL=https://sevasaathi.example  CRAWL_TOKEN=...  node mini-services/crawler/crawl.mjs
//
// Example crontab (daily 02:30 IST):
//   30 2 * * *  cd /srv/sevasaathi && APP_BASE_URL=https://... CRAWL_TOKEN=... node mini-services/crawler/crawl.mjs >> /var/log/sevasaathi-crawl.log 2>&1

const BASE = process.env.APP_BASE_URL || "http://localhost:3000";
const TOKEN = process.env.CRAWL_TOKEN;

if (!TOKEN) {
  console.error("CRAWL_TOKEN is not set — refusing to run.");
  process.exit(1);
}

try {
  const res = await fetch(`${BASE}/api/admin/crawl`, {
    method: "POST",
    headers: { "x-crawl-token": TOKEN },
  });
  const data = await res.json();
  console.log(new Date().toISOString(), "crawl result:", JSON.stringify(data));
  process.exit(res.ok ? 0 : 1);
} catch (e) {
  console.error(new Date().toISOString(), "crawl failed:", e?.message || e);
  process.exit(1);
}
