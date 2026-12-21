# FoodWebApp

A full-stack food ordering web application with authentication, product browsing, search, cart management, user profiles, and item creation.

## Tech Stack

- **Frontend (`client/`):** React 18, React Router 6, Materialize CSS, Firebase Auth (Google Sign-In)
- **Backend (`Server/`):** Node.js, Express 4, MongoDB (Mongoose), JWT, bcryptjs, CORS
- **Media Uploads:** Cloudinary

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended) and npm
- MongoDB (local instance or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- Git

## Project Structure

```text
FoodWebApp/
├── client/          # React frontend (port 3000, proxies API calls to :4000)
├── Server/          # Express + MongoDB backend (port 4000)
└── package.json     # Root helper scripts
```

## Local Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/TheBinaryNumberSystem/FoodWebApp.git
   cd FoodWebApp
   ```

2. **Install dependencies**

   Install packages for both the backend and frontend:

   ```bash
   npm --prefix Server install
   npm --prefix client install
   ```

3. **Configure the backend**

   `Server/App.js` and `Server/middleware/requireLogin.js` read `MONGOURI` and `JWT_SECRET` from `Server/Key.js`. Update it with your own values before running locally:

   ```js
   module.exports = {
     MONGOURI: "your-mongodb-connection-string",
     JWT_SECRET: "your-jwt-secret",
   };
   ```

   > Avoid committing real credentials or production secrets to public repositories.

4. **Optional third-party configuration**

   - **Firebase (Google Sign-In):** Configured in `client/src/firebase.js` (and `client/.env` for `VITE_FIREBASE_API_KEY`). Replace with your own Firebase project config if needed.
   - **Cloudinary (Image Uploads):** Configured in `client/src/components/screens/CreatePost.js` (`upload_preset` and `cloud_name`). Replace with your own Cloudinary settings if needed.

## Running Locally

### Option 1: Run both server and client together (Windows)

From the project root:

```bash
npm run dev
```

### Option 2: Run in two separate terminals (All platforms)

Terminal 1 (Backend on `http://localhost:4000`):

```bash
npm run server
```

Terminal 2 (Frontend on `http://localhost:3000`):

```bash
npm run client
```

> `client/package.json` sets `"proxy": "http://localhost:4000"`, so frontend API calls (`/signin`, `/signup`, `/allpost`, `/mypost`, etc.) are automatically forwarded to the Express server during development.

## Production Build

To build the frontend static bundle:

```bash
npm --prefix client run build
```

## Key Scripts

| Command | Description |
| --- | --- |
| `npm run server` | Starts the Express backend (`node App.js` on port `4000`) |
| `npm run client` | Starts the React dev server (port `3000`) |
| `npm run dev` | Runs server and client concurrently (Windows) |
| `npm --prefix client run build` | Creates a production build in `client/build` |

## License

This project is licensed under the MIT License. See [license](license) for details.
