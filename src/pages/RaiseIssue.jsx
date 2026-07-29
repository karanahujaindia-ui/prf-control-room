import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../lib/AuthContext'
import { DEPARTMENTS, PRIORITIES } from '../lib/departments'

export default function RaiseIssue() {
  const { profile } = useAuth()
  const [department, setDepartment] = useState(profile?.department || DEPARTMENTS[0].key)
  const [subArea, setSubArea] = useState('')
  const [asset, setAsset] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const deptConfig = DEPARTMENTS.find((d) => d.key === department)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.from('issues').insert({
      department,
      sub_area: subArea || null,
      asset,
      description,
      priority,
      raised_by: profile.id,
      status: 'open'
    })

    setSubmitting(false)
    if (error) {
      setError(error.message)
    } else {
      setSuccess(true)
      setAsset('')
      setDescription('')
      setSubArea('')
      setPriority('medium')
      setTimeout(() => setSuccess(false), 3000)
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Flag an issue</h1>
          <div className="sub">{profile?.full_name}</div>
        </div>
      </div>
      <div className="content">
        {success && (
          <div className="card" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
            Issue sent to control room.
          </div>
        )}
        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Department</label>
            <select value={department} onChange={(e) => { setDepartment(e.target.value); setSubArea('') }}>
              {DEPARTMENTS.map((d) => (
                <option key={d.key} value={d.key}>{d.label}</option>
              ))}
            </select>
          </div>

          {deptConfig.subAreas.length > 0 && (
            <div className="field">
              <label>Sub-area</label>
              <select value={subArea} onChange={(e) => setSubArea(e.target.value)}>
                <option value="">Select sub-area</option>
                {deptConfig.subAreas.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label>Machine / asset</label>
            <input
              value={asset}
              onChange={(e) => setAsset(e.target.value)}
              placeholder="e.g. Wire drawing machine 3"
              required
            />
          </div>

          <div className="field">
            <label>What's wrong</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Describe the issue — what you noticed, when it started"
              required
            />
          </div>

          <div className="field">
            <label>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
          </div>

          <button className="btn" type="submit" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Sending…' : 'Send to control room'}
          </button>
        </form>
      </div>
    </>
  )
}
