// Vercel serverless function: returns the latest reels from the Instagram account.
// Needs env var IG_TOKEN (long-lived token, professional account). Without it the site uses content.json.
export default async function handler(req, res) {
  const token = process.env.IG_TOKEN;
  if (!token) return res.status(200).json({ reels: [] });
  try {
    const q = new URLSearchParams({
      fields: 'id,media_type,media_product_type,permalink,thumbnail_url,caption',
      limit: '24',
      access_token: token,
    });
    const r = await fetch(`https://graph.instagram.com/me/media?${q}`);
    if (!r.ok) throw new Error(`Instagram replied ${r.status}`);
    const { data = [] } = await r.json();
    const reels = data
      .filter((m) => m.media_type === 'VIDEO')
      .map((m) => ({
        title: (m.caption || 'New reel').split('\n')[0].slice(0, 42),
        url: m.permalink,
        cover: m.thumbnail_url || '',
      }));
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ reels });
  } catch (e) {
    console.error(e.message);
    res.status(200).json({ reels: [] });
  }
}
