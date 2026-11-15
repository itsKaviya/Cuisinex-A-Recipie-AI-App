# CuisiNex

CuisiNex helps you keep track of pantry ingredients, discover recipes that use what you have, and save ideas for later.

## Features

- Add or remove pantry ingredients, with optional quantities and units.
- Scan a JPG, PNG, or WebP photo (up to 5 MB) to identify ingredients.
- Automatically see five recipe ideas when your pantry has ingredients. Search by dish or ingredient, then request five more.
- Expand recipe ingredients and steps without resizing the recipe image; save recipes to your collection.
- Review pantry additions, removals, and photo scans on a dedicated activity timeline.
- Add profile details, a profile photo, favorite cuisines, dietary preferences, and health or allergy concerns to tailor suggestions. Recipe suggestions are not medical advice.
- Register, sign in, manage your profile, and log out from the account menu.
- Use the footer's Contact and Feedback links to open the repository issue form. Set `VITE_CONTACT_EMAIL` to use a direct email link instead.

CuisiNex does not enforce monthly app-level quotas for recipe generation or photo scans. Google API quotas and general server request protection still apply.

## System Architecture

```text
Browser
  React 18 + React Router + Axios
  Vite development server (http://localhost:5173)
       | /api/* in development
       v
  Vite proxy --------------------------> Express API (http://localhost:5000)
                                            |       |       |
                                            |       |       +--> Unsplash (optional photos)
                                            |       +----------> Gemini API (recipes and scans)
                                            +------------------> MongoDB (Mongoose)
```

In development, Vite forwards requests beginning with `/api` to Express. The browser never connects directly to MongoDB or Gemini: Express validates requests, authenticates private routes, and uses Mongoose to read and write MongoDB data. Gemini and Unsplash credentials stay on the server. Express returns Unsplash image URLs to the client, which loads those images from Unsplash. Unsplash is optional; without its key, recipes can still be generated, but recipe photos may be unavailable.

### Main code areas

```text
client/
  src/
    components/     Shared navigation, recipe cards, avatar, and recipe suggestions
    pages/          Pantry, recipes, saved recipes, activity, profile, and authentication
    api.js          Axios client for /api requests and bearer-token header
    AuthContext.jsx Session and user state
  public/           Static assets, including logo1.svg

server/
  index.js          Express setup, middleware, MongoDB connection, and API routes
  middleware/       JWT authentication
  models/           Mongoose schemas for users, pantry items, activity, and recipes
  routes/           Authentication, pantry, and recipe endpoints
  services/         Gemini and optional Unsplash integrations

scripts/
  setup-env.js      Creates server/.env and a generated JWT secret when needed
```

### Client routing

The client uses React Router in `client/src/App.jsx`. Login and registration are public routes; pantry, recipe generation, saved recipes, activity, and profile are wrapped in `ProtectedRoute`. Unrecognized paths redirect to `/`. The API has its own Express routes under `/api`; client page routes are not API endpoints.

| Client path | Page | Access |
| --- | --- | --- |
| `/login` | Sign in | Public |
| `/register` | Create account | Public |
| `/` | Pantry | Signed in |
| `/generate` | Recipe ideas | Signed in |
| `/saved` | Saved recipes | Signed in |
| `/activity` | Pantry activity | Signed in |
| `/profile` | Profile and preferences | Signed in |
| Any other path | Redirects to `/` | - |

### API Data Flow

#### Sign up and sign in

```text
React auth form -> Axios -> POST /api/auth/register or /api/auth/login
  -> Express validates input and reads/writes MongoDB
  -> Password is hashed with bcrypt; server signs a JWT
  -> Browser stores the JWT in localStorage
  -> Axios sends Authorization: Bearer <token> on subsequent requests
```

The JWT expires after seven days. Registration and login are public; profile, pantry, activity, and saved-recipe routes require authentication. The API resolves the token to a user on each private request and scopes user-owned database operations to that user.

#### Scan a pantry photo

```text
Photo selected in browser
  -> POST /api/pantry/scan (multipart field "image" + bearer token)
  -> Express checks upload type/size and sends the image to Gemini
  -> Identified ingredients are saved as pantry items in MongoDB
  -> A scan event is saved in the activity log
  -> Saved pantry items are returned to browser
```

Pantry scans accept JPG, PNG, and WebP MIME types up to 5 MB. The scan endpoint requires Gemini configuration.

#### Generate and save recipes

```text
Client requests POST /api/recipes/generate
  -> Express loads up to 40 pantry items and user preferences from MongoDB
  -> Gemini generates recipe ideas; optional Unsplash lookups add photos
  -> Ideas are returned to browser (not saved yet)
  -> Client saves a selected idea with POST /api/recipes
```

The Gemini model configured in the server is `gemini-3.5-flash-lite`. Searching for a dish or ingredient is sent with the recipe request so Gemini can prioritize it. Recipe generation is a separate provider call from saving a recipe.

### Security Layers

