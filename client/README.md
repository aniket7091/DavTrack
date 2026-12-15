# DevTrack client

This is the existing Create React App project. Copy .env.example to .env if missing, install with `npm ci`, start the API, then run `npm start`. The browser reads REACT_APP_API_URL at startup or build time. Never put credentials in client configuration.

Run `CI=true npm test -- --watchAll=false --runInBand` and `npm run build`. See the [root guide](../README.md) for database setup, workflows and security notes.
