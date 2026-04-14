export default function TestCasePanel({ verdicts = [] }) {
  return (
    <section className="glass-panel side-panel">
      <div className="panel-title">Test Cases</div>
      <div className="verdict-list">
        {verdicts.length === 0 ? (
          <p className="muted-text">No test case results yet.</p>
        ) : (
          verdicts.map((item, index) => (
            <div className="verdict-row detailed" key={`${item.name}-${index}`}>
              <span>
                {item.name}
                {item.hidden && <span className="tiny-pill alt">Hidden</span>}
              </span>
              <span className={item.passed ? "status-pass" : "status-fail"}>
                {item.passed ? "Passed" : "Failed"}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
