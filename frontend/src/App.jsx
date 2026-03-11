import { useState, useRef, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const API_KEY = import.meta.env.VITE_API_KEY || "";

function FileIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <rect x="8" y="4" width="24" height="32" rx="3" fill="#1a2a3a" stroke="#c8a96e" strokeWidth="1.5"/>
      <rect x="28" y="4" width="8" height="8" rx="1" fill="#c8a96e" opacity="0.4"/>
      <path d="M28 4 L36 12" stroke="#c8a96e" strokeWidth="1.5"/>
      <line x1="14" y1="20" x2="30" y2="20" stroke="#c8a96e" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="14" y1="25" x2="30" y2="25" stroke="#8a9aaa" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="14" y1="30" x2="22" y2="30" stroke="#8a9aaa" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="38" cy="38" r="8" fill="#c8a96e"/>
      <path d="M35 38 L37.5 40.5 L42 36" stroke="#0f1923" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M10 2 L11.2 8.8 L18 10 L11.2 11.2 L10 18 L8.8 11.2 L2 10 L8.8 8.8 Z" fill="#c8a96e"/>
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="2" y="4" width="14" height="10" rx="2" stroke="#c8a96e" strokeWidth="1.5"/>
      <path d="M2 6 L9 11 L16 6" stroke="#c8a96e" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [email, setEmail] = useState("");
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const fileRef = useRef();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  }, []);

  const handleSubmit = async () => {
    if (!file || !email) return;
    setStatus("loading");
    setError("");
    setResult(null);

    const form = new FormData();
    form.append("file", file);
    form.append("recipient_email", email);

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "X-API-Key": API_KEY },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Unknown error");
      setResult(data);
      setStatus("success");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  };

  const reset = () => {
    setFile(null);
    setEmail("");
    setStatus("idle");
    setResult(null);
    setError("");
  };

  return (
    <div style={styles.page}>
      {/* Noise texture overlay */}
      <div style={styles.noise} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logoRow}>
          <div style={styles.logoMark}>R</div>
          <span style={styles.logoText}>Rabbitt <span style={styles.logoAi}>AI</span></span>
        </div>
        <nav style={styles.nav}>
          <a href="#" style={styles.navLink}>Platform</a>
          <a href="#" style={styles.navLink}>Docs</a>
          <div style={styles.navBadge}>Q1 2026</div>
        </nav>
      </header>

      {/* Hero */}
      <main style={styles.main}>
        <div style={styles.eyebrow}>
          <SparkleIcon />
          <span>Sales Intelligence Suite</span>
        </div>
        <h1 style={styles.h1}>
          Turn Raw Data<br />
          <span style={styles.h1Gold}>Into Executive Briefs</span>
        </h1>
        <p style={styles.subtitle}>
          Upload your quarterly CSV or Excel file. Our AI engine distills thousands of rows
          into a boardroom-ready narrative — delivered directly to any inbox.
        </p>

        {/* Card */}
        <div style={styles.card}>
          {status === "success" ? (
            <SuccessPanel result={result} email={email} onReset={reset} />
          ) : (
            <>
              {/* Drop Zone */}
              <div
                style={{
                  ...styles.dropzone,
                  ...(dragging ? styles.dropzoneDragging : {}),
                  ...(file ? styles.dropzoneHasFile : {}),
                }}
                onClick={() => fileRef.current.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  style={{ display: "none" }}
                  onChange={(e) => setFile(e.target.files[0])}
                />
                <FileIcon />
                {file ? (
                  <div style={styles.fileInfo}>
                    <span style={styles.fileName}>{file.name}</span>
                    <span style={styles.fileSize}>{(file.size / 1024).toFixed(1)} KB</span>
                  </div>
                ) : (
                  <div style={styles.dropHint}>
                    <span style={styles.dropMain}>Drop your file here</span>
                    <span style={styles.dropSub}>CSV or XLSX · max 10 MB</span>
                  </div>
                )}
              </div>

              {/* Email Input */}
              <div style={styles.inputGroup}>
                <div style={styles.inputIcon}><MailIcon /></div>
                <input
                  type="email"
                  placeholder="Recipient email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  onFocus={(e) => Object.assign(e.target.style, styles.inputFocus)}
                  onBlur={(e) => Object.assign(e.target.style, { outline: "none", borderColor: "#2a3a4a" })}
                />
              </div>

              {/* Error */}
              {status === "error" && (
                <div style={styles.errorBox}>
                  ⚠ {error}
                </div>
              )}

              {/* Submit */}
              <button
                style={{
                  ...styles.btn,
                  ...((status === "loading" || !file || !email) ? styles.btnDisabled : {}),
                }}
                onClick={handleSubmit}
                disabled={status === "loading" || !file || !email}
              >
                {status === "loading" ? (
                  <LoadingDots />
                ) : (
                  <>
                    <SparkleIcon />
                    Generate & Send Brief
                  </>
                )}
              </button>

              <p style={styles.hint}>
                Your data is processed in-memory and never stored.
              </p>
            </>
          )}
        </div>

        {/* Feature Pills */}
        <div style={styles.pills}>
          {["AI Narrative Summary", "Email Delivery", "CSV & XLSX Support", "Rate-Limited API"].map(f => (
            <div key={f} style={styles.pill}>{f}</div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <span>© 2026 Rabbitt AI · Sales Insight Automator</span>
        <a href={`${API_BASE}/docs`} target="_blank" rel="noreferrer" style={styles.footerLink}>
          API Docs ↗
        </a>
      </footer>
    </div>
  );
}

function SuccessPanel({ result, email, onReset }) {
  return (
    <div style={styles.successPanel}>
      <div style={styles.successIcon}>✓</div>
      <h2 style={styles.successTitle}>Brief Dispatched</h2>
      <p style={styles.successSub}>Summary sent to <strong style={{ color: "#c8a96e" }}>{email}</strong></p>
      <div style={styles.statsRow}>
        <div style={styles.stat}>
          <span style={styles.statNum}>{result.rows_processed}</span>
          <span style={styles.statLabel}>Rows Processed</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statNum}>AI</span>
          <span style={styles.statLabel}>Generated</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statNum}>✉</span>
          <span style={styles.statLabel}>Delivered</span>
        </div>
      </div>
      {result.summary_preview && (
        <div style={styles.preview}>
          <div style={styles.previewLabel}>PREVIEW</div>
          <p style={styles.previewText}>{result.summary_preview}…</p>
        </div>
      )}
      <button style={styles.btn} onClick={onReset}>Analyze Another File</button>
    </div>
  );
}