- **Transport and headers:** Helmet sets common HTTP security headers. Use HTTPS in any deployed environment; this repository does not configure TLS or a production proxy.
- **Cross-origin requests:** Express CORS is configured for the single `CLIENT_URL` origin. In development the Vite `/api` proxy keeps browser API calls on the client origin.
- **Authentication and ownership:** Private endpoints verify a signed JWT and database operations filter by the authenticated user. JWTs expire after seven days. `JWT_SECRET` must be at least 32 characters.
- **Credential handling:** Passwords are hashed with bcrypt (12 rounds); password hashes are excluded from user responses. MongoDB and provider credentials belong only in `server/.env` or the server host's secret manager. Any `VITE_` variable is bundled for browsers and must not contain secrets.
- **Validation and request limits:** Zod validates API payloads, JSON bodies are limited to 10 KB, and Express rate limits `/api` to 100 requests per 15 minutes per IP and `/api/auth` to 20 per 15 minutes per IP. These are server-protection limits, not monthly recipe or scan quotas.
- **Uploads:** Pantry scan uploads allow JPG, PNG, and WebP MIME types up to 5 MB. Profile photos allow the same types up to 2 MB and are also checked against image signatures. Uploads are held in memory while processed.
- **Browser token storage:** The client stores its bearer token in `localStorage`. This is not an HttpOnly-cookie session; protect the frontend from script injection and avoid using untrusted browser extensions. Do not expose tokens in logs or screenshots.
- **Third-party data:** Scan images and recipe prompts (including pantry items and profile food preferences) are sent to Gemini. Recipe titles are sent to Unsplash when photo lookup is enabled. Avoid putting sensitive personal information in these fields.

## API Endpoints Used

All private routes require `Authorization: Bearer <token>`. `GET /api/health` is public.

| Method | Path | Purpose | Authentication |
| --- | --- | --- | --- |
| `GET` | `/` | API welcome/status response | No |
| `GET` | `/api/health` | Health check | No |
| `POST` | `/api/auth/register` | Create an account | No |
| `POST` | `/api/auth/login` | Sign in | No |
| `GET` | `/api/auth/me` | Get the signed-in user's profile | Yes |
| `GET` | `/api/auth/avatar` | Get the signed-in user's profile photo | Yes |
| `PUT` / `DELETE` | `/api/auth/profile/avatar` | Add or remove a profile photo | Yes |
| `PUT` | `/api/auth/profile` | Update profile and recipe preferences | Yes |
| `GET` / `POST` | `/api/pantry` | List or add pantry items | Yes |
| `DELETE` | `/api/pantry/:id` | Remove a pantry item | Yes |
| `POST` | `/api/pantry/scan` | Identify ingredients in an uploaded photo | Yes |
| `GET` | `/api/pantry/activity` | Read the latest pantry activity | Yes |
| `POST` | `/api/recipes/generate` | Generate recipe ideas from pantry items | Yes |
| `GET` / `POST` | `/api/recipes` | List saved recipes or save a recipe | Yes |
| `DELETE` | `/api/recipes/:id` | Delete a saved recipe | Yes |

## Requirements

