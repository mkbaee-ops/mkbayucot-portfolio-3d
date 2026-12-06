// GET /api/feeds -> all live postings, normalized. CDN-cached 6 h (Remotive asks for max ~4 fetches a day).
import { fetchFeeds } from './_lib.js';

export default async function handler(req, res) {
  const data = await fetchFeeds();
  const ok = Object.values(data.sources).some((s) => s.ok);
  res.setHeader('Cache-Control', ok ? 'public, s-maxage=21600, stale-while-revalidate=86400' : 'no-store');
  res.status(ok ? 200 : 502).json(data);
}
