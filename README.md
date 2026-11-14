# AI Recipe Platform (MERN)

Scan your pantry with a photo, get AI recipe ideas, save your favourites.

## Run it

```bash
npm run setup      # installs everything + creates server/.env
# open server/.env and paste your GEMINI_API_KEY
npm run dev        # starts API (5000) and website (5173)
```

Open http://localhost:5173

## What you need
- Node.js 18+
- MongoDB: either install it locally (default `mongodb://127.0.0.1:27017/recipeapp` works),
  or paste a free MongoDB Atlas connection string into `MONGO_URI`
- Gemini API key (free): https://aistudio.google.com/apikey
- Unsplash key (optional, for recipe photos): https://unsplash.com/developers

No Gemini key yet? You can still register, add pantry items by hand and test everything except photo scan / recipe generation.
