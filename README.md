# Web Scraper MERN Application

CSE 3395 mini project. Sign in, scrape a public webpage, and review or delete the saved result from your account history. Results include the page title, headings, links and any product information available in the HTML.

## Run locally

Use Node.js 24 and npm. In the project directory:

```powershell
npm ci
npm ci --prefix backend
```

The API reads `backend/.env`. If you already have a working file, keep it. For a fresh setup, copy `backend/.env.example` to `backend/.env`, set `MONGODB_URI` to your local MongoDB or Atlas connection string, and set `JWT_SECRET` to a random value. Generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For local MongoDB, start your MongoDB service and use `mongodb://127.0.0.1:27017/webscraper`. For Atlas, add your development IP to the project's IP access list and give the application database user read/write access to `webscraper`. Both environment files are ignored by Git.

Run `npm run dev:api` in one terminal and `npm run dev` in another. Open <http://localhost:5173>. Vite forwards requests for `/api` to the API on port 5000. To run the production build locally, use `npm run build`, then `npm start` and open <http://localhost:5000>.

## Verify the project

```powershell
npm test
npm run build
npm run test:smoke
```

The smoke test uses the configured MongoDB connection and the public Books to Scrape demo at `https://books.toscrape.com/`. It registers two temporary users, logs in, fetches the live page, verifies MongoDB insertion, reads and deletes the record, and checks that the second account cannot read or delete it. It cleans up the temporary users and their records.

To try the workflow manually, register and select the **books.toscrape.com** sample on Home. Check headings, links and products, including price sorting. Refresh the result, open the same record from History and delete it using the confirmation dialog. The scraper processes one public HTML page per request. Some sites reject automated requests or require client-side JavaScript to render their content.

## Deploy on Render and Atlas

The included `render.yaml` builds React and deploys it alongside Express as one Render Web Service. The frontend calls `/api` on the same domain, so no separate frontend service or API hostname is needed.

1. In Render, create a **Blueprint** from this GitHub repository. The Blueprint installs both packages, builds the React app, starts Express and uses `/api/health` as its health check. Render generates the JWT secret.
2. In Atlas, use your existing `webscraper-cluster` or create a cluster. Use an application database user with read/write access to `webscraper`. In **Network Access**, add the outbound IP ranges shown for the Render service. If the service's first deploy runs before the allowlist is ready, retry after adding those ranges. [Render's Atlas connection guide](https://render.com/docs/connect-to-mongodb-atlas)
3. Set `MONGODB_URI` in Render's environment using the Atlas Node.js connection string with `/webscraper` as the database path. Keep the connection string in Render's environment settings.
4. Open your service's `onrender.com` URL. Check `/api/health`, then register, sign out, sign in, scrape the Books to Scrape sample, refresh History, view the saved record and delete it. In Atlas Data Explorer, the database is `webscraper` and the scrape collection is `scraped_data`.

If hosting React separately, set `VITE_API_URL` to the Render service origin at frontend build time, set `CLIENT_ORIGIN` to the frontend origin in Render, and configure the frontend host to serve `index.html` for client-side routes.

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
