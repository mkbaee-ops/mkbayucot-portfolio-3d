// GET /api/demo?q=customer+support -> a full run trace of the demo workflow.
// Feeds come through /api/feeds (CDN cache) so visitor searches never hit the job boards directly.
import { fetchFeeds, runDemo } from './_lib.js';

let local = null; // per-instance fallback cache, 6 h
async function feeds(req) {
  try {
    const proto = req.headers['x-forwarded-proto'] || 'http';
    const r = await fetch(`${proto}://${req.headers.host}/api/feeds`, { signal: AbortSignal.timeout(15000) });
    if (r.ok) return await r.json();
  } catch { /* fall through */ }
  if (!local || Date.now() - local.at > 6 * 3600e3) local = { at: Date.now(), data: await fetchFeeds() };
  return local.data;
}

export default async function handler(req, res) {
  const q = new URL(req.url, 'http://x').searchParams.get('q') || '';
  res.setHeader('Cache-Control', 'no-store');
  if (!q.trim()) return res.status(400).json({ error: 'Type a job title first.' });
  try {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
    res.status(200).json(await runDemo(q, await feeds(req), ip));
  } catch (e) {
    res.status(500).json({ error: 'The demo hit an error. Please try again in a minute.' });
  }
}