- Node.js 18 or newer and npm
- MongoDB running locally, or a MongoDB Atlas connection string
- A Gemini API key for recipe generation and photo scanning
- An Unsplash Access Key is optional and only used for recipe photos

Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). Get an optional Unsplash key from [Unsplash Developers](https://unsplash.com/developers).

## Installation and Setup

1. Clone the repository and enter its folder:

   ```bash
   git clone https://github.com/itsKaviya/Cuisinex-A-Recipie-AI-App.git
   cd Cuisinex-A-Recipie-AI-App
   ```

2. Install dependencies and create `server/.env`:

   ```bash
   npm run setup
   ```

   This installs root, server, and client dependencies. If `server/.env` does not already exist, the setup script creates it from `server/.env.example` and generates a `JWT_SECRET`.

3. Open `server/.env` and set your MongoDB connection string and Gemini key:

   ```dotenv
   MONGO_URI=mongodb://127.0.0.1:27017/recipeapp
   GEMINI_API_KEY=your_google_ai_studio_key
   ```

   The template also contains `PORT=5000`, `CLIENT_URL=http://localhost:5173`, and an optional `UNSPLASH_ACCESS_KEY`. Leave the Unsplash key blank if you do not need recipe photos. The server does **not** load `.env.example`; put real values in `server/.env`. Do not commit `.env` or share API keys.

4. Start MongoDB locally, or set `MONGO_URI` to your Atlas connection string.
5. Start the API and website:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:5173](http://localhost:5173).

To run the services separately, use `npm run server` and `npm run client` in two terminals. The API listens on port `5000` by default, and Vite serves the client on port `5173`.

Without a Gemini key, you can still register, sign in, and manage pantry items manually. Recipe generation and photo scanning require the key.

### Environment variables

Values are grouped by the process that consumes them:

| Variable | Layer / file | Required | Purpose |
| --- | --- | --- | --- |
| `PORT` | API server: `server/.env` | No | Express listen port; defaults to `5000` |
| `MONGO_URI` | API server: `server/.env` | Yes | MongoDB connection string |
| `MONGO_DNS_SERVERS` | API server: `server/.env` | No | Optional comma-separated DNS server addresses used for MongoDB DNS resolution |
| `JWT_SECRET` | API server: `server/.env` | Yes | Signs session tokens; at least 32 characters |
| `CLIENT_URL` | API server: `server/.env` | Yes | Allowed browser origin for CORS; template uses `http://localhost:5173` |
| `GEMINI_API_KEY` | API server: `server/.env` | AI features | Gemini credential used for recipe generation and pantry scans |
| `UNSPLASH_ACCESS_KEY` | API server: `server/.env` | No | Enables recipe photo lookup |
| `VITE_API_URL` | Client build: `client/.env` or build environment | No | Overrides the client's `/api` base URL |
| `VITE_CONTACT_EMAIL` | Client build: `client/.env` or build environment | No | Uses a direct email link instead of the repository issue form |

Values prefixed with `VITE_` are compiled into the client and must not contain secrets. Keep database and provider credentials in `server/.env`.

### Environment-Specific Setup

- **Local development:** Run `npm run setup`, configure `server/.env`, start MongoDB, and run `npm run dev`. The Vite server on port `5173` proxies `/api` to `http://localhost:5000`; `CLIENT_URL` must match the browser origin.
- **Separate client and API hosts:** Set `VITE_API_URL` to the API's public base URL before building the client (for example, `https://api.example.com/api`). Set the API's `CLIENT_URL` to the exact deployed frontend origin. Configure API secrets with the hosting provider, not in the client build.
- **Production:** Build the client with `npm run build --prefix client` and deploy the generated `client/dist` directory to a static host configured to serve the SPA fallback for client routes. Run the API with `npm start --prefix server`; ensure MongoDB is reachable and HTTPS is terminated by a trusted hosting platform or reverse proxy. This repository does not include deployment manifests, a production web server, or TLS configuration.

Do not copy development origins or credentials into production without adjusting them for the deployed domains. For production API URLs, include the `/api` path in `VITE_API_URL` because the client constructs endpoint paths relative to that base URL.

## Useful commands

```bash
npm run setup                  # Install dependencies and create server/.env if needed
npm run dev                    # Run the API and client together
npm run server                 # Run only the API
npm run client                 # Run only the client
npm run build --prefix client  # Build the client for production
```

## Performance Considerations

- Recipe generation and photo scans depend on external Gemini requests, so their latency and availability depend on provider response times and quotas.
- Recipe photos are requested from Unsplash in parallel after recipe generation. Leaving `UNSPLASH_ACCESS_KEY` unset avoids those lookups; image lookup failures do not prevent generated recipes from being returned.
- Image uploads are buffered in server memory (maximum 5 MB for scans and 2 MB for avatars). Keep those limits in mind when sizing the API host and when handling concurrent uploads.
- Recipe generation reads at most 40 pantry items; activity history returns at most 30 entries. Saved recipes and pantry lists currently load the user's full matching collection rather than using pagination.
- The API applies per-IP rate limits to protect the service. They do not define a monthly allowance for AI use; provider quotas and charges may apply.

## Debugging Tools

- **API health:** Open [http://localhost:5000/api/health](http://localhost:5000/api/health). A healthy API returns `{"ok":true}`. This checks that the API responds, not that every provider integration is healthy.
- **Server logs:** Watch the terminal running `npm run dev` or `npm run server` for MongoDB startup failures, API errors, and provider error statuses. The server intentionally returns generic messages for unexpected errors.
- **Browser DevTools:** Use the Console for React/runtime errors and the Network tab to inspect request URLs, HTTP status codes, response messages, and whether `Authorization` is present. Never copy bearer tokens or secret values into shared logs.
- **Vite proxy:** Check the client terminal for Vite startup and proxy errors. In development, the API should be available on port `5000` and the client on port `5173`.
- **MongoDB:** Use MongoDB Compass or `mongosh` to verify the target database and user-owned records. Check `MONGO_URI` and, for DNS/SRV connection issues, `MONGO_DNS_SERVERS`.
- **Build check:** Run `npm run build --prefix client` to catch client compilation issues.

## Operations and Troubleshooting

- **Check the API:** open [http://localhost:5000/api/health](http://localhost:5000/api/health). A healthy API returns `{"ok":true}`.
- **MongoDB connection error:** make sure MongoDB is running or that `MONGO_URI` is a valid Atlas connection string.
- **Server exits during startup:** verify `JWT_SECRET` exists and has at least 32 characters. `npm run setup` generates one for a new `server/.env`.
- **Recipe generation or scanning fails:** verify `GEMINI_API_KEY` is set in `server/.env`, then check the server log for the provider status. Never paste the key into source control, a screenshot, or a chat.
- **Recipe photos are missing:** set a valid `UNSPLASH_ACCESS_KEY`; recipe generation itself does not require Unsplash.
- **Browser API requests fail in development:** confirm the API is listening on port `5000` and the client is using the Vite server on port `5173`. Check `CLIENT_URL` if you changed the client origin.

For a separate frontend and API deployment, set `VITE_API_URL` to the public API base URL at client build time and set `CLIENT_URL` to the deployed frontend origin on the server. Provide server secrets through the hosting platform's secret manager or environment configuration. This repository does not include deployment infrastructure.
