const relatedPhotos = [
  { pattern: /\b(pasta|noodle|spaghetti|lasagna|macaroni)\b/i, id: "photo-1473093295043-cdd812d0e601" },
  { pattern: /\b(pizza|flatbread)\b/i, id: "photo-1565299624946-b28f40a0ae38" },
  { pattern: /\b(soup|stew|broth|ramen)\b/i, id: "photo-1547592180-85f173990554" },
  { pattern: /\b(cake|dessert|cookie|brownie|pudding|pastry)\b/i, id: "photo-1578985545062-69928b1d9587" },
  { pattern: /\b(chicken|beef|pork|lamb|steak|turkey|grill|roast)\b/i, id: "photo-1555939594-58d7cb561ad1" },
  { pattern: /\b(curry|masala|biryani|dal|indian)\b/i, id: "photo-1585937421612-70a008356fbe" },
  { pattern: /\b(egg|breakfast|pancake|oatmeal|toast)\b/i, id: "photo-1482049016688-2d3e1b311543" },
  { pattern: /\b(salad|vegan|vegetarian|vegetable|greens)\b/i, id: "photo-1546069901-ba9599a7e63c" },
];

function relatedImage(query) {
  const photo = relatedPhotos.find(({ pattern }) => pattern.test(query)) || relatedPhotos[relatedPhotos.length - 1];
  return `https://images.unsplash.com/${photo.id}?auto=format&fit=crop&w=900&q=80`;
}

export async function getImage(query) {
  const fallback = relatedImage(query);
  if (!process.env.UNSPLASH_ACCESS_KEY) return fallback;
  try {
    const r = await fetch(
      `https://api.unsplash.com/search/photos?per_page=1&query=${encodeURIComponent(query)}`,
      { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } }
    );
    if (!r.ok) return fallback;
    const data = await r.json();
    return data.results?.[0]?.urls?.small || fallback;
  } catch {
    return fallback;
  }
}
