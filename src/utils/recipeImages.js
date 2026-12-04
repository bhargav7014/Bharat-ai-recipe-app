// Curated, warm, appetizing Indian culinary photography with natural lighting
const FOOD_IMAGES = {
  // Classic South Indian
  "masala dosa": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=900&auto=format&fit=crop&q=80",
  "dosa": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=900&auto=format&fit=crop&q=80",
  "idli": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "idli sambhar": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "sambar": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=80",
  "vada": "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=900&auto=format&fit=crop&q=80",
  "medu vada": "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=900&auto=format&fit=crop&q=80",
  "uttapam": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",

  // Curries & Gravies
  "paneer butter masala": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "palak paneer": "https://images.unsplash.com/photo-1613292443284-8d10ef9383fe?w=900&auto=format&fit=crop&q=80",
  "shahi paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "paneer tikka": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=80",
  "paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "dal makhani": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=80",
  "dal tadka": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=80",
  "dal": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=80",
  "chole bhature": "https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=900&auto=format&fit=crop&q=80",
  "chole": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=80",
  "rajma": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=80",
  "dum aloo": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=80",
  "aloo gobi": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",

  // Street Food & Snacks
  "pav bhaji": "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=900&auto=format&fit=crop&q=80",
  "samosa": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",
  "dhokla": "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=900&auto=format&fit=crop&q=80",
  "khandvi": "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=900&auto=format&fit=crop&q=80",
  "pani puri": "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=900&auto=format&fit=crop&q=80",
  "bhel puri": "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=900&auto=format&fit=crop&q=80",

  // Rice & Breads
  "biryani": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&auto=format&fit=crop&q=80",
  "veg biryani": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&auto=format&fit=crop&q=80",
  "pulao": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&auto=format&fit=crop&q=80",
  "roti": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "naan": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=900&auto=format&fit=crop&q=80",
  "paratha": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",
  "aloo paratha": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",

  // Sweets & Desserts & Beverages
  "gulab jamun": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "kheer": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "halwa": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "chai": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=900&auto=format&fit=crop&q=80",
  "kadai paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "matar paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "paneer bhurji": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=80",
  "chilla": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=900&auto=format&fit=crop&q=80",
  "upma": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "bhindi": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=80",
  "poha": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=80",
};

// Cuisine defaults with rich aesthetic Indian food photos
const CUISINE_DEFAULTS = {
  "south indian": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=900&auto=format&fit=crop&q=80",
  "north indian": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&auto=format&fit=crop&q=80",
  "punjabi": "https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=900&auto=format&fit=crop&q=80",
  "maharashtrian": "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=900&auto=format&fit=crop&q=80",
  "gujarati": "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=900&auto=format&fit=crop&q=80",
  "bengali": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=80",
  "street food": "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=900&auto=format&fit=crop&q=80",
  "breakfast": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "dessert": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=900&auto=format&fit=crop&q=80",
  "default": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=80",
};

/**
 * Returns a high-quality food image URL for a given recipe item
 */
export function getRecipeImage(recipe) {
  if (!recipe) return CUISINE_DEFAULTS.default;

  // Direct image property if provided
  if (recipe.image && typeof recipe.image === "string" && recipe.image.startsWith("http")) {
    return recipe.image;
  }
  if (recipe.imageUrl && typeof recipe.imageUrl === "string" && recipe.imageUrl.startsWith("http")) {
    return recipe.imageUrl;
  }

  const name = (recipe.name || "").toLowerCase().trim();

  // Exact or substring match in food map
  for (const [dish, url] of Object.entries(FOOD_IMAGES)) {
    if (name.includes(dish)) {
      return url;
    }
  }

  // Check tags
  if (Array.isArray(recipe.tags)) {
    for (const tag of recipe.tags) {
      const tagLower = tag.toLowerCase().trim();
      for (const [dish, url] of Object.entries(FOOD_IMAGES)) {
        if (tagLower.includes(dish)) {
          return url;
        }
      }
    }
  }

  // Fallback to cuisine style
  const cuisine = (recipe.cuisine || recipe.region || "").toLowerCase();
  for (const [c, url] of Object.entries(CUISINE_DEFAULTS)) {
    if (cuisine.includes(c)) {
      return url;
    }
  }

  return CUISINE_DEFAULTS.default;
}
