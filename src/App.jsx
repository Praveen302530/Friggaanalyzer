import React, { useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowUpRight, CheckCircle2, ChevronRight,
  CircleHelp, Code2, FileCode2, FileSearch, FolderGit2, GitBranch,
  LayoutDashboard, Network, RefreshCw, Search, ShieldAlert, TestTube2
} from "lucide-react";

const API_URL = "http://localhost:4000";

function StatCard({ icon: Icon, label, value, hint, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={18} /></div>
      <div className="stat-copy">
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{hint}</small>
      </div>
    </article>
  );
}

function RiskPill({ risk }) {
  return <span className={`risk-pill ${(risk || "low").toLowerCase()}`}>{risk} risk</span>;
}

function DependencyMap({ graph, onSelect, selected }) {
  const nodes = graph?.nodes || [];
  const groups = [
    { title: "Changed files", depth: 0, className: "changed-node" },
    { title: "Direct impact", depth: 1, className: "direct-node" },
    { title: "Further impact", depth: 2, className: "indirect-node" }
  ];

  if (!nodes.length) {
    return <div className="empty-state"><Network size={28} /><b>No dependency map yet</b><span>Run repository analysis to build the impact view.</span></div>;
  }

  return (
    <div className="dependency-map">
      <div className="map-legend">
        <span><i className="legend-dot changed" /> Changed</span>
        <span><i className="legend-dot direct" /> Direct impact</span>
        <span><i className="legend-dot indirect" /> Further impact</span>
      </div>
      <div className="map-columns">
        {groups.map(group => {
          const items = nodes.filter(node =>
            group.depth === 2 ? node.depth >= 2 : node.depth === group.depth
          );
          return (
            <div className="map-column" key={group.title}>
              <div className="map-column-heading">{group.title}<span>{items.length}</span></div>
              {items.length === 0
                ? <div className="map-empty">No components</div>
                : items.map(node => (
                  <button
                    key={node.id}
                    className={`map-node ${group.className} ${selected?.id === node.id ? "selected" : ""}`}
                    onClick={() => onSelect(node)}
                  >
                    <Code2 size={15} />
                    <span><b>{node.label}</b><small>{node.path}</small></span>
                    <ChevronRight size={14} />
                  </button>
                ))}
            </div>
          );
        })}
      </div>
      <p className="map-note">Impact depth is inferred from source references. This is not a runtime execution trace.</p>
    </div>
  );
}

