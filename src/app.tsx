import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Notes } from '../desktop/journal'
import { DEFAULT_SOLVE_LANGUAGE } from './language'
import { drills } from './drills'

declare const LEGAL_TEXT: string

function LegalNotices() {
  const modal = useRef<HTMLDialogElement>(null)
  return <>
    <p className="license">AGPL-3.0-or-later<br/>No warranty.</p>
    <button type="button" onClick={() => modal.current?.showModal()}>License and credits</button>
    <dialog ref={modal} aria-labelledby="license-title">
      <div className="line"><h2 id="license-title">License and credits</h2>
        <button onClick={() => modal.current?.close()}>Close</button></div>
      <p>You can modify and redistribute this software under the GNU AGPL, version 3 or later. It comes without warranty.</p>
      <pre>{LEGAL_TEXT}</pre>
    </dialog>
  </>
}

function Clock() {
  const [total, setTotal] = useState(0)
  const [start, setStart] = useState<number | null>(null)
  const [now, tick] = useState(0)
  useEffect(() => {
    if (start === null) return
    const id = setInterval(() => tick(performance.now()), 250)
    return () => clearInterval(id)
  }, [start])
  const seconds = Math.floor((total + (start === null ? 0 : now - start)) / 1000)
  const format = (n: number) => String(n).padStart(2, '0')
  return <div className="timer">
    <time>{format(Math.floor(seconds / 60))}:{format(seconds % 60)}</time>
    <button onClick={() => {
      const at = performance.now()
      tick(at)
      if (start === null) setStart(at)
      else { setTotal(total + at - start); setStart(null) }
    }}>{start === null ? total ? 'Resume' : 'Start timer' : 'Pause'}</button>
    <button aria-label="Reset practice timer" onClick={() => { setStart(null); setTotal(0) }}>Reset</button>
  </div>
}

function App() {
  const [drill, choose] = useState(drills[0])
  const [notes, update] = useState<Notes>({})
  const [ready, enable] = useState(false)
  const [status, show] = useState('Opening notebook…')
  const [dirty, mark] = useState(false)
  const [saving, busy] = useState(false)
  const revision = useRef(0)
  useEffect(() => {
    window.notebook.load().then(value => {
      update(value); enable(true); show('Ready')
    }).catch(() => show('Could not open encrypted notes. Check your OS keyring.'))
  }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])
  async function save() {
    if (!ready || saving) return
    const current = revision.current
    busy(true)
    try {
      await window.notebook.save(notes)
      if (revision.current === current) { mark(false); show('Saved on this device') }
    } catch { show('Save failed. Your changes are still in this window.') }
    finally { busy(false) }
  }
  return <>
    <header><strong><span className="mark">C</span> Cuebrim</strong>
      <span className="edition">Community</span><span className="dot">Offline practice</span></header>
    <div className="layout">
      <aside><h2>Practice set</h2>
        <nav>{drills.map((item, i) =>
          <button key={item.id} aria-current={item.id === drill.id ? 'page' : undefined}
            onClick={() => choose(item)}><span>0{i + 1}</span>{item.label}</button>
        )}</nav>
        <p>Write your approach, predict each result, then reveal the edge cases.</p>
        <LegalNotices />
      </aside>
      <main>
        <div className="line"><h2>{drill.label}</h2><Clock /></div>
        <h1>{drill.title}</h1>
        <p>{drill.task}</p><pre>{drill.sample}</pre>
        <div className="line"><label htmlFor="notes">Your approach</label>
          <small>{DEFAULT_SOLVE_LANGUAGE === 'cpp' ? 'C++' : DEFAULT_SOLVE_LANGUAGE} / plain text</small></div>
        <textarea id="notes" disabled={!ready} value={notes[drill.id] ?? ''} maxLength={32000}
          spellCheck={false} placeholder="// Outline your solution and time complexity…"
          onChange={e => {
            revision.current++
            update({ ...notes, [drill.id]: e.target.value }); mark(true); show('Unsaved changes')
          }} onKeyDown={e => {
            if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); void save() }
          }} />
        <div className="line"><small role="status">{status}</small>
          <button className="save" disabled={!ready || saving || !dirty} onClick={save}>Save notes</button></div>
        <h3>Check your edge cases</h3>
        <section key={drill.id}>{drill.cases.map(([question, answer]) =>
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section>
      </main>
    </div>
  </>
}
createRoot(document.getElementById('root')!).render(<App />)
