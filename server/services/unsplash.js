export async function getImage(query) {
  if (!process.env.UNSPLASH_ACCESS_KEY) return "";
  try {
    const r = await fetch(
      `https://api.unsplash.com/search/photos?per_page=1&query=${encodeURIComponent(query)}`,
      { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } }
    );
    const data = await r.json();
    return data.results?.[0]?.urls?.small || "";
  } catch {
    return "";
  }
}
