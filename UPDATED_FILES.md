# Updated files in v3 regenerate

## Server
- server/src/models/Room.js
- server/src/services/room.service.js
- server/src/services/execution.service.js
- server/src/services/submission.service.js
- server/src/controllers/room.controller.js
- server/src/controllers/submission.controller.js
- server/src/routes/room.routes.js
- server/src/routes/submission.routes.js
- server/src/routes/index.js
- server/src/sockets/index.js
- server/src/app.js

## Client
- client/src/components/editor/CodeEditor.jsx
- client/src/components/editor/TestCasePanel.jsx
- client/src/components/room/ParticipantsList.jsx
- client/src/hooks/useRecorder.js
- client/src/hooks/useVoiceRoom.js
- client/src/pages/DashboardPage.jsx
- client/src/pages/RoomPage.jsx
- client/src/components/dashboard/RoomCard.jsx
- client/src/styles/globals.css

## Notes
- This regenerate adds a real room-end flow, timer controls, chat, live cursor broadcasting, host-only controls, role transfer, kick member, challenge leaderboard/history/analytics, GitHub metadata attachment for free rooms, and a WebRTC voice starter.
- GitHub push is still not automated. The room stores repo metadata and starter file maps so you can wire OAuth or a token flow later.
