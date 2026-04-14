import { Link } from "react-router-dom";
import { motion } from "framer-motion";

function ReactiveCard({ className = "", children, ...props }) {
  const handleMove = (event) => {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateX = ((y / rect.height) - 0.5) * -10;
    const rotateY = ((x / rect.width) - 0.5) * 10;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
    card.style.setProperty("--rotate-x", `${rotateX.toFixed(2)}deg`);
    card.style.setProperty("--rotate-y", `${rotateY.toFixed(2)}deg`);
  };

  const handleLeave = (event) => {
    const card = event.currentTarget;
    card.style.setProperty("--rotate-x", "0deg");
    card.style.setProperty("--rotate-y", "0deg");
    card.style.setProperty("--mouse-x", "50%");
    card.style.setProperty("--mouse-y", "50%");
  };

  return (
    <article
      {...props}
      className={`reactive-card ${className}`.trim()}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </article>
  );
}

export default function HomePage() {
  return (
    <main className="page page-home">
      <section className="hero-section glass-panel">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <span className="hero-tag">CodeOrbit Live</span>
          <h1>
            Code, interview, and practice inside one <span className="brand-glow">live collaboration hub</span>.
          </h1>
          <p className="hero-copy">
            CodeOrbit Live is a real-time coding platform built for student teams, mentors, interviewers,
            and developer communities. Create a shared room, write code together, run programs instantly,
            talk through solutions, and switch into challenge workflows when you need structured problem solving.
          </p>
          <div className="hero-highlights">
            <span className="tiny-pill">Live editor sync</span>
            <span className="tiny-pill">Challenge submissions</span>
            <span className="tiny-pill">Voice, chat, and recording</span>
            <span className="tiny-pill">GitHub-ready free rooms</span>
          </div>
          <div className="hero-actions">
            <Link to="/auth" className="neon-button">
              Get Started
            </Link>
            <Link to="/dashboard" className="ghost-button">
              Open Dashboard
            </Link>
          </div>
        </motion.div>
      </section>

      <section id="features" className="grid-three">
        <ReactiveCard className="glass-panel feature-card">
          <h3>Collaborative Free Rooms</h3>
          <p>
            Launch a flexible room for pair programming, teaching sessions, project debugging, or team practice
            with live editing, run output, participant presence, and optional GitHub sync details.
          </p>
        </ReactiveCard>
        <ReactiveCard className="glass-panel feature-card">
          <h3>Structured Challenge Rooms</h3>
          <p>
            Move into an interview-style environment with multiple coding questions, sample input and output,
            hidden checks, timed sessions, verdict tracking, and leaderboard visibility.
          </p>
        </ReactiveCard>
        <ReactiveCard className="glass-panel feature-card">
          <h3>Developer Identity</h3>
          <p>
            Build a stronger platform presence with your profile, skills, college, GitHub, and LinkedIn so
            collaborators and recruiters can understand who is in the room.
          </p>
        </ReactiveCard>
      </section>

      <section id="platform" className="dashboard-grid dashboard-grid-wide home-detail-grid">
        <ReactiveCard className="glass-panel section-block reactive-card-large">
          <h2>What makes the platform useful</h2>
          <div className="home-list">
            <div className="info-card">
              <strong>Everything happens in one room.</strong>
              <p>
                Editing, running code, chatting, voice discussion, recording, timers, and participant control
                all stay in the same workflow.
              </p>
            </div>
            <div className="info-card">
              <strong>Made for both learning and evaluation.</strong>
              <p>
                Use the same product for classroom collaboration, coding clubs, mock interviews, internal hiring,
                and daily practice.
              </p>
            </div>
            <div className="info-card">
              <strong>Fast setup for teams.</strong>
              <p>
                Create a room in seconds, share the room code, and let participants join without complicated
                onboarding or local setup.
              </p>
            </div>
          </div>
        </ReactiveCard>

        <ReactiveCard id="use-cases" className="glass-panel section-block reactive-card-large">
          <h2>Best for</h2>
          <div className="home-use-cases">
            <ReactiveCard className="feature-card compact-card">
              <h3>Interview practice</h3>
              <p>Run realistic coding rounds with timer controls, hidden tests, and reviewable submissions.</p>
            </ReactiveCard>
            <ReactiveCard className="feature-card compact-card">
              <h3>College coding clubs</h3>
              <p>Host shared problem-solving sessions where members can learn, talk, and code together live.</p>
            </ReactiveCard>
            <ReactiveCard className="feature-card compact-card">
              <h3>Mentorship and tutoring</h3>
              <p>Guide learners through code in real time while keeping examples, output, and discussion visible.</p>
            </ReactiveCard>
            <ReactiveCard className="feature-card compact-card">
              <h3>Team collaboration</h3>
              <p>Use free rooms for collaborative debugging, code reviews, demos, and quick GitHub-linked sessions.</p>
            </ReactiveCard>
          </div>
        </ReactiveCard>
      </section>

      <ReactiveCard className="glass-panel section-block home-room-section reactive-card-large">
        <h2>What you can do inside a coding room</h2>
        <p className="hero-copy room-section-copy">
          Every room is designed to support real coding sessions, not just static problem statements. Teams can
          write together, run code with input, discuss ideas live, and manage the session from one shared workspace.
        </p>

        <div className="home-room-grid">
          <ReactiveCard className="feature-card compact-card">
            <h3>Live code collaboration</h3>
            <p>Participants edit the same codebase in real time with shared room activity and instant updates.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Run code with custom input</h3>
            <p>Test logic quickly using stdin support and review terminal output without leaving the room.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Switch languages easily</h3>
            <p>Move between supported programming languages based on the room format or the problem you are solving.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Voice and chat together</h3>
            <p>Talk through ideas with voice while keeping text chat available for links, notes, and quick feedback.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Timer and session control</h3>
            <p>Hosts can manage timed rounds, moderate participants, and keep coding sessions organized and focused.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Recording and replay support</h3>
            <p>Capture coding sessions for review, mentoring, interview feedback, or sharing with your team later.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>Challenge workflows</h3>
            <p>Use submissions, hidden test cases, question switching, verdicts, and leaderboard tracking in challenge rooms.</p>
          </ReactiveCard>
          <ReactiveCard className="feature-card compact-card">
            <h3>GitHub-connected free rooms</h3>
            <p>Attach repository details and sync room code to GitHub when your collaboration needs to move back into a project.</p>
          </ReactiveCard>
        </div>
      </ReactiveCard>
    </main>
  );
}
