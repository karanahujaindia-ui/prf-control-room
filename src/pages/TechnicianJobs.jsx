import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../lib/AuthContext'
import { DEPARTMENTS } from '../lib/departments'
import IssueCard from '../components/IssueCard'

function deptLabel(key) {
  return DEPARTMENTS.find((d) => d.key === key)?.label || key
}

export default function TechnicianJobs() {
  const { profile } = useAuth()
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState({})

  useEffect(() => {
    load()
    const channel = supabase
      .channel('issues-technician')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, load)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [profile])

  async function load() {
    if (!profile) return
    setLoading(true)
    const { data } = await supabase
      .from('issues')
      .select('*, raised_by_profile:profiles!issues_raised_by_fkey(full_name)')
      .eq('assigned_to', profile.id)
      .in('status', ['assigned', 'in_progress'])
      .order('sla_deadline', { ascending: true })

    setIssues(
      (data || []).map((r) => ({
        ...r,
        department_label: deptLabel(r.department),
        raised_by_name: r.raised_by_profile?.full_name
      }))
    )
    setLoading(false)
  }

  async function start(issue) {
    await supabase.from('issues').update({ status: 'in_progress' }).eq('id', issue.id)
    load()
  }

  async function resolve(issue) {
    await supabase
      .from('issues')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
        resolution_note: notes[issue.id] || null
      })
      .eq('id', issue.id)
    load()
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>My jobs</h1>
          <div className="sub">{profile?.full_name}</div>
        </div>
      </div>
      <div className="content">
        {loading && <p className="eyebrow">Loading…</p>}
        {!loading && issues.length === 0 && (
          <div className="empty-state">
            <h3>All clear</h3>
            <p>No jobs assigned to you right now.</p>
          </div>
        )}
        {issues.map((issue) => (
          <IssueCard key={issue.id} issue={issue}>
            {issue.status === 'assigned' && (
              <button className="btn secondary" onClick={() => start(issue)}>Start job</button>
            )}
            {issue.status === 'in_progress' && (
              <div>
                <div className="field">
                  <label>Resolution note</label>
                  <textarea
                    rows={2}
                    value={notes[issue.id] || ''}
                    onChange={(e) => setNotes((n) => ({ ...n, [issue.id]: e.target.value }))}
                    placeholder="What was done to fix it"
                  />
                </div>
                <button className="btn" onClick={() => resolve(issue)}>Mark resolved</button>
              </div>
            )}
          </IssueCard>
        ))}
      </div>
    </>
  )
}
