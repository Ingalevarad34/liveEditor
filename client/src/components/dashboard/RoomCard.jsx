import { Link } from "react-router-dom";

export default function RoomCard({ room }) {
  return (
    <article className="glass-panel room-card room-card-extended">
      <div className="room-card-meta">
        <h3>{room.title}</h3>
        <p>Room code: {room.roomCode}</p>
        <p>Mode: <span className="mode-pill">{room.mode === "challenge" ? "Challenge" : "Free"}</span></p>
        <p>Language: {room.language}</p>
        {room.mode === "challenge" && <p>Questions: {room.problems?.length || 0}</p>}
        {room.mode === "free" && room.githubConnection?.repoUrl && (
          <p className="muted-text">Repo attached</p>
        )}
        <p>Status: <span className={room.isActive ? "status-pass" : "status-fail"}>{room.isActive ? "Active" : "Closed"}</span></p>
      </div>
      <Link className="neon-button small" to={`/room/${room.roomCode}`}>
        {room.isActive ? "Enter Room" : "View Room"}
      </Link>
    </article>
  );
}
