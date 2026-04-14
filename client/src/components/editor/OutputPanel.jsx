export default function OutputPanel({ output, loading }) {
  return (
    <section className="glass-panel side-panel">
      <div className="panel-title">Terminal Output</div>
      <pre className="terminal-output">{loading ? "Running..." : output || "No output yet."}</pre>
    </section>
  );
}
