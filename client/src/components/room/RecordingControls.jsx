export default function RecordingControls({ recording, onStart, onStop }) {
  return (
    <section className="glass-panel side-panel">
      <div className="panel-title">Recording</div>
      <div className="recording-controls">
        {!recording ? (
          <button className="neon-button small" onClick={onStart}>
            Start Recording
          </button>
        ) : (
          <button className="neon-button danger small" onClick={onStop}>
            Stop & Save
          </button>
        )}
      </div>
      <p className="muted-text">
        Recording uses your browser screen-share permission and saves locally after stop.
      </p>
    </section>
  );
}
