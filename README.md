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

## Architecture

```text
Browser: React + Vite (default http://localhost:5173)
                 |
                 | /api requests
                 v
        Vite development proxy
                 |
                 v
Express API (default http://localhost:5000)
    |             |                 |
    |             |                 +--> Unsplash (optional recipe photos)
    |             +--------------------> Gemini API (recipes and image scans)
    +----------------------------------> MongoDB (users, pantry, activity, recipes)
```

In development, Vite forwards requests beginning with `/api` to Express. Express validates requests, authenticates private routes, and uses Mongoose to read and write MongoDB data. Gemini calls are made by the server, so the Gemini key is not sent to the browser. Unsplash is optional; without its key, recipes can still be generated, but recipe photos may be unavailable.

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

### Data flows

#### Sign up and sign in

```text
React auth form
  -> POST /api/auth/register or /api/auth/login
  -> Express validates credentials and reads/writes MongoDB
  -> Password is hashed with bcrypt; the server issues a signed JWT
  -> Client stores the JWT and sends it as Authorization: Bearer <token>
```

The JWT expires after seven days. Registration and login are public; the user's profile, pantry, activity, and saved recipes require authentication.

#### Scan a pantry photo

```text
Photo selected in the browser
  -> POST /api/pantry/scan (multipart image + bearer token)
  -> Express validates the upload and sends the image to Gemini
  -> Identified ingredients are saved as pantry items in MongoDB
  -> A scan event is saved in the activity log
  -> Pantry items are returned to the browser
```

Pantry scans accept JPG, PNG, and WebP files up to 5 MB.

#### Generate and save recipes

```text
Pantry page detects the signed-in user's ingredients
  -> POST /api/recipes/generate
  -> Express loads pantry ingredients and profile preferences from MongoDB
  -> Gemini generates five recipe ideas; Unsplash may add recipe photos
  -> Ideas are returned to the browser (not saved yet)
  -> User can search, request another batch, or save a selected recipe
```

The current Gemini model is `gemini-3.5-flash-lite`. Searching for a dish or ingredient is sent with the next recipe request so Gemini can prioritize it.

### Security and request protection

- Helmet sets common HTTP security headers, and CORS is restricted to `CLIENT_URL`.
- Private API routes verify a signed JWT before accessing user data.
- Passwords are stored as bcrypt hashes; the server does not return password hashes.
- Gemini and Unsplash credentials are read from the server environment and are not part of the client bundle.
- Pantry image uploads are limited by file type and size. Profile photos are limited to 2 MB and checked against their image signatures.
- Express applies a general limit of 100 API requests per 15 minutes per IP and a stricter limit of 20 authentication requests per 15 minutes per IP. These are server-protection limits, not monthly recipe or scan quotas.

## API reference

All private routes require `Authorization: Bearer <token>`. `GET /api/health` is public.

| Method | Path | Purpose | Authentication |
| --- | --- | --- | --- |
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

## Installation and setup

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

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `PORT` | `server/.env` | No | Express port; defaults to `5000` |
| `MONGO_URI` | `server/.env` | Yes | MongoDB connection string |
| `JWT_SECRET` | `server/.env` | Yes | Signs session tokens; must be at least 32 characters |
| `CLIENT_URL` | `server/.env` | Yes | Allowed client origin for CORS; defaults to `http://localhost:5173` in the template |
| `GEMINI_API_KEY` | `server/.env` | Needed for AI features | Gemini API credential used by the server |
| `UNSPLASH_ACCESS_KEY` | `server/.env` | No | Adds recipe photos when available |
| `VITE_API_URL` | `client/.env` | No | Overrides the client's `/api` base URL |
| `VITE_CONTACT_EMAIL` | `client/.env` | No | Uses direct email links in place of the repository issue form |

Values prefixed with `VITE_` are compiled into the client and must not contain secrets. Keep database and provider credentials in `server/.env`.

## Useful commands

```bash
npm run setup                  # Install dependencies and create server/.env if needed
npm run dev                    # Run the API and client together
npm run server                 # Run only the API
npm run client                 # Run only the client
npm run build --prefix client  # Build the client for production
```

## Operations and troubleshooting

- **Check the API:** open [http://localhost:5000/api/health](http://localhost:5000/api/health). A healthy API returns `{"ok":true}`.
- **MongoDB connection error:** make sure MongoDB is running or that `MONGO_URI` is a valid Atlas connection string.
- **Server exits during startup:** verify `JWT_SECRET` exists and has at least 32 characters. `npm run setup` generates one for a new `server/.env`.
- **Recipe generation or scanning fails:** verify `GEMINI_API_KEY` is set in `server/.env`, then check the server log for the provider status. Never paste the key into source control, a screenshot, or a chat.
- **Recipe photos are missing:** set a valid `UNSPLASH_ACCESS_KEY`; recipe generation itself does not require Unsplash.
- **Browser API requests fail in development:** confirm the API is listening on port `5000` and the client is using the Vite server on port `5173`. Check `CLIENT_URL` if you changed the client origin.

For a separate frontend and API deployment, set `VITE_API_URL` to the public API base URL at client build time and set `CLIENT_URL` to the deployed frontend origin on the server. Provide server secrets through the hosting platform's secret manager or environment configuration. This repository does not include deployment infrastructure.

## Logo

The navigation uses `client/public/logo1.svg`. Replace that file with your own SVG. For a PNG or JPG, put the image in `client/public/` and update the image path in `client/src/components/Navbar.jsx`.
