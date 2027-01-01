import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const SAMPLE = 'Hi! We need a modern 5-page website with a contact form. Maybe a blog later. We need it by next Friday.'
const MARK = { confirmed: '✓ Confirmed', unclear: '? Unclear', missing: '! Missing' }
const CATEGORIES = ['Deliverable', 'Feature', 'Deadline', 'Budget', 'Content', 'Acceptance criteria', 'Out of scope']

function makeBrief(items) {
  const lines = CATEGORIES.map(c => {
    const found = items.filter(i => i.category === c && i.status === 'confirmed').map(i => i.label).join('; ')
    return `${c}: ${found || (c === 'Out of scope' ? 'None stated' : 'To be confirmed')}`
  })
  const open = items.filter(i => i.status !== 'confirmed').map(i => `- ${i.label}: to be confirmed`)
  return [...lines, '', 'Open points:', ...open].join('\n')
}

function Source({ text, items }) {
  const chars = Array.from(text), parts = []
  let at = 0
  items.filter(i => i.start !== null).sort((a, b) => a.start - b.start).forEach(i => {
    if (i.start < at) return
    parts.push(chars.slice(at, i.start).join(''))
    parts.push(
      <mark key={i.id} className={i.status} title={`${MARK[i.status]}: ${i.category}`}>
        {chars.slice(i.start, i.end).join('')}
      </mark>
    )
    at = i.end
  })
  return <p className="source">{parts}{chars.slice(at).join('')}</p>
}

function Copy({ text, label }) {
  const [msg, setMsg] = useState('')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setMsg('Copied ✓') }
    catch { setMsg('Copy failed') }
    setTimeout(() => setMsg(''), 2200)
  }
  return (
    <button className="btn btn-secondary" onClick={copy}>
      <span aria-live="polite">{msg || label}</span>
    </button>
  )
}

