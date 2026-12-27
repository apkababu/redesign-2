# SkillPulse

A community for learning from other people's work. Sign in to browse, publish a skill note or short demonstration, find creators by skill, ask questions, leave a review, and save posts for later.

## Run on Windows

Install Node.js 22.12 or newer and start MongoDB Community Server. Extract the ZIP, open the skillpulse folder in VS Code, and open two PowerShell terminals there.

**Terminal 1 — backend**

```powershell
cd backend
npm.cmd ci
npm.cmd run setup
npm.cmd start
```

Setup creates a private .env with a random signing secret and uses the local database named skillpulse. It preserves existing settings. For Atlas, change MONGODB_URI in that file before starting. If the connection to port 27017 is refused, start the MongoDB Windows service. Compass is a database viewer and requires a running server.

**Terminal 2 — frontend**

```powershell
cd frontend
npm.cmd ci
npm.cmd start
```

Open http://localhost:1234. Parcel forwards /api and /uploads to port 5000. The community starts empty. Create your account, choose Share a skill, and publish your first post. Create a second account in a private browser window to try likes, reviews, and comments.

## Features and design choices

- Share a text note or an MP4 (H.264) or WebM video of up to 69 seconds and 50 MiB. The server checks the uploaded file with ffprobe. Videos live in backend/uploads and their metadata lives in MongoDB.
- Edit posts, search by creator or keyword, filter by topic or format, and save posts privately.
- Edit your profile, select an experience level, or review another creator. Each reviewer gets one editable review per creator. Unrated creators display “No reviews yet.”
- Administrators can verify profiles and resolve reported posts. To grant this role, first register your own account, then run the following in backend and refresh the page.
  
  ```powershell
  npm.cmd run admin -- your-account@example.com
  ```
- Passwords are hashed. Sessions use an HTTP-only cookie. Members can change their password in Settings. Signing out invalidates existing sessions on all devices. Email-based password recovery is outside this version.
- The rebuild removes the old browser data simulator, demo identities, duplicate authentication screens, and Supabase configuration. It starts with a fresh database and does not migrate old accounts or media.

## Where to change things

| Location | Responsibility |
| --- | --- |
| frontend/src/pages | Feed, creator directory, profiles, editor, settings, moderation |
| frontend/src/components | Reusable post cards, navigation, reviews and session state |
| frontend/src/api/client.js | Axios requests and error messages |
| frontend/src/style.css | Desktop and mobile layouts |
| backend/routes | URL and permission for each operation |
| backend/controllers | Database reads and writes |
| backend/models | MongoDB schemas and indexes |
| backend/config/options.js | Topics, experience levels and report reasons |
| backend/middleware | Authentication, validation and errors |
| backend/video.js | Upload limits, media inspection and cleanup |

To follow one feature, start at CreatePost.jsx, follow the POST request to postRoutes.js and postController.js, then look at models/Post.js.

## Build and test

From frontend, run npm.cmd run build. Restart the backend after building and open http://localhost:5000 to use the compiled site. For deployment, use HTTPS, set NODE_ENV=production and FRONTEND_URL to the public site origin, and provide a persistent disk for UPLOAD_DIR. Back up both the database and video directory.

From backend, run npm.cmd test. The integration test uses a separate temporary MongoDB instance and downloads a MongoDB binary on first run. It does not use your project database.

## Install SkillPulse on a phone or laptop

Run `npm ci` and `npm run build` inside frontend. Start or restart backend
after the build. Serve frontend/dist, /api and /uploads from the same HTTPS
origin. Test locally at http://localhost:5000, not the Parcel development port.
Keep the existing database, environment variables and upload storage.

Open the site in a regular browser window. Select Install SkillPulse on the
login page or in the account menu. In Chrome or Edge you can also use the
address bar install icon. On iPhone use Safari → Share → Add to Home Screen.
On macOS Safari use File → Add to Dock.

Only the public offline notice is precached. Sign-in, posts, saved items and
videos require connectivity. Reopen the app online after a deployment.
