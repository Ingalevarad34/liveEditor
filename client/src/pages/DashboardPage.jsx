import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../services/apiClient";
import RoomCard from "../components/dashboard/RoomCard";

export default function DashboardPage() {
  const [rooms, setRooms] = useState([]);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [mode, setMode] = useState("free");
  const [joinCode, setJoinCode] = useState("");
  const [githubRepoUrl, setGithubRepoUrl] = useState("");
  const [githubBranch, setGithubBranch] = useState("main");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const fetchRooms = async () => {
    try {
      const { data } = await apiClient.get("/rooms/my");
      setRooms(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load rooms");
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const createRoom = async () => {
    try {
      const payload = {
        title,
        language,
        mode
      };

      if (mode === "free") {
        payload.github = {
          repoUrl: githubRepoUrl,
          branch: githubBranch
        };
      }

      const { data } = await apiClient.post("/rooms", payload);
      navigate(`/room/${data.data.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create room");
    }
  };

  const joinRoom = async () => {
    try {
      await apiClient.post(`/rooms/${joinCode}/join`);
      navigate(`/room/${joinCode}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not join room");
    }
  };

  return (
    <main className="page dashboard-page">
      <section className="dashboard-grid dashboard-grid-wide">
        <div className="glass-panel section-block">
          <h2>Create Room</h2>
          <div className="form-stack">
            <input
              className="neon-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Room title"
            />

            <div className="inline-grid two-up">
              <select className="neon-input" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="free">Free Mode</option>
                <option value="challenge">Challenge Mode</option>
              </select>
              <select className="neon-input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
              </select>
            </div>

            {mode === "free" && (
              <div className="inline-grid two-up">
                <input
                  className="neon-input"
                  value={githubRepoUrl}
                  onChange={(e) => setGithubRepoUrl(e.target.value)}
                  placeholder="Optional GitHub repo URL"
                />
                <input
                  className="neon-input"
                  value={githubBranch}
                  onChange={(e) => setGithubBranch(e.target.value)}
                  placeholder="Branch"
                />
              </div>
            )}

            <div className="info-card subtle-card">
              {mode === "free"
                ? "Free mode is a shared live editor with room recording, voice, chat, and optional GitHub metadata attachment."
                : "Challenge mode adds multiple coding questions, per-question history, leaderboard, timer, and hidden test case analytics."}
            </div>

            <button className="neon-button" onClick={createRoom}>
              Create
            </button>
          </div>
        </div>

        <div className="glass-panel section-block">
          <h2>Join Room</h2>
          <div className="form-stack">
            <input
              className="neon-input"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter room code"
            />
            <button className="neon-button" onClick={joinRoom}>
              Join
            </button>
          </div>
        </div>
      </section>

      {error && <div className="error-banner dashboard-error">{error}</div>}

      <section className="rooms-list-section">
        <h2>Your Rooms</h2>
        <div className="rooms-grid">
          {rooms.length === 0 ? (
            <p className="muted-text">No rooms yet. Create your first room.</p>
          ) : (
            rooms.map((room) => <RoomCard key={room._id} room={room} />)
          )}
        </div>
      </section>
    </main>
  );
}
