# NeonCode Live v3

A MERN starter for collaborative live coding rooms with:

- Free mode collaborative editor
- Challenge mode with multiple questions
- Judge0 run and submit flow
- Submission history, leaderboard, hidden analytics
- Host-only room controls, timer, role changes, kick member, end room
- Chat, live cursors, browser recording, voice chat signaling starter
- GitHub room attachment metadata for free mode exports

## Run

```bash
npm install
npm install -w client
npm install -w server
cp client/.env.example client/.env
cp server/.env.example server/.env
npm run dev
```

## Important

Voice chat and GitHub integration are starter implementations:
- voice chat uses browser WebRTC signaling and depends on microphone permissions plus peer-to-peer connectivity
- GitHub attachment stores repo metadata and generated file maps; automatic push still needs a secure OAuth or token flow

## Deployment Notes

- Frontend live URL: `https://liveeditor34.vercel.app`
- Backend `CLIENT_URL` should be set to `https://liveeditor34.vercel.app`
- If you deploy the backend on Render, set the service root directory to `server`, use `npm install` as the build command, and `npm start` as the start command