export default function App() {
  const [repoPath, setRepoPath] = useState("");
  const [manualFiles, setManualFiles] = useState("");
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");

  async function runAnalysis() {
    setLoading(true);
    setError("");
    try {
      const changedFiles = manualFiles
        .split("\\n")
        .map(value => value.trim())
        .filter(Boolean);

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoPath, changedFiles })
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Analysis failed.");

      setResult(payload);
      setSelected(payload.impacted[0] || null);
      setActivePage("Overview");
    } catch (err) {
      setError(`${err.message} Check that the backend is running and the path is correct.`);
    } finally {
      setLoading(false);
    }
  }

  const filteredImpacts = useMemo(() => {
    const items = result?.impacted || [];
    return items.filter(item =>
      `${item.name} ${item.path} ${item.category}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [result, search]);

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Impact map", icon: Network },
    { name: "Affected files", icon: FileSearch },
    { name: "Test coverage", icon: TestTube2 }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Activity size={21} /></div>
          <div><b>impact<span>radar</span></b><small>CODE0 FEATURE CONCEPT</small></div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <div className="workspace-item"><FolderGit2 size={16} /><span>Repository analysis</span><i /></div>

        <div className="sidebar-section-label nav-label">ANALYSIS</div>
        {navigation.map(item => (
          <button
            key={item.name}
            className={`nav-item ${activePage === item.name ? "active" : ""}`}
            onClick={() => setActivePage(item.name)}
          >
            <item.icon size={17} />{item.name}
            {activePage === item.name && <ChevronRight size={15} className="nav-chevron" />}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={16} /></div>
            <b>Prototype workspace</b>
            <p>Early concept for pre-change code impact analysis.</p>
          </div>
          <div className="profile-row"><div className="avatar">CR</div><div><b>Developer workspace</b><small>Local analysis mode</small></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">Workspace <ChevronRight size={14} /> <b>Change Impact Radar</b></div>
          <div className="topbar-right"><span className="local-status"><i /> Local engine</span><div className="avatar avatar-small">CR</div></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">PRE-CHANGE INTELLIGENCE</div>
              <h1>Change Impact Radar</h1>
              <p>Understand what could be affected before you change code.</p>
            </div>
            <button className="primary-button" onClick={runAnalysis} disabled={loading || !repoPath.trim()}>
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              {loading ? "Analyzing..." : "Run analysis"}
            </button>
          </div>

          <section className="repository-panel">
            <div className="repository-panel-heading">
              <div className="panel-symbol"><GitBranch size={17} /></div>
              <div><b>Repository connection</b><small>Analyze a local Java repository on this computer</small></div>
              <span className="connected-label"><i /> LOCAL</span>
            </div>
            <label className="path-input">
              <FolderGit2 size={17} />
              <input
                value={repoPath}
                onChange={event => setRepoPath(event.target.value)}
                placeholder="Absolute path, e.g. C:\\Users\\YourName\\spring-petclinic"
              />
            </label>
            <div className="manual-input-wrap">
              <label htmlFor="changed-files">Optional: changed Java file paths (one per line, relative to repository)</label>
              <textarea
                id="changed-files"
                rows="2"
                value={manualFiles}
                onChange={event => setManualFiles(event.target.value)}
                placeholder={"src/main/java/org/springframework/samples/petclinic/owner/OwnerController.java"}
              />
              <small>Leave blank to use files detected by Git status. If no changed files exist, demo seed files will be selected.</small>
            </div>
            {error && <div className="error-message"><AlertTriangle size={16} />{error}</div>}
          </section>

          {result && result.usingDemoSeed && (
            <div className="demo-notice"><AlertTriangle size={16} /><span><b>Demo mode:</b> No modified Java files were detected. The first two Java files were selected as sample seeds. Make a local Git change for a real working-tree analysis.</span></div>
          )}

          {!result ? (
            <div className="welcome-panel">
              <div className="welcome-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="radar-center"><Activity size={34} /></div><span className="orbit-point point-one" /><span className="orbit-point point-two" /><span className="orbit-point point-three" /></div>
              <div className="welcome-copy"><div className="eyebrow">READY WHEN YOU ARE</div><h2>See the ripple effect of a code change.</h2><p>Connect a Java repository to scan source files, detect potential dependencies and identify tests that may need attention.</p><div className="welcome-steps"><span><CheckCircle2 size={15} /> Local source analysis</span><span><CheckCircle2 size={15} /> Dependency exploration</span><span><CheckCircle2 size={15} /> Test file suggestions</span></div></div>
            </div>
          ) : (
            <>
              <div className="summary-grid">
                <StatCard icon={FileCode2} label="Java files scanned" value={result.scannedFiles} hint="Source files inspected" tone="blue" />
                <StatCard icon={Network} label="Potentially impacted" value={result.summary.impactedComponents} hint="Changed + dependent files" tone="purple" />
                <StatCard icon={ShieldAlert} label="High risk" value={result.summary.high} hint="Prioritize review" tone="red" />
                <StatCard icon={TestTube2} label="Related tests" value={result.summary.relatedTests} hint="Test files to review" tone="green" />
              </div>

              {activePage === "Overview" && (
                <div className="two-column">
                  <section className="content-card">
                    <div className="card-heading"><div><h3>Impact overview</h3><p>Potentially affected components by impact depth</p></div><span className="subtle-tag">LIVE ANALYSIS</span></div>
                    <DependencyMap graph={result.graph} selected={selected} onSelect={setSelected} />
                  </section>
                  <section className="content-card selected-card">
                    <div className="card-heading"><div><h3>Component details</h3><p>Inspect why a component appears in the report</p></div></div>
                    {selected ? (
                      <>
                        <div className="detail-file-icon"><FileCode2 size={20} /></div>
                        <h2 className="detail-title">{selected.label || selected.name}</h2>
                        <p className="detail-path">{selected.path}</p>
                        <RiskPill risk={selected.risk} />
                        <div className="detail-divider" />
                        <div className="detail-label">WHY IT IS INCLUDED</div>
                        {(result.impacted.find(item => item.name === selected.id || item.name === selected.name)?.reasons || ["Selected dependency node"]).map(reason => <div className="reason-box" key={reason}>{reason}</div>)}
                        <div className="detail-label method-label">DETECTED METHODS</div>
                        <div className="method-list">
                          {(result.impacted.find(item => item.name === selected.id || item.name === selected.name)?.methods || []).slice(0, 6).map(method => <span key={method}>{method}()</span>)}
                          {!selected.methods?.length && <span className="muted-text">No methods extracted</span>}
                        </div>
                      </>
                    ) : <div className="empty-state">Select a node to inspect its details.</div>}
                  </section>
                </div>
              )}

              {activePage === "Impact map" && (
                <section className="content-card">
                  <div className="card-heading"><div><h3>Dependency impact map</h3><p>Explore potential relationships around changed files</p></div></div>
                  <DependencyMap graph={result.graph} selected={selected} onSelect={setSelected} />
                </section>
              )}

              {activePage === "Affected files" && (
                <section className="content-card">
                  <div className="card-heading"><div><h3>Affected components</h3><p>Search and inspect all files in the impact report</p></div><span className="subtle-tag">{filteredImpacts.length} FILES</span></div>
                  <div className="search-box"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search class, file or category..." /></div>
                  <div className="table-wrap"><table><thead><tr><th>COMPONENT</th><th>TYPE</th><th>IMPACT DEPTH</th><th>RISK</th></tr></thead><tbody>
                    {filteredImpacts.map(item => <tr key={item.path} onClick={() => setSelected({ ...item, id: item.name, label: item.name })}><td><div className="file-cell"><FileCode2 size={16} /><span><b>{item.name}</b><small>{item.path}</small></span></div></td><td>{item.category}</td><td>{item.depth === 0 ? "Changed" : `Level ${item.depth}`}</td><td><RiskPill risk={item.risk} /></td></tr>)}
                    {!filteredImpacts.length && <tr><td colSpan="4" className="no-results">No matching components.</td></tr>}
                  </tbody></table></div>
                </section>
              )}

              {activePage === "Test coverage" && (
                <section className="content-card">
                  <div className="card-heading"><div><h3>Test files to review</h3><p>Tests that reference changed or impacted class names</p></div><span className="subtle-tag">{result.relatedTests.length} SUGGESTIONS</span></div>
                  {result.relatedTests.length ? <div className="test-list">{result.relatedTests.map(test => <div className="test-row" key={test.path}><div className="test-icon"><TestTube2 size={17}/></div><div><b>{test.name}</b><small>{test.path}</small></div><span className="review-tag">{test.relevance}</span></div>)}</div> : <div className="empty-state"><TestTube2 size={27}/><b>No related tests identified</b><span>Try selecting a different changed file or review the repository's test naming conventions.</span></div>}
                </section>
              )}

              <section className="notes-panel">
                <div className="notes-heading"><CircleHelp size={16}/><b>Analysis notes and limitations</b></div>
                {result.notes.map(note => <p key={note}>{note}</p>)}
              </section>
            </>
          )}

          <footer className="footer"><span>CHANGE IMPACT RADAR · PRODUCT CONCEPT PROTOTYPE</span><span>Built for developer workflow exploration</span></footer>
        </div>
      </main>
    </div>
  );
}
