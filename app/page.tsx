"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import PositionBoard from "../components/PositionBoard";

type Profile = { id: string; full_name: string; role: "admin" | "coach" | "student" | "parent"; coach_id?: string | null; parent_id?: string | null };
type Student = { id: string; full_name: string; coach_id?: string | null; parent_id?: string | null };
type Submission = { id: string; student_id: string; answer_text: string; attachment_url?: string | null; feedback: string | null; score: number | null; submitted_at: string; reviewed_at: string | null };
type Homework = {
  id: string; title: string; description: string; due_at: string | null; position_fen: string | null; created_at: string;
  assignment_students?: { student_id: string; student?: Student | Student[] | null }[];
  submissions?: Submission[];
};

function isValidFen(fen: string) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length !== 6 || !["w", "b"].includes(parts[1]) || !/^(-|K?Q?k?q?)$/.test(parts[2]) || !/^(-|[a-h][36])$/.test(parts[3]) || !/^\d+$/.test(parts[4]) || !/^[1-9]\d*$/.test(parts[5])) return false;
  const ranks = parts[0].split("/");
  return ranks.length === 8 && ranks.every(rank => {
    let count = 0;
    for (const c of rank) {
      if (/^[1-8]$/.test(c)) count += Number(c);
      else if (/^[prnbqkPRNBQK]$/.test(c)) count++;
      else return false;
    }
    return count === 8;
  });
}

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [tasks, setTasks] = useState<Homework[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [roster, setRoster] = useState<Profile[]>([]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [positionFen, setPositionFen] = useState("");
  const [due, setDue] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [answer, setAnswer] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [scores, setScores] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 3500); };
  const loadData = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data: p, error: profileError } = await supabase.from("profiles").select("id,full_name,role").eq("id", userId).single();
    if (profileError) { notify("Could not load your profile. Please refresh or contact the academy admin."); return; }
    setProfile(p as Profile);
    if (p.role === "admin") {
      const { data: people, error: peopleError } = await supabase.from("profiles").select("id,full_name,role,coach_id,parent_id").order("full_name");
      if (peopleError) notify(peopleError.message);
      setRoster((people || []) as Profile[]);
    }
    const { data: a, error: assignmentsError } = await supabase.from("assignments")
      .select("id,title,description,due_at,position_fen,created_at,assignment_students(student_id,student:profiles!assignment_students_student_id_fkey(id,full_name,coach_id,parent_id)),submissions(id,student_id,answer_text,attachment_url,feedback,score,submitted_at,reviewed_at)")
      .order("created_at", { ascending: false });
    if (assignmentsError) notify(assignmentsError.message);
    setTasks((a || []) as Homework[]);
    if (p.role === "coach" || p.role === "admin") {
      let rosterQuery = supabase.from("profiles").select("id,full_name,coach_id,parent_id").eq("role", "student");
      if (p.role === "coach") rosterQuery = rosterQuery.eq("coach_id", userId);
      const { data: roster, error: rosterError } = await rosterQuery.order("full_name");
      if (rosterError) notify(rosterError.message);
      setStudents((roster || []) as Student[]);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) loadData(data.session.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next?.user) loadData(next.user.id);
      else { setProfile(null); setTasks([]); setStudents([]); setRoster([]); }
    });
    return () => listener.subscription.unsubscribe();
  }, [loadData]);

  const isManager = profile?.role === "admin" || profile?.role === "coach";
  const taskRows = useMemo(() => tasks.flatMap(task => (task.assignment_students || []).filter(link => {
    const learner = Array.isArray(link.student) ? link.student[0] : link.student;
    if (profile?.role === "student") return link.student_id === session?.user?.id;
    if (profile?.role === "parent") return learner?.parent_id === session?.user?.id;
    if (profile?.role === "coach") return learner?.coach_id === session?.user?.id;
    return profile?.role === "admin";
  }).map(link => ({
    task,
    studentId: link.student_id,
    studentName: (Array.isArray(link.student) ? link.student[0]?.full_name : link.student?.full_name) || "Student",
    submission: (task.submissions || []).find(item => item.student_id === link.student_id)
  }))), [tasks, profile, session]);
  const counts = useMemo(() => {
    const submitted = taskRows.filter(row => !!row.submission).length;
    const reviewed = taskRows.filter(row => !!row.submission?.reviewed_at).length;
    return { total: taskRows.length, submitted, pending: taskRows.length - submitted, reviewed };
  }, [taskRows]);
  const visible = taskRows.filter(row => {
    const status = row.submission ? "Submitted" : "Pending";
    return (filter === "All" || filter === status) && (row.task.title + " " + row.task.description + " " + row.studentName).toLowerCase().includes(query.toLowerCase());
  });

  async function updateRosterPerson(person: Profile, patch: Partial<Profile>) {
    if (!supabase || profile?.role !== "admin") return;
    if (patch.role && patch.role !== "student") { patch = { ...patch, coach_id: null, parent_id: null }; }
    const { error } = await supabase.from("profiles").update(patch).eq("id", person.id);
    if (error) notify(error.message);
    else {
      notify("Roster record updated.");
      await loadData(session.user.id);
    }
  }

  async function authenticate(e: FormEvent) {
    e.preventDefault(); if (!supabase) return; setBusy(true);
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) notify(result.error.message);
    else if (authMode === "signup" && !result.data.session) notify("Account created. Check your email for a confirmation link before signing in.");
    else notify(authMode === "signup" ? "Account created." : "Welcome back.");
  }

  async function createHomework(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session?.user || studentIds.length === 0) return;
    if (positionFen.trim() && !isValidFen(positionFen)) { notify("That FEN position is invalid. Check all six FEN fields and board ranks."); return; }
    setBusy(true);
    const { data: item, error } = await supabase.from("assignments").insert({
      title, description, due_at: due ? new Date(due).toISOString() : null, position_fen: positionFen.trim() || null, created_by: session.user.id
    }).select("id").single();
    if (!error && item) {
      const link = await supabase.from("assignment_students").insert(studentIds.map(id => ({ assignment_id: item.id, student_id: id })));
      if (link.error) { await supabase.from("assignments").delete().eq("id", item.id); notify(link.error.message); }
      else { notify(`Homework assigned to ${studentIds.length} student${studentIds.length === 1 ? "" : "s"}.`); setShowCreate(false); setTitle(""); setDescription(""); setDue(""); setStudentIds([]); setPositionFen(""); await loadData(session.user.id); }
    } else notify(error?.message || "Could not create homework.");
    setBusy(false);
  }

  async function submitHomework(task: Homework) {
    if (!supabase || !session?.user) return;
    const selectedFile = files[task.id];
    if (!(answer[task.id] || "").trim() && !selectedFile) { notify("Add an answer or attach a file before submitting."); return; }
    setBusy(true);
    let attachmentPath: string | null = null;
    const previousAttachment = task.submissions?.find(item => item.student_id === session.user.id)?.attachment_url || null;
    if (selectedFile) {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      attachmentPath = `${session.user.id}/${task.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("homework-submissions").upload(attachmentPath, selectedFile, { contentType: selectedFile.type, upsert: false });
      if (uploadError) { notify(uploadError.message); setBusy(false); return; }
    }
    const { error } = await supabase.from("submissions").upsert({
      assignment_id: task.id, student_id: session.user.id, answer_text: answer[task.id] || "", attachment_url: attachmentPath || previousAttachment
    }, { onConflict: "assignment_id,student_id" });
    if (error) {
      if (attachmentPath) await supabase.storage.from("homework-submissions").remove([attachmentPath]);
      notify(error.message);
    } else {
      if (attachmentPath && previousAttachment && previousAttachment !== attachmentPath) await supabase.storage.from("homework-submissions").remove([previousAttachment]);
      notify("Your homework has been submitted.");
      setFiles(v => ({...v,[task.id]:null}));
      setAnswer(v => ({...v,[task.id]:""}));
      await loadData(session.user.id);
    }
    setBusy(false);
  }

  async function openAttachment(path: string) {
    if (!supabase) return;
    const { data, error } = await supabase.storage.from("homework-submissions").createSignedUrl(path, 60 * 5);
    if (error || !data?.signedUrl) { notify(error?.message || "Could not open attachment."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function reviewSubmission(task: Homework, submission: NonNullable<Homework["submissions"]>[number]) {
    if (!supabase || !session?.user) return;
    const raw = scores[submission.id];
    const score = raw === undefined || raw === "" ? null : Number(raw);
    if (score !== null && (!Number.isFinite(score) || score < 0 || score > 100)) { notify("Score must be between 0 and 100."); return; }
    const { error } = await supabase.from("submissions").update({
      feedback: feedback[submission.id] || "", score, reviewed_by: session.user.id, reviewed_at: new Date().toISOString()
    }).eq("id", submission.id);
    if (error) notify(error.message);
    else { notify("Feedback saved."); await loadData(session.user.id); }
  }

  if (!supabase) return <main className="auth-screen"><section className="auth-card"><h1>Chessmate</h1><p>Supabase environment variables are not configured.</p></section></main>;

  if (!session) return <main className="auth-screen"><section className="auth-card">
    <div className="auth-brand">♞ <span>chess<span>mate</span></span></div>
    <div className="eyebrow">BRILLIANCE CHESS ACADEMY</div>
    <h1>{authMode === "login" ? "Welcome back" : "Create your account"}</h1>
    <p>Sign in to manage chess homework and student progress.</p>
    <form onSubmit={authenticate}>
      {authMode === "signup" && <label>Full name<input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" /></label>}
      <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      <label>Password<input type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
      <button className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}</button>
    </form>
    <button className="auth-switch" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "New to Chessmate? Create an account" : "Already have an account? Sign in"}</button>
    {notice && <div className="auth-notice">{notice}</div>}
  </section></main>;

  if (!profile) return <main className="auth-screen"><section className="auth-card"><h1>Setting up your profile…</h1><p>If this takes longer than a few seconds, refresh the page.</p>{notice}</section></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">♞</span><span><strong>chess<span className="brand-accent">mate</span></strong><small>HOMEWORK PORTAL</small></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list"><a className="nav-item active" href="#overview">▦ &nbsp; Overview</a><a className="nav-item" href="#homework">♟ &nbsp; Assignments <span className="nav-count">{tasks.length}</span></a>{profile.role === "admin" && <a className="nav-item" href="#roster">♙ &nbsp; Students</a>}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">✦</div><strong>Brilliance Chess Academy</strong><p>Learn · Practise · Improve</p></div>
        <div className="profile-row"><div className="profile-avatar">{(profile.full_name || "CH").slice(0,2).toUpperCase()}</div><div className="profile-copy"><strong>{profile.full_name || session.user.email}</strong><small>{profile.role.toUpperCase()}</small></div><button className="signout" onClick={() => supabase?.auth.signOut()}>Log out</button></div></div>
    </aside>
    <section className="main-panel">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div><div className="topbar-actions"><span className="today-label">BRILLIANCE CHESS ACADEMY</span><button className="signout top-signout" onClick={() => supabase?.auth.signOut()}>Log out</button><div className="top-avatar">{(profile.full_name || "CH").slice(0,2).toUpperCase()}</div></div></header>
      <div className="content-wrap">
        <section className="welcome-row" id="overview"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR ACADEMY AT A GLANCE</div><h1>Hello, {profile.full_name.split(" ")[0] || "there"}!</h1><p className="subheading">{isManager ? "Create assignments and review your students' work." : "Here is your chess homework and feedback from your coach."}</p></div>
          {isManager && <button className="primary-button" onClick={() => setShowCreate(true)}>＋ Create homework</button>}</section>
        <section className="stats-grid">
          <article className="stat-card"><div className="stat-top"><span className="stat-icon purple">♟</span></div><div className="stat-value">{counts.total}</div><div className="stat-label">Total assignments</div><div className="stat-foot">Assigned to your account or linked students</div></article>
          <article className="stat-card"><div className="stat-top"><span className="stat-icon amber">◷</span></div><div className="stat-value">{counts.pending}</div><div className="stat-label">Awaiting submission</div><div className="stat-foot">Homework still in progress</div></article>
          <article className="stat-card"><div className="stat-top"><span className="stat-icon blue">↥</span></div><div className="stat-value">{counts.submitted}</div><div className="stat-label">Submitted</div><div className="stat-foot">Ready for coach review</div></article>
          <article className="stat-card"><div className="stat-top"><span className="stat-icon green">✓</span></div><div className="stat-value">{counts.reviewed}</div><div className="stat-label">Reviewed submissions</div><div className="stat-foot">Feedback recorded</div></article>
        </section>
        <section className="task-section" id="homework"><div className="section-heading"><div><div className="eyebrow">KEEP THE MOMENTUM</div><h2>Homework overview</h2><p>Real assignments stored securely in your academy portal.</p></div></div>
          <div className="task-toolbar"><div className="filter-tabs">{["All","Pending","Submitted"].map(f => <button key={f} onClick={() => setFilter(f)} className={filter === f ? "filter-tab selected" : "filter-tab"}>{f}</button>)}</div><label className="search-box">⌕ <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search homework..." /></label></div>
          <div className="table-wrap"><table><thead><tr><th>ASSIGNMENT</th>{isManager || profile.role === "parent" ? <th>STUDENT</th> : null}<th>DUE DATE</th><th>STATUS</th><th>WORK / FEEDBACK</th></tr></thead><tbody>
            {visible.map(({task,studentId,studentName,submission}) => <tr key={task.id + studentId}><td><div className="assignment-cell"><span className="assignment-symbol">♞</span><span><strong>{task.title}</strong><small>{task.description || "Chess practice"}</small></span></div>{task.position_fen && <div className="assignment-board"><PositionBoard fen={task.position_fen} /></div>}</td>
              {(isManager || profile.role === "parent") && <td>{studentName}</td>}
              <td className="due-date">{task.due_at ? new Date(task.due_at).toLocaleDateString() : "No due date"}</td>
              <td><span className={"status-pill " + (submission?.reviewed_at ? "reviewed" : submission ? "submitted" : "pending")}><i />{submission?.reviewed_at ? "Reviewed" : submission ? "Submitted" : "Pending"}</span></td>
              <td>{profile.role === "student" && !submission && <div className="inline-submit"><input value={answer[task.id] || ""} onChange={e => setAnswer(v => ({...v,[task.id]:e.target.value}))} placeholder="Your answer / notes" /><input aria-label="Attach homework file" type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={e => { const selected = e.target.files?.[0] || null; if (selected && selected.size > 10 * 1024 * 1024) { notify("File must be 10 MB or smaller."); e.target.value = ""; return; } setFiles(v => ({...v,[task.id]:selected})); }} /><button disabled={busy} onClick={() => submitHomework(task)}>Submit</button></div>}
                {submission && <div className="feedback-cell"><span>{submission.answer_text || "Submitted"}</span>{submission.attachment_url && <button className="attachment-link" onClick={() => openAttachment(submission.attachment_url!)}>View attachment ↗</button>}{submission.feedback && <small>Coach: {submission.feedback} {submission.score !== null ? " · Score: "+submission.score+"/100" : ""}</small>}</div>}
                {isManager && !submission && <span className="muted-cell">Awaiting student</span>}
                {isManager && submission && !submission.reviewed_at && <div className="review-inline"><input value={feedback[submission.id] || ""} onChange={e => setFeedback(v => ({...v,[submission.id]:e.target.value}))} placeholder="Feedback" /><input className="score-input" type="number" min="0" max="100" value={scores[submission.id] || ""} onChange={e => setScores(v => ({...v,[submission.id]:e.target.value}))} placeholder="/100" /><button onClick={() => reviewSubmission(task,submission)}>Review</button></div>}
                {isManager && submission?.reviewed_at && <span className="muted-cell">Reviewed · {submission.score ?? "No score"}/100</span>}
              </td></tr>)}
            {visible.length === 0 && <tr><td colSpan={isManager || profile.role === "parent" ? 5 : 4} className="empty-state">No homework here yet. {isManager ? "Create an assignment to get started." : "Your coach will add assignments here."}</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing <strong>{visible.length}</strong> assignments</span><span className="demo-note">LIVE DATABASE · ROLE-BASED ACCESS</span></div>
        </section>
        {profile.role === "admin" && <section className="task-section roster-section" id="roster">
          <div className="section-heading"><div><div className="eyebrow">ACADEMY MANAGEMENT</div><h2>Coach & student roster</h2><p>Manage registered accounts, roles and coach/parent relationships.</p></div><span className="status-pill reviewed">{roster.length} accounts</span></div>
          <div className="table-wrap"><table><thead><tr><th>NAME</th><th>ROLE</th><th>ASSIGNED COACH</th><th>LINKED PARENT</th></tr></thead><tbody>
            {roster.map(person => <tr key={person.id}>
              <td><div className="assignment-cell"><span className="student-avatar">{(person.full_name || "U").slice(0,1).toUpperCase()}</span><span><strong>{person.full_name || "Unnamed account"}</strong><small>{person.id.slice(0,8)}…</small></span></div></td>
              <td><select className="roster-select" value={person.role} onChange={e => updateRosterPerson(person,{role:e.target.value as Profile["role"]})}><option value="admin">Admin</option><option value="coach">Coach</option><option value="student">Student</option><option value="parent">Parent</option></select></td>
              <td><select className="roster-select" disabled={person.role !== "student"} value={person.coach_id || ""} onChange={e => updateRosterPerson(person,{coach_id:e.target.value || null})}><option value="">Not assigned</option>{roster.filter(p=>p.role==="coach").map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></td>
              <td><select className="roster-select" disabled={person.role !== "student"} value={person.parent_id || ""} onChange={e => updateRosterPerson(person,{parent_id:e.target.value || null})}><option value="">Not linked</option>{roster.filter(p=>p.role==="parent").map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></td>
            </tr>)}
            {roster.length===0 && <tr><td colSpan={4} className="empty-state">No registered accounts found yet.</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Accounts are created through the sign-up screen.</span><span>Role changes save immediately.</span></div>
        </section>}
        <footer className="footer"><span>© 2026 Chessmate · Brilliance Chess Academy</span><span>LEARN · PRACTISE · IMPROVE</span></footer>
      </div>
    </section>
    {notice && <div className="toast">✓ &nbsp;{notice}</div>}
    {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><section className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowCreate(false)}>×</button><div className="eyebrow">NEW ASSIGNMENT</div><h2>Create homework</h2><p>Assign a chess practice task to a student.</p><form onSubmit={createHomework}><label>Homework title<input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Rook and pawn endgames" /></label><label>Instructions<textarea required value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe what the student should practise" /></label><label>Optional chess position (FEN)<textarea value={positionFen} onChange={e => setPositionFen(e.target.value)} placeholder="Paste a FEN position to include a chessboard with this homework" /></label>{positionFen.trim() && (isValidFen(positionFen) ? <div className="position-preview"><PositionBoard fen={positionFen.trim()} /></div> : <small className="field-hint">Enter a valid six-field FEN to preview the board.</small>)}<label>Students<select required multiple size={Math.min(6, Math.max(3, students.length))} value={studentIds} onChange={e => setStudentIds(Array.from(e.target.selectedOptions, option => option.value))}>{students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select><small className="field-hint">Select one or more students. Use Ctrl (Windows) or tap to select multiple.</small></label><label>Due date<input type="date" value={due} onChange={e => setDue(e.target.value)} /></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "Saving..." : "Assign homework"}</button></div></form></section></div>}
  </main>;
}
