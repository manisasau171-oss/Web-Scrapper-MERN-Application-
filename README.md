# Web Scraper MERN Application

CSE 3395 mini project. Sign in, scrape a public webpage, and review or delete the saved result from your account history. Results include the page title, headings, links and any product information available in the HTML.

The React app, its Vite configuration, and its public assets are in `frontend/`. The Express API is in `backend/`. The root npm workspace installs the frontend dependencies and provides commands for running the two apps.

## Run locally

Use Node.js 24 and npm. In the project directory:

```powershell
npm ci
npm ci --prefix backend
```

The API reads `backend/.env`. For a fresh setup, create that file with `MONGODB_URI` set to your local MongoDB or Atlas connection string and `JWT_SECRET` set to a random value. Generate the secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For local MongoDB, start your MongoDB service and use `mongodb://127.0.0.1:27017/webscraper`. For Atlas, add your development IP to the project's IP access list and give the application database user read/write access to `webscraper`. Both environment files are ignored by Git.

Run `npm run dev:api` in one terminal and `npm run dev` in another, both from the project root. Open <http://localhost:5173>. Leave `VITE_API_URL` blank in `frontend/.env` to let Vite forward `/api` requests to the local API on port 5000.

For a local production build, run `npm run build`, then `npm start` and open <http://localhost:5000>. The generated files go in the root `dist/` folder used by Express locally and by the Render Static Site.

## Verify the project

```powershell
npm test
npm run build
npm run test:smoke
```

The smoke test uses the configured MongoDB connection and the public Books to Scrape demo at `https://books.toscrape.com/`. It registers two temporary users, logs in, fetches the live page, verifies MongoDB insertion, reads and deletes the record, and checks that the second account cannot read or delete it. It cleans up the temporary users and their records.

To try the workflow manually, register and select the **books.toscrape.com** sample on Home. Check headings, links and products, including price sorting. Refresh the result, open the same record from History and delete it using the confirmation dialog. The Amazon India and Flipkart homepage samples also collect products from public listings for headphones, books and backpacks. Other URLs are scraped as individual pages. Some sites reject automated requests or require client-side JavaScript to render their content.

## Deploy on Render and Atlas

The `Web_Scraper_Mern_Application` project in Render has two deployments in its **Production** environment.

| Render service | Type | Public URL | Dashboard |
| --- | --- | --- | --- |
| `Web_Scraper_Frontend` | React static site | [Open the web app](https://webscraper-frontend-0n8k.onrender.com/) | [Frontend service](https://dashboard.render.com/static/srv-dcaj5stg1s2s73bado20) |
| `Web_Scraper_Backend` | Express web service | [Check backend status](https://webscraper-mern-vum6.onrender.com/) | [Backend service](https://dashboard.render.com/web/srv-dcaitbu7bikc73claqb0) |

To reproduce the deployment in another Render workspace:

1. In Render, create a **Blueprint** from this GitHub repository. The included `render.yaml` deploys the two services, configures React Router rewrites, and sets the Express health check to `/api/health`. Render generates the JWT secret.
2. In Atlas, use your existing `webscraper-cluster` or create a cluster. Use an application database user with read/write access to `webscraper`. In **Network Access**, add the outbound IP ranges shown for the Render service. If the service's first deploy runs before the allowlist is ready, retry after adding those ranges. [Render's Atlas connection guide](https://render.com/docs/connect-to-mongodb-atlas)
3. Set the backend's `MONGODB_URI` to the Atlas Node.js connection string with `/webscraper` as the database path. Set the backend's `CLIENT_ORIGIN` to the frontend's HTTPS origin and the frontend's `VITE_API_URL` to the backend's HTTPS origin. Update those origins after Render assigns the URLs if needed, then redeploy. Keep the database connection string in the backend environment.
4. Check the backend's `/api/health` endpoint. Open the separate frontend URL, then register, sign out, sign in, scrape the Books to Scrape sample, refresh History, view the saved record and delete it. In Atlas Data Explorer, the database is `webscraper` and the scrape collection is `scraped_data`.

## API and collections

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and MongoDB availability |
| POST | `/api/auth/register` | Create a user and issue a token |
| POST | `/api/auth/login` | Check credentials and issue a token |
| POST | `/api/scraper/scrape` | Fetch, parse and save a public page |
| GET | `/api/scraper/history?page=1&limit=10` | List the signed-in user's saved pages |
| GET | `/api/scraper/:id` | Retrieve one saved page |
| DELETE | `/api/scraper/:id` | Delete one saved page |

Scraper endpoints require a JWT bearer token. Mongoose validates the `users` and `scraped_data` collections. Passwords are hashed using bcrypt and each scrape record belongs to a user.
