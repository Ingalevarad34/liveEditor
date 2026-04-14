import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../services/apiClient";
import { getSocket } from "../services/socketClient";
import { editorLanguages, starterCode } from "../config/editorLanguages";
import { useAuthStore } from "../store/authStore";
import CodeEditor from "../components/editor/CodeEditor";
import OutputPanel from "../components/editor/OutputPanel";
import TestCasePanel from "../components/editor/TestCasePanel";
import ParticipantsList from "../components/room/ParticipantsList";
import RecordingControls from "../components/room/RecordingControls";
import useRecorder from "../hooks/useRecorder";
import useVoiceRoom from "../hooks/useVoiceRoom";

function getSnapshotKey(problemId, language) {
  return `${problemId}:${language}`;
}

function getProblemStarter(problem, language) {
  return problem?.starterCode?.[language] || starterCode[language] || starterCode.javascript;
}

function formatDuration(seconds) {
  const safe = Math.max(0, Number(seconds || 0));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function statusCopy(room) {
  if (!room?.isActive) return "Closed";
  return room.mode === "challenge" ? "Challenge room is live" : "Free room is live";
}

function useAudioMount(remoteStreams) {
  const audioRefs = useRef({});

  useEffect(() => {
    remoteStreams.forEach((item) => {
      const element = audioRefs.current[item.socketId];
      if (element && element.srcObject !== item.stream) {
        element.srcObject = item.stream;
      }
    });
  }, [remoteStreams]);

  return audioRefs;
}

export default function RoomPage() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const [room, setRoom] = useState(null);
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(starterCode.javascript);
  const [customInput, setCustomInput] = useState("");
  const [output, setOutput] = useState("");
  const [verdicts, setVerdicts] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [remoteCursors, setRemoteCursors] = useState([]);
  const [loadingRun, setLoadingRun] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [submissionHistory, setSubmissionHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerInput, setTimerInput] = useState(30);
  const [githubForm, setGithubForm] = useState({
    repoUrl: "",
    branch: "main",
    defaultFilePath: "",
    githubToken: ""
  });
  const [roomBanner, setRoomBanner] = useState("");
  const [localError, setLocalError] = useState("");
  const [loadingGithubSync, setLoadingGithubSync] = useState(false);
  const { recording, startRecording, stopRecording, downloadRecording } = useRecorder();

  const socket = useMemo(() => getSocket(), []);
  const isChallengeMode = room?.mode === "challenge";
  const activeProblem = room?.problems?.[room?.activeProblemIndex || 0] || null;
  const isHost = room?.host?._id === currentUser?._id;
  const isClosed = room ? !room.isActive : false;
  const inputPlaceholder =
    language === "java"
      ? "Type program input here only. Example: hello\nDo not write javac/java commands here."
      : "Type stdin here...";

  const {
    voiceEnabled,
    remoteStreams,
    voiceError,
    startVoice,
    stopVoice,
    toggleMute
  } = useVoiceRoom({
    socket,
    roomCode,
    participants,
    currentUserId: currentUser?._id
  });
  const audioRefs = useAudioMount(remoteStreams);

  const syncRoomState = (nextRoom, nextParticipants = participants) => {
    setRoom(nextRoom);
    setParticipants(nextParticipants || []);
    setMessages(nextRoom.chatMessages || []);
    setLanguage(nextRoom.language || "javascript");
    setTimerSeconds(nextRoom.timer?.remainingSec || 0);
    setGithubForm((prev) => ({
      ...prev,
      repoUrl: nextRoom.githubConnection?.repoUrl || "",
      branch: nextRoom.githubConnection?.branch || "main",
      defaultFilePath: nextRoom.githubConnection?.defaultFilePath || ""
    }));

    if (nextRoom.mode === "challenge") {
      const selectedProblem = nextRoom.problems?.[nextRoom.activeProblemIndex || 0];
      const snapshotKey = selectedProblem ? getSnapshotKey(selectedProblem._id, nextRoom.language || "javascript") : "";
      const savedCode = snapshotKey ? nextRoom.challengeSnapshots?.[snapshotKey] : "";
      setCode(savedCode || getProblemStarter(selectedProblem, nextRoom.language || "javascript"));
    } else {
      setCode(nextRoom.codeSnapshot || starterCode[nextRoom.language] || starterCode.javascript);
    }
  };

  const fetchRoom = async () => {
    const { data } = await apiClient.get(`/rooms/${roomCode}`);
    syncRoomState(data.data, data.data.members || []);
  };

  const fetchChallengeInsights = async () => {
    if (!isChallengeMode) return;
    const [historyRes, leaderboardRes, analyticsRes] = await Promise.all([
      apiClient.get(`/submissions/rooms/${roomCode}/history`),
      apiClient.get(`/submissions/rooms/${roomCode}/leaderboard`),
      apiClient.get(`/submissions/rooms/${roomCode}/analytics`)
    ]);
    setSubmissionHistory(historyRes.data.data);
    setLeaderboard(leaderboardRes.data.data);
    setAnalytics(analyticsRes.data.data);
  };

  useEffect(() => {
    fetchRoom().catch((err) => setLocalError(err.response?.data?.message || "Could not load room"));
  }, [roomCode]);

  useEffect(() => {
    if (room?.mode === "challenge") {
      fetchChallengeInsights().catch(() => {});
    }
  }, [room?.mode, roomCode]);

  useEffect(() => {
    socket.connect();
    socket.emit("room:join", { roomCode });

    socket.on("room:error", ({ message }) => {
      setLocalError(message || "Room error");
    });

    socket.on("room:state", ({ participants: nextParticipants, room: nextRoom }) => {
      syncRoomState(nextRoom, nextParticipants);
    });

    socket.on("editor:update", ({ code: nextCode, problemId, language: nextLanguage }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          language: nextLanguage || prev.language,
          challengeSnapshots: { ...(prev.challengeSnapshots || {}) }
        };

        if (prev.mode === "challenge" && problemId) {
          updated.challengeSnapshots[getSnapshotKey(problemId, nextLanguage || prev.language)] = nextCode;
        } else {
          updated.codeSnapshot = nextCode;
        }
        return updated;
      });
      setCode(nextCode);
    });

    socket.on("editor:languageUpdate", ({ language: nextLanguage, code: nextCode, problemId }) => {
      setLanguage(nextLanguage);
      setRoom((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          language: nextLanguage,
          challengeSnapshots: { ...(prev.challengeSnapshots || {}) }
        };
        if (prev.mode === "challenge" && problemId) {
          updated.challengeSnapshots[getSnapshotKey(problemId, nextLanguage)] = nextCode;
        } else {
          updated.codeSnapshot = nextCode;
        }
        return updated;
      });
      setCode(nextCode);
    });

    socket.on("editor:cursorUpdate", ({ userId, name, cursor }) => {
      setRemoteCursors((prev) => {
        const next = prev.filter((item) => item.userId !== userId);
        next.push({ userId, name, cursor });
        return next;
      });
    });

    socket.on("room:participants", ({ participants: nextParticipants }) => {
      setParticipants(nextParticipants);
    });

    socket.on("room:chatMessage", ({ message }) => {
      setMessages((prev) => [...prev, message].slice(-200));
    });

    socket.on("room:activeProblemChanged", ({ room: nextRoom }) => {
      syncRoomState(nextRoom, participants);
      setVerdicts([]);
      setOutput("");
      fetchChallengeInsights().catch(() => {});
    });

    socket.on("room:timerUpdated", ({ room: nextRoom, timer }) => {
      if (nextRoom) setRoom(nextRoom);
      if (timer) setTimerSeconds(timer.remainingSec || 0);
    });

    socket.on("room:roleUpdated", ({ room: nextRoom }) => {
      syncRoomState(nextRoom, participants);
    });

    socket.on("room:kicked", () => {
      navigate("/dashboard");
    });

    socket.on("room:forceStopRecording", async ({ reason }) => {
      if (recording) {
        const result = await stopRecording();
        if (result) {
          downloadRecording(result.url, `${roomCode}-session.webm`);
        }
      }
      setRoomBanner(reason || "Recording stopped because the room was closed.");
    });

    socket.on("room:ended", ({ room: nextRoom, reason }) => {
      syncRoomState(nextRoom, participants);
      setRoomBanner(reason || "This room has ended.");
    });

    return () => {
      socket.emit("room:leave", { roomCode });
      socket.off("room:error");
      socket.off("room:state");
      socket.off("editor:update");
      socket.off("editor:languageUpdate");
      socket.off("editor:cursorUpdate");
      socket.off("room:participants");
      socket.off("room:chatMessage");
      socket.off("room:activeProblemChanged");
      socket.off("room:timerUpdated");
      socket.off("room:roleUpdated");
      socket.off("room:kicked");
      socket.off("room:forceStopRecording");
      socket.off("room:ended");
      socket.disconnect();
    };
  }, [roomCode, socket, recording]);

  useEffect(() => {
    if (!room?.timer) return;

    setTimerSeconds(room.timer.remainingSec || 0);

    if (!room.timer.isRunning) return;

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [room?.timer?.isRunning, room?.timer?.remainingSec]);

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    if (!room || isClosed) return;

    setRoom((prev) => {
      if (!prev) return prev;
      if (prev.mode === "challenge" && activeProblem) {
        return {
          ...prev,
          challengeSnapshots: {
            ...(prev.challengeSnapshots || {}),
            [getSnapshotKey(activeProblem._id, language)]: nextCode
          }
        };
      }
      return { ...prev, codeSnapshot: nextCode };
    });

    socket.emit("editor:change", {
      roomCode,
      code: nextCode,
      language,
      problemId: activeProblem?._id
    });
  };

  const handleCursorChange = (cursor) => {
    socket.emit("editor:cursor", { roomCode, cursor });
  };

  const handleLanguageChange = (nextLanguage) => {
    if (!room || isClosed) return;

    let starter = starterCode[nextLanguage] || "";
    if (room.mode === "challenge" && activeProblem) {
      const key = getSnapshotKey(activeProblem._id, nextLanguage);
      starter = room.challengeSnapshots?.[key] || getProblemStarter(activeProblem, nextLanguage);
    }

    setLanguage(nextLanguage);
    setCode(starter);
    setRoom((prev) => (prev ? { ...prev, language: nextLanguage } : prev));

    socket.emit("editor:languageChange", {
      roomCode,
      language: nextLanguage,
      code: starter,
      problemId: activeProblem?._id
    });
  };

  const changeProblem = async (index) => {
    if (!isChallengeMode || index === room.activeProblemIndex || !isHost) return;
    try {
      await apiClient.put(`/rooms/${roomCode}/active-problem`, { index });
      socket.emit("room:activeProblemChange", { roomCode, index });
    } catch (err) {
      setOutput(err.response?.data?.message || "Could not switch problem");
    }
  };

  const runCode = async () => {
    setLoadingRun(true);
    setOutput("");
    try {
      const { data } = await apiClient.post("/execution/run", {
        roomCode,
        language,
        sourceCode: code,
        stdin: customInput
      });
      const nextOutput =
        data.data.stdout ||
        data.data.stderr ||
        data.data.compile_output ||
        data.data.message ||
        "Program finished with no visible output.";
      setOutput(nextOutput);
    } catch (err) {
      setOutput(err.response?.data?.message || "Run failed");
    } finally {
      setLoadingRun(false);
    }
  };

  const submitCode = async () => {
    setLoadingSubmit(true);
    try {
      const { data } = await apiClient.post("/execution/submit", {
        roomCode,
        language,
        sourceCode: code
      });

      setVerdicts(data.data.testCases || []);
      setOutput(data.data.summary);
      fetchChallengeInsights().catch(() => {});
    } catch (err) {
      setOutput(err.response?.data?.message || "Submit failed");
    } finally {
      setLoadingSubmit(false);
    }
  };

  const stopAndSaveRecording = async () => {
    const result = await stopRecording();
    if (!result) return;
    downloadRecording(result.url, `${roomCode}-session.webm`);

    try {
      await apiClient.post("/recordings/meta", {
        roomCode,
        mimeType: result.mimeType,
        fileName: `${roomCode}-session.webm`
      });
    } catch {
      // metadata is optional
    }
  };

  const sendChat = () => {
    if (!chatText.trim() || isClosed) return;
    socket.emit("chat:send", {
      roomCode,
      text: chatText
    });
    setChatText("");
  };

  const endRoom = async () => {
    try {
      await apiClient.put(`/rooms/${roomCode}/end`);
      socket.emit("room:end", { roomCode });
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not end room");
    }
  };

  const deleteRoom = async () => {
    const confirmed = window.confirm("Delete this closed room permanently?");
    if (!confirmed) return;

    try {
      await apiClient.delete(`/rooms/${roomCode}`);
      navigate("/dashboard");
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not delete room");
    }
  };

  const attachGithub = async () => {
    try {
      const { data } = await apiClient.put(`/rooms/${roomCode}/github`, {
        repoUrl: githubForm.repoUrl,
        branch: githubForm.branch,
        defaultFilePath: githubForm.defaultFilePath
      });
      syncRoomState(data.data, participants);
      setRoomBanner("GitHub repository details saved.");
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not save GitHub repository details");
    }
  };

  const syncGithub = async () => {
    setLoadingGithubSync(true);
    try {
      const { data } = await apiClient.put(`/rooms/${roomCode}/github/sync`, {
        repoUrl: githubForm.repoUrl,
        branch: githubForm.branch,
        defaultFilePath: githubForm.defaultFilePath,
        githubToken: githubForm.githubToken
      });
      syncRoomState(data.data.room, participants);
      setRoomBanner(`GitHub sync completed for ${data.data.pushedFiles.length} file(s).`);
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not sync room to GitHub");
    } finally {
      setLoadingGithubSync(false);
    }
  };

  const timerAction = async (action) => {
    try {
      const durationSec = Number(timerInput || 0) * 60;
      await apiClient.put(`/rooms/${roomCode}/timer`, {
        action,
        durationSec
      });
      socket.emit("room:timerAction", {
        roomCode,
        action,
        durationSec
      });
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not update timer");
    }
  };

  const makeHost = async (targetUserId) => {
    try {
      await apiClient.put(`/rooms/${roomCode}/role`, {
        targetUserId,
        role: "host"
      });
      socket.emit("room:roleUpdate", { roomCode, targetUserId, role: "host" });
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not update role");
    }
  };

  const kickMember = async (targetUserId) => {
    try {
      await apiClient.put(`/rooms/${roomCode}/kick`, { targetUserId });
      socket.emit("room:kickMember", { roomCode, targetUserId });
    } catch (err) {
      setLocalError(err.response?.data?.message || "Could not remove member");
    }
  };

  if (!room) {
    return (
      <main className="page">
        <div className="glass-panel section-block">Loading room...</div>
      </main>
    );
  }

  return (
    <main className="page room-page">
      {remoteStreams.map((item) => (
        <audio
          key={item.socketId}
          ref={(node) => {
            audioRefs.current[item.socketId] = node;
          }}
          autoPlay
          playsInline
        />
      ))}

      <section className="room-header glass-panel">
        <div>
          <div className="room-header-badges">
            <span className="room-mode-chip">{isChallengeMode ? "Challenge Mode" : "Free Mode"}</span>
            <span className={`tiny-pill ${isClosed ? "danger-pill" : ""}`}>{statusCopy(room)}</span>
          </div>
          <h2>{room.title}</h2>
          <p className="muted-text">
            Room code: {room.roomCode} · Host: {room.host?.name || "Unknown"}
          </p>
        </div>

        <div className="room-actions">
          <select
            className="neon-input small-input"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            disabled={isClosed}
          >
            {editorLanguages.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>

          <button className="neon-button small" onClick={runCode} disabled={loadingRun || isClosed}>
            {loadingRun ? "Running..." : "Run"}
          </button>

          {isChallengeMode && (
            <button className="neon-button small" onClick={submitCode} disabled={loadingSubmit || isClosed}>
              {loadingSubmit ? "Submitting..." : "Submit"}
            </button>
          )}

          {isHost && (
            isClosed ? (
              <button className="ghost-button danger" onClick={deleteRoom}>
                Delete Room
              </button>
            ) : (
              <button className="ghost-button danger" onClick={endRoom} disabled={isClosed}>
                End Room
              </button>
            )
          )}
        </div>
      </section>

      {(roomBanner || localError || voiceError) && (
        <div className={localError || voiceError ? "error-banner" : "success-banner"}>
          {localError || voiceError || roomBanner}
        </div>
      )}

      <section className="room-grid enhanced-room-grid">
        <aside className="left-column">
          {isChallengeMode ? (
            <>
              <div className="glass-panel side-panel">
                <div className="panel-title">Questions</div>
                <div className="question-stack">
                  {room.problems?.map((problem, index) => (
                    <button
                      key={problem._id}
                      className={`problem-tab ${index === room.activeProblemIndex ? "active" : ""}`}
                      onClick={() => changeProblem(index)}
                      disabled={!isHost || isClosed}
                    >
                      <span>{index + 1}. {problem.title}</span>
                      <span className="difficulty-pill">{problem.difficulty}</span>
                    </button>
                  ))}
                </div>
                {!isHost && (
                  <p className="muted-text small-note">Only the host can switch questions.</p>
                )}
              </div>

              <div className="glass-panel side-panel">
                <div className="panel-title">Problem</div>
                <h3>{activeProblem?.title}</h3>
                <p className="problem-description">{activeProblem?.description}</p>
                <div className="example-box">
                  <strong>Example Input</strong>
                  <pre>{activeProblem?.examples?.[0]?.input || "-"}</pre>
                </div>
                <div className="example-box">
                  <strong>Example Output</strong>
                  <pre>{activeProblem?.examples?.[0]?.output || "-"}</pre>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="glass-panel side-panel">
                <div className="panel-title">Free Mode</div>
                <h3>Collaborative coding space</h3>
                <p className="problem-description">
                  Members can edit and run code together, then sync the current room file straight into GitHub from this panel.
                </p>
              </div>

              <div className="glass-panel side-panel">
                <div className="panel-title">GitHub Attachment</div>
                {room.githubConnection?.repoUrl ? (
                  <div className="info-card">
                    <div><strong>Repo:</strong> {room.githubConnection.repoUrl}</div>
                    <div><strong>Branch:</strong> {room.githubConnection.branch || "main"}</div>
                    <div><strong>Default file:</strong> {room.githubConnection.defaultFilePath || "-"}</div>
                    <div><strong>Last sync:</strong> {room.githubConnection.lastSyncedAt ? new Date(room.githubConnection.lastSyncedAt).toLocaleString() : "Not synced yet"}</div>
                  </div>
                ) : (
                  <p className="muted-text">No GitHub repository connected yet.</p>
                )}

                {isHost && !isClosed && (
                  <div className="form-stack compact-stack">
                    <input
                      className="neon-input"
                      value={githubForm.repoUrl}
                      onChange={(e) => setGithubForm((prev) => ({ ...prev, repoUrl: e.target.value }))}
                      placeholder="GitHub repo URL"
                    />
                    <input
                      className="neon-input"
                      value={githubForm.branch}
                      onChange={(e) => setGithubForm((prev) => ({ ...prev, branch: e.target.value }))}
                      placeholder="Branch"
                    />
                    <input
                      className="neon-input"
                      value={githubForm.defaultFilePath}
                      onChange={(e) => setGithubForm((prev) => ({ ...prev, defaultFilePath: e.target.value }))}
                      placeholder="Target file path, e.g. src/Main.java"
                    />
                    <input
                      className="neon-input"
                      type="password"
                      value={githubForm.githubToken}
                      onChange={(e) => setGithubForm((prev) => ({ ...prev, githubToken: e.target.value }))}
                      placeholder="GitHub token with contents write access"
                    />
                    <div className="github-actions">
                      <button className="ghost-button tiny" onClick={attachGithub}>
                        Save Repo Details
                      </button>
                      <button className="neon-button small" onClick={syncGithub} disabled={loadingGithubSync}>
                        {loadingGithubSync ? "Syncing..." : "Sync Current Code"}
                      </button>
                    </div>
                    <p className="muted-text small-note">
                      Paste a repository URL or `git remote add origin ...` command. Leave the token blank to use `GITHUB_TOKEN` from the server `.env`.
                    </p>
                  </div>
                )}

                {room.githubConnection?.starterFiles?.length > 0 && (
                  <div className="starter-files">
                    <strong>Files ready for sync</strong>
                    {room.githubConnection.starterFiles.map((file) => (
                      <div className="starter-file-row" key={file.path}>
                        <span>{file.path}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <ParticipantsList
            participants={participants}
            currentUserId={currentUser?._id}
            isHost={isHost}
            onPromote={makeHost}
            onKick={kickMember}
          />
        </aside>

        <section className="center-column">
          <CodeEditor
            language={language}
            value={code}
            onChange={handleCodeChange}
            onCursorChange={handleCursorChange}
            remoteCursors={remoteCursors.filter((item) => item.userId !== currentUser?._id)}
            readOnly={isClosed}
          />
        </section>

        <aside className="right-column">
          <div className="glass-panel side-panel">
            <div className="panel-title">Custom Input</div>
            <textarea
              className="neon-textarea"
              rows="6"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder={inputPlaceholder}
              disabled={isClosed}
            />
          </div>

          <OutputPanel output={output} loading={loadingRun || loadingSubmit} />
          {isChallengeMode && <TestCasePanel verdicts={verdicts} />}

          <div className="glass-panel side-panel">
            <div className="panel-title">Timer</div>
            <div className="timer-display">{formatDuration(timerSeconds)}</div>
            {isHost ? (
              <>
                <input
                  className="neon-input"
                  type="number"
                  min="1"
                  value={timerInput}
                  onChange={(e) => setTimerInput(e.target.value)}
                  placeholder="Minutes"
                  disabled={isClosed}
                />
                <div className="panel-button-row">
                  <button className="neon-button small" onClick={() => timerAction("start")} disabled={isClosed}>
                    Start
                  </button>
                  <button className="ghost-button tiny" onClick={() => timerAction("pause")}>Pause</button>
                  <button className="ghost-button tiny" onClick={() => timerAction("resume")}>Resume</button>
                  <button className="ghost-button tiny" onClick={() => timerAction("reset")}>Reset</button>
                </div>
              </>
            ) : (
              <p className="muted-text">Host controls the room timer.</p>
            )}
          </div>

          <div className="glass-panel side-panel">
            <div className="panel-title">Voice Room</div>
            <div className="panel-button-row">
              {!voiceEnabled ? (
                <button className="neon-button small" onClick={startVoice} disabled={isClosed}>
                  Join Voice
                </button>
              ) : (
                <>
                  <button className="ghost-button tiny" onClick={toggleMute}>Toggle Mic</button>
                  <button className="ghost-button tiny danger" onClick={stopVoice}>Leave Voice</button>
                </>
              )}
            </div>
            <p className="muted-text">Remote audio streams: {remoteStreams.length}</p>
          </div>

          <RecordingControls recording={recording} onStart={startRecording} onStop={stopAndSaveRecording} />

          <div className="glass-panel side-panel">
            <div className="panel-title">Chat</div>
            <div className="chat-log">
              {messages.length === 0 ? (
                <p className="muted-text">No chat messages yet.</p>
              ) : (
                messages.slice(-20).map((message) => (
                  <div className="chat-message" key={message._id || `${message.name}-${message.createdAt}`}>
                    <strong>{message.name}:</strong> {message.text}
                  </div>
                ))
              )}
            </div>
            <div className="chat-input-row">
              <input
                className="neon-input"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type a message"
                disabled={isClosed}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendChat();
                }}
              />
              <button className="neon-button small" onClick={sendChat} disabled={isClosed}>
                Send
              </button>
            </div>
          </div>

          {isChallengeMode && (
            <>
              <div className="glass-panel side-panel">
                <div className="panel-title">Per-question submission history</div>
                <div className="mini-table">
                  {submissionHistory.length === 0 ? (
                    <p className="muted-text">No submissions yet.</p>
                  ) : (
                    submissionHistory.slice(0, 12).map((item) => (
                      <div className="history-row" key={item._id}>
                        <div>
                          <strong>{item.user?.name}</strong>
                          <div className="muted-text">{item.problem?.title}</div>
                        </div>
                        <div className="history-score">
                          <span className={item.verdict === "Accepted" ? "status-pass" : "status-fail"}>{item.verdict}</span>
                          <div>{item.passedCount}/{item.totalCount}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="glass-panel side-panel">
                <div className="panel-title">Leaderboard</div>
                <div className="mini-table">
                  {leaderboard.length === 0 ? (
                    <p className="muted-text">No leaderboard entries yet.</p>
                  ) : (
                    leaderboard.map((entry, index) => (
                      <div className="leaderboard-row" key={entry.userId}>
                        <div>
                          #{index + 1} <strong>{entry.name}</strong>
                        </div>
                        <div>
                          <div>{entry.score} pts</div>
                          <div className="muted-text">{entry.accepted} AC · {entry.accuracy}%</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="glass-panel side-panel">
                <div className="panel-title">Hidden test analytics</div>
                <div className="mini-table">
                  {analytics.length === 0 ? (
                    <p className="muted-text">No hidden test analytics yet.</p>
                  ) : (
                    analytics.map((item) => (
                      <div className="analytics-row" key={item.problemId}>
                        <strong>{item.title}</strong>
                        <div className="muted-text">
                          Hidden pass rate: {item.hiddenPassRate}% · Runs: {item.runs}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </aside>
      </section>
    </main>
  );
}
