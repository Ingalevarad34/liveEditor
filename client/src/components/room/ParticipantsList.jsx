export default function ParticipantsList({
  participants = [],
  currentUserId,
  isHost = false,
  onPromote,
  onKick
}) {
  return (
    <section className="glass-panel side-panel">
      <div className="panel-title">Participants</div>
      <div className="participant-stack">
        {participants.length === 0 ? (
          <p className="muted-text">No participants yet.</p>
        ) : (
          participants.map((participant) => {
            const isSelf = participant.userId === currentUserId;
            return (
              <div className="participant-row" key={participant.socketId || participant.userId}>
                <div className="participant-meta">
                  <div className="participant-name-row">
                    <span className={`presence-dot ${participant.speaking ? "speaking" : participant.micEnabled ? "online" : ""}`} />
                    <strong>{participant.name}</strong>
                    {participant.role === "host" && <span className="tiny-pill">Host</span>}
                    {isSelf && <span className="tiny-pill alt">You</span>}
                  </div>
                  <div className="participant-sub">
                    {participant.micEnabled ? "Mic on" : "Mic off"}
                  </div>
                </div>

                {isHost && !isSelf && (
                  <div className="participant-actions">
                    {participant.role !== "host" && (
                      <button className="ghost-button tiny" onClick={() => onPromote?.(participant.userId)}>
                        Make host
                      </button>
                    )}
                    <button className="ghost-button tiny danger" onClick={() => onKick?.(participant.userId)}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
