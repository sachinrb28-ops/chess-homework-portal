"use client";

import { useMemo, useState } from "react";

type Task = { id: number; title: string; topic: string; student: string; coach: string; due: string; status: "Pending" | "Submitted" | "Reviewed"; difficulty: "Beginner" | "Intermediate" | "Advanced"; score?: number };

const initialTasks: Task[] = [
  { id: 1, title: "Checkmate in 2 moves", topic: "Tactics · Mate patterns", student: "Aarav Sharma", coach: "Coach Anirudh", due: "Today", status: "Pending", difficulty: "Beginner" },
  { id: 2, title: "Italian Game: opening principles", topic: "Opening · Italian Game", student: "Mira Patel", coach: "Coach Isha", due: "Today", status: "Submitted", difficulty: "Intermediate" },
  { id: 3, title: "Find the best move", topic: "Calculation · Candidate moves", student: "Vihaan Rao", coach: "Coach Arun", due: "Tomorrow", status: "Pending", difficulty: "Intermediate" },
  { id: 4, title: "Rook endgame basics", topic: "Endgame · Opposition", student: "Anaya Nair", coach: "Coach Manoj", due: "Tomorrow", status: "Reviewed", difficulty: "Advanced", score: 9 },
  { id: 5, title: "Knight fork challenge", topic: "Tactics · Forks", student: "Kabir Mehta", coach: "Coach Harish", due: "Dec 04", status: "Pending", difficulty: "Beginner" },
];

const initials = (name: string) => name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