function App() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [brief, setBrief] = useState('')
  const [questions, setQuestions] = useState('')
  const [done, setDone] = useState({})
  const [tab, setTab] = useState('brief')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run() {
    if (!text.trim()) return setError('Paste a project request first.')
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setResult({ ...data, text })
      setBrief(makeBrief(data.items))
      setQuestions(data.questions.map((q, n) => `${n + 1}. ${q.text}`).join('\n'))
      setDone({})
      setTab('brief')
    } catch {
      setError('The request could not be analysed. Check that the server is running and try again.')
    }
    setBusy(false)
  }

  function clearAll() {
    setText('')
    setResult(null)
    setBrief('')
    setQuestions('')
    setDone({})
    setError('')
  }

  const checks = result?.items.filter(i => i.status === 'confirmed' && ['Deliverable', 'Feature'].includes(i.category)) || []
  const counts = result ? {
    confirmed: result.items.filter(i => i.status === 'confirmed').length,
    unclear: result.items.filter(i => i.status === 'unclear').length,
    missing: result.items.filter(i => i.status === 'missing').length,
  } : null

  return (
    <div className="shell">
      <header className="hero">
        <div className="brand-row">
          <div className="logo-mark" aria-hidden="true">B</div>
          <div>
            <h1>BriefReady</h1>
            <p className="subtitle">See what the client said, and what you still need to ask.</p>
          </div>
        </div>
        <span className="privacy-pill">
          <span className="dot" aria-hidden="true" />
          In-memory only · No storage
        </span>
      </header>

      <main>
        <section className="card input-card">
          <div className="label-row">
            <label htmlFor="req">Client’s request</label>
            <span className="counter">{text.length} / 5000</span>
          </div>
          <textarea
            id="req"
            rows="5"
            maxLength="5000"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste a chat message, email, or rough project inquiry here..."
          />
          <p className="note">Leave out passwords, payment details, and sensitive client information.</p>
          <div className="actions">
            <button className="btn btn-primary" onClick={run} disabled={busy}>
              {busy ? 'Analysing…' : result ? 'Analyse again' : 'Analyse request'}
            </button>
            <button className="btn btn-secondary" onClick={() => setText(SAMPLE)}>Use sample</button>
            {(text || result) && (
              <button className="btn btn-ghost" onClick={clearAll}>Clear</button>
            )}
          </div>
          {error && <p role="alert" className="alert alert-error">{error}</p>}
          {result && text !== result.text && (
            <p role="status" className="alert alert-warn">
              The request has changed. Click <strong>Analyse again</strong> to refresh results.
            </p>
          )}
        </section>

        {result && (
          <>
            <section className="stats-grid" aria-label="Analysis summary">
              <div className="stat-card stat-confirmed">
                <span className="stat-value">{counts.confirmed}</span>
                <span className="stat-label">✓ Confirmed</span>
              </div>
              <div className="stat-card stat-unclear">
                <span className="stat-value">{counts.unclear}</span>
                <span className="stat-label">? Unclear</span>
              </div>
              <div className="stat-card stat-missing">
                <span className="stat-value">{counts.missing}</span>
                <span className="stat-label">! Missing</span>
              </div>
            </section>

            <div className="columns">
              <section className="card">
                <h2>Original wording</h2>
                <Source text={result.text} items={result.items} />
                {result.unmatched.length > 0 && (
                  <div className="unmatched-box">
                    <h3>Not classified — review yourself</h3>
                    <ul>
                      {result.unmatched.map((u, n) => <li key={n}>{u}</li>)}
                    </ul>
                  </div>
                )}
              </section>

              <section className="card">
                <h2>Review breakdown</h2>
                <ul className="items">
                  {result.items.map(i => (
                    <li key={i.id}>
                      <span className={'tag ' + i.status}>{MARK[i.status]}</span>
                      <div className="item-body">
                        <strong>{i.category}{i.status !== 'missing' && `: ${i.label}`}</strong>
                        <small>{i.note}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="card output-card">
              <div className="tabs" role="tablist" aria-label="Generated outputs">
                <button
                  role="tab"
                  aria-selected={tab === 'brief'}
                  className={tab === 'brief' ? 'tab active' : 'tab'}
                  onClick={() => setTab('brief')}
                >
                  Draft brief
                </button>
                <button
                  role="tab"
                  aria-selected={tab === 'checklist'}
                  className={tab === 'checklist' ? 'tab active' : 'tab'}
                  onClick={() => setTab('checklist')}
                >
                  Checklist ({checks.length})
                </button>
                <button
                  role="tab"
                  aria-selected={tab === 'questions'}
                  className={tab === 'questions' ? 'tab active' : 'tab'}
                  onClick={() => setTab('questions')}
                >
                  Client questions ({result.questions.length})
                </button>
              </div>

              <div className="tab-panel">
                {tab === 'brief' && (
                  <>
                    <textarea
                      aria-label="Draft brief"
                      rows="11"
                      value={brief}
                      onChange={e => setBrief(e.target.value)}
                    />
                    <div className="actions">
                      <Copy text={brief} label="Copy brief" />
                    </div>
                  </>
                )}

                {tab === 'checklist' && (
                  <>
                    {checks.length ? (
                      <>
                        <div className="checklist">
                          {checks.map(i => (
                            <label className="check" key={i.id}>
                              <input
                                type="checkbox"
                                checked={!!done[i.id]}
                                onChange={e => setDone({ ...done, [i.id]: e.target.checked })}
                              />
                              <span className={done[i.id] ? 'checked-text' : ''}>{i.label}</span>
                            </label>
                          ))}
                        </div>
                        <div className="actions">
                          <Copy
                            text={checks.map(i => `[${done[i.id] ? 'x' : ' '}] ${i.label}`).join('\n')}
                            label="Copy checklist"
                          />
                        </div>
                      </>
                    ) : (
                      <p className="empty-state">No confirmed deliverables yet. Ask the client first.</p>
                    )}
                  </>
                )}

                {tab === 'questions' && (
                  <>
                    <textarea
                      aria-label="Client questions"
                      rows="9"
                      value={questions}
                      onChange={e => setQuestions(e.target.value)}
                    />
                    <div className="actions">
                      <Copy text={questions} label="Copy questions" />
                    </div>
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