function LoadingDots() {
  return (
    <span style={styles.dotsWrapper}>
      <span style={styles.dot1}>●</span>
      <span style={styles.dot2}>●</span>
      <span style={styles.dot3}>●</span>
      <span style={{ marginLeft: 10 }}>Generating Summary…</span>
    </span>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0b1520",
    color: "#e8e0d0",
    fontFamily: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
    position: "relative",
    overflow: "hidden",
  },
  noise: {
    position: "fixed",
    inset: 0,
    backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
    pointerEvents: "none",
    zIndex: 0,
  },
  header: {
    position: "relative",
    zIndex: 10,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 40px",
    borderBottom: "1px solid #1e2e3e",
  },
  logoRow: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 32, height: 32,
    background: "#c8a96e",
    color: "#0b1520",
    borderRadius: 6,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 700, fontSize: 16,
  },
  logoText: { fontSize: 18, fontWeight: 600, letterSpacing: "0.05em" },
  logoAi: { color: "#c8a96e" },
  nav: { display: "flex", alignItems: "center", gap: 24 },
  navLink: { color: "#8a9aaa", textDecoration: "none", fontSize: 14, letterSpacing: "0.04em" },
  navBadge: {
    background: "#1a2a3a",
    border: "1px solid #2a3a4a",
    borderRadius: 20,
    padding: "4px 12px",
    fontSize: 12,
    color: "#c8a96e",
    letterSpacing: "0.06em",
  },
  main: {
    position: "relative",
    zIndex: 10,
    maxWidth: 640,
    margin: "0 auto",
    padding: "60px 24px 40px",
    textAlign: "center",
  },
  eyebrow: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    background: "#1a2a3a",
    border: "1px solid #2a3a4a",
    borderRadius: 20,
    padding: "6px 16px",
    fontSize: 12,
    color: "#c8a96e",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    marginBottom: 24,
  },
  h1: {
    fontSize: "clamp(36px, 6vw, 54px)",
    fontWeight: 400,
    lineHeight: 1.15,
    margin: "0 0 20px",
    letterSpacing: "-0.01em",
  },
  h1Gold: { color: "#c8a96e", fontStyle: "italic" },
  subtitle: {
    fontSize: 16,
    color: "#8a9aaa",
    lineHeight: 1.7,
    margin: "0 auto 40px",
    maxWidth: 500,
  },
  card: {
    background: "#0f1923",
    border: "1px solid #1e2e3e",
    borderRadius: 16,
    padding: "32px",
    boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
  },
  dropzone: {
    border: "2px dashed #2a3a4a",
    borderRadius: 12,
    padding: "36px 24px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 16,
    marginBottom: 20,
    transition: "all 0.2s ease",
    background: "rgba(26,42,58,0.3)",
  },
  dropzoneDragging: {
    borderColor: "#c8a96e",
    background: "rgba(200,169,110,0.08)",
  },
  dropzoneHasFile: {
    borderColor: "#4a8a6a",
    borderStyle: "solid",
    background: "rgba(74,138,106,0.08)",
  },
  fileInfo: { textAlign: "center" },
  fileName: { display: "block", color: "#e8e0d0", fontWeight: 600, marginBottom: 4 },
  fileSize: { color: "#8a9aaa", fontSize: 13 },
  dropHint: { display: "flex", flexDirection: "column", gap: 6 },
  dropMain: { fontSize: 16, color: "#c8d0d8" },
  dropSub: { fontSize: 13, color: "#5a6a7a" },
  inputGroup: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#0b1520",
    border: "1.5px solid #2a3a4a",
    borderRadius: 10,
    padding: "0 16px",
    marginBottom: 16,
  },
  inputIcon: { flexShrink: 0 },
  input: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    color: "#e8e0d0",
    fontSize: 15,
    padding: "14px 0",
    fontFamily: "inherit",
  },
  inputFocus: { outline: "none", borderColor: "#c8a96e" },
  errorBox: {
    background: "rgba(200,80,80,0.12)",
    border: "1px solid rgba(200,80,80,0.3)",
    borderRadius: 8,
    padding: "12px 16px",
    color: "#e88a8a",
    fontSize: 14,
    marginBottom: 16,
    textAlign: "left",
  },
  btn: {
    width: "100%",
    background: "#c8a96e",
    color: "#0b1520",
    border: "none",
    borderRadius: 10,
    padding: "16px",
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: "0.04em",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    fontFamily: "inherit",
    transition: "opacity 0.15s",
  },
  btnDisabled: { opacity: 0.4, cursor: "not-allowed" },
  hint: { color: "#4a5a6a", fontSize: 12, marginTop: 12, marginBottom: 0 },
  dotsWrapper: { display: "flex", alignItems: "center" },
  dot1: { animation: "pulse 1.2s infinite 0s", opacity: 0.4 },
  dot2: { animation: "pulse 1.2s infinite 0.2s", opacity: 0.4 },
  dot3: { animation: "pulse 1.2s infinite 0.4s", opacity: 0.4, marginRight: 4 },
  pills: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 32,
  },
  pill: {
    background: "#1a2a3a",
    border: "1px solid #2a3a4a",
    borderRadius: 20,
    padding: "6px 14px",
    fontSize: 12,
    color: "#8a9aaa",
    letterSpacing: "0.04em",
  },
  successPanel: { textAlign: "center" },
  successIcon: {
    width: 60, height: 60,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #4a8a6a, #2a6a4a)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 28, margin: "0 auto 20px",
    boxShadow: "0 0 40px rgba(74,138,106,0.3)",
  },
  successTitle: { fontSize: 26, fontWeight: 400, margin: "0 0 8px", color: "#e8e0d0" },
  successSub: { color: "#8a9aaa", marginBottom: 28, fontSize: 15 },
  statsRow: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    marginBottom: 24,
    padding: "20px",
    background: "#0b1520",
    borderRadius: 12,
    border: "1px solid #1e2e3e",
  },
  stat: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4 },
  statNum: { fontSize: 24, color: "#c8a96e", fontWeight: 600 },
  statLabel: { fontSize: 11, color: "#5a6a7a", letterSpacing: "0.08em", textTransform: "uppercase" },
  statDivider: { width: 1, height: 40, background: "#1e2e3e" },
  preview: {
    background: "#0b1520",
    border: "1px solid #1e2e3e",
    borderRadius: 12,
    padding: "16px 20px",
    marginBottom: 24,
    textAlign: "left",
  },
  previewLabel: {
    fontSize: 10,
    color: "#c8a96e",
    letterSpacing: "0.12em",
    marginBottom: 10,
    fontWeight: 700,
  },
  previewText: { fontSize: 13, color: "#8a9aaa", lineHeight: 1.7, margin: 0 },
  footer: {
    position: "relative",
    zIndex: 10,
    textAlign: "center",
    padding: "24px 40px",
    borderTop: "1px solid #1a2a3a",
    fontSize: 13,
    color: "#4a5a6a",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLink: { color: "#c8a96e", textDecoration: "none", fontSize: 13 },
};