export default function Home() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState("Overview");
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [student, setStudent] = useState("");
  const [due, setDue] = useState("Tomorrow");
  const [notice, setNotice] = useState("");

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesFilter = filter === "All" || task.status === filter;
    const matchesQuery = [task.title, task.student, task.coach, task.topic].join(" ").toLowerCase().includes(query.toLowerCase());
    const matchesNav = activeNav !== "Students" || task.student.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery && matchesNav;
  }), [tasks, filter, query, activeNav]);

  const pending = tasks.filter((task) => task.status === "Pending").length;
  const submitted = tasks.filter((task) => task.status === "Submitted").length;
  const reviewed = tasks.filter((task) => task.status === "Reviewed").length;

  function updateStatus(id: number, status: Task["status"]) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, status, score: status === "Reviewed" ? 10 : task.score } : task));
    setNotice(status === "Reviewed" ? "Homework reviewed successfully." : "Homework marked as submitted.");
    window.setTimeout(() => setNotice(""), 2600);
  }

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !student.trim()) return;
    setTasks((current) => [{ id: Math.max(0, ...current.map((task) => task.id)) + 1, title: title.trim(), topic: "New assignment · Chess practice", student: student.trim(), coach: "You", due, status: "Pending", difficulty: "Intermediate" }, ...current]);
    setTitle("");
    setStudent("");
    setDue("Tomorrow");
    setShowModal(false);
    setFilter("All");
    setActiveNav("Assignments");
    setNotice("New homework added to this demo dashboard.");
    window.setTimeout(() => setNotice(""), 3000);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActiveNav("Overview")}>
          <span className="brand-mark">♞</span>
          <span><strong>chess<span className="brand-accent">mate</span></strong><small>HOMEWORK PORTAL</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {[
            ["Overview", "▦"], ["Assignments", "♟"], ["Students", "♙"], ["Progress", "↗"],
          ].map(([label, icon]) => (
            <button key={label} className={activeNav === label ? "nav-item active" : "nav-item"} onClick={() => { setActiveNav(label); setFilter("All"); }}>
              <span className="nav-icon">{icon}</span>{label}
              {label === "Assignments" && <span className="nav-count">{tasks.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">✦</div><strong>Need a hand?</strong><p>Make every move count. Reach out to your academy admin.</p><button onClick={() => setNotice("Please contact your academy administrator for support.")}>Get support <span>↗</span></button></div>
          <div className="profile-row"><div className="profile-avatar">SB</div><div className="profile-copy"><strong>Academy Admin</strong><small>Brilliance Chess Academy</small></div><span className="profile-more">•••</span></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{activeNav}</strong></div>
          <div className="topbar-actions"><span className="today-label">TUESDAY, DECEMBER 1</span><button className="icon-button" aria-label="Notifications" onClick={() => setNotice("You're all caught up!")}>♧<i /></button><div className="top-avatar">SB</div></div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR ACADEMY AT A GLANCE</div><h1>{activeNav === "Overview" ? "Good morning, Coach!" : activeNav}</h1><p className="subheading">{activeNav === "Overview" ? "Here's what's happening with your chess homework today." : "Manage learning, assignments and student progress in one place."}</p></div>
            <button className="primary-button" onClick={() => setShowModal(true)}><span>＋</span> Create homework</button>
          </section>

          <section className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span className="stat-icon purple">♟</span><span className="stat-trend">THIS WEEK ↗</span></div><div className="stat-value">{tasks.length.toString().padStart(2, "0")}</div><div className="stat-label">Total assignments</div><div className="stat-foot">Across all active students</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon amber">◷</span><span className="stat-chip amber-chip">Needs attention</span></div><div className="stat-value">{pending.toString().padStart(2, "0")}</div><div className="stat-label">Pending homework</div><div className="stat-foot">Waiting for student submissions</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon blue">↥</span><span className="stat-chip blue-chip">In review</span></div><div className="stat-value">{submitted.toString().padStart(2, "0")}</div><div className="stat-label">Submitted for review</div><div className="stat-foot">Ready for coach feedback</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon green">✓</span><span className="stat-chip green-chip">Completed</span></div><div className="stat-value">{reviewed.toString().padStart(2, "0")}</div><div className="stat-label">Reviewed homework</div><div className="stat-foot">Feedback shared with students</div></article>
          </section>

          <section className="task-section">
            <div className="section-heading"><div><div className="eyebrow">KEEP THE MOMENTUM</div><h2>{activeNav === "Students" ? "Student activity" : "Homework overview"}</h2><p>Track assignments and keep every student moving forward.</p></div><button className="text-button" onClick={() => { setActiveNav("Assignments"); setFilter("All"); }}>View all assignments <span>→</span></button></div>
            <div className="task-toolbar"><div className="filter-tabs">{["All", "Pending", "Submitted", "Reviewed"].map((item) => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "filter-tab selected" : "filter-tab"}>{item}<span>{item === "All" ? tasks.length : tasks.filter((task) => task.status === item).length}</span></button>)}</div><label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search homework or student..." /></label></div>
            <div className="table-wrap"><table><thead><tr><th>ASSIGNMENT</th><th>STUDENT</th><th>COACH</th><th>DUE DATE</th><th>STATUS</th><th /></tr></thead><tbody>
              {visibleTasks.map((task) => <tr key={task.id}><td><div className="assignment-cell"><span className="assignment-symbol">♞</span><span><strong>{task.title}</strong><small>{task.topic}</small></span></div></td><td><div className="student-cell"><span className="student-avatar">{initials(task.student)}</span>{task.student}</div></td><td className="coach-name">{task.coach}</td><td className="due-date">{task.due}</td><td><span className={"status-pill " + task.status.toLowerCase()}><i />{task.status}</span></td><td><button className="row-action" aria-label={"Actions for " + task.title} onClick={() => updateStatus(task.id, task.status === "Pending" ? "Submitted" : task.status === "Submitted" ? "Reviewed" : "Pending")}>•••</button></td></tr>)}
              {visibleTasks.length === 0 && <tr><td colSpan={6} className="empty-state">No assignments match this view. Try another filter or create homework.</td></tr>}
            </tbody></table></div>
            <div className="table-footer"><span>Showing <strong>{visibleTasks.length}</strong> of <strong>{tasks.length}</strong> assignments</span><span className="demo-note">DEMO PREVIEW · SAMPLE DATA</span></div>
          </section>

          <section className="bottom-grid">
            <article className="insight-card"><div className="insight-icon">✦</div><div><div className="eyebrow">COACH'S CORNER</div><h3>Small steps. Strong players.</h3><p>Consistent practice builds confidence. Keep assignments focused, clear and fun.</p></div><span className="insight-chess">♞</span></article>
            <article className="quick-card"><div><div className="eyebrow">QUICK ACTION</div><h3>Ready for the next lesson?</h3><p>Create a fresh task for your students.</p></div><button onClick={() => setShowModal(true)}>＋ New homework</button></article>
          </section>
          <footer className="footer"><span>© 2026 Chessmate · Brilliance Chess Academy</span><span>LEARN · PRACTISE · IMPROVE</span></footer>
        </div>
      </section>

      {notice && <div className="toast">✓ &nbsp;{notice}</div>}
      {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}><section className="modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowModal(false)}>×</button><div className="eyebrow">NEW ASSIGNMENT</div><h2>Create homework</h2><p>Set a practice task for one of your students.</p><form onSubmit={addTask}><label>Homework title<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Rook and pawn endgames" /></label><label>Student name<input required value={student} onChange={(event) => setStudent(event.target.value)} placeholder="Enter student name" /></label><label>Due date<select value={due} onChange={(event) => setDue(event.target.value)}><option>Today</option><option>Tomorrow</option><option>Dec 04</option><option>Next week</option></select></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="primary-button">Create homework</button></div></form><small className="modal-disclaimer">This is a front-end preview. Assignments are not saved to a database yet.</small></section></div>}
    </main>
  );
}
