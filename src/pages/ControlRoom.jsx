import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEPARTMENTS, defaultSlaFor } from '../lib/departments'
import IssueCard from '../components/IssueCard'

function deptLabel(key) {
  return DEPARTMENTS.find((d) => d.key === key)?.label || key
}

export default function ControlRoom() {
  const [issues, setIssues] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('active')
  const [assignState, setAssignState] = useState({}) // issueId -> { technician, slaMinutes }

  useEffect(() => {
    load()
    const channel = supabase
      .channel('issues-control-room')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, load)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function load() {
    setLoading(true)
    const [{ data: issueRows }, { data: techRows }] = await Promise.all([
      supabase
        .from('issues')
        .select('*, raised_by_profile:profiles!issues_raised_by_fkey(full_name), assigned_to_profile:profiles!issues_assigned_to_fkey(full_name)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'technician')
    ])

    setIssues(
      (issueRows || []).map((r) => ({
        ...r,
        department_label: deptLabel(r.department),
        raised_by_name: r.raised_by_profile?.full_name,
        assigned_to_name: r.assigned_to_profile?.full_name
      }))
    )
    setTechnicians(techRows || [])
    setLoading(false)
  }

  async function assign(issue) {
    const state = assignState[issue.id] || {}
    const technician = state.technician
    const slaMinutes = state.slaMinutes || defaultSlaFor(issue.priority)
    if (!technician) return

    const deadline = new Date(Date.now() + slaMinutes * 60000).toISOString()

    await supabase
      .from('issues')
      .update({
        assigned_to: technician,
        status: 'assigned',
        sla_deadline: deadline,
        assigned_at: new Date().toISOString()
      })
      .eq('id', issue.id)

    load()
  }

  const visibleIssues = issues.filter((i) => {
    if (filter === 'active') return !['resolved', 'closed'].includes(i.status)
    if (filter === 'breached')
      return !['resolved', 'closed'].includes(i.status) && i.sla_deadline && new Date(i.sla_deadline) < new Date()
    if (filter === 'unassigned') return i.status === 'open'
    return true
  })

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Control room</h1>
          <div className="sub">{visibleIssues.length} showing</div>
        </div>
      </div>
      <div className="content">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {[
            ['active', 'Active'],
            ['unassigned', 'Unassigned'],
            ['breached', 'Breached'],
            ['all', 'All']
          ].map(([key, label]) => (
            <button
              key={key}
              className={`btn ${filter === key ? '' : 'secondary'}`}
              style={{ padding: '8px 12px', fontSize: 13 }}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && <p className="eyebrow">Loading…</p>}

        {!loading && visibleIssues.length === 0 && (
          <div className="empty-state">
            <h3>Nothing here</h3>
            <p>No issues match this filter right now.</p>
          </div>
        )}

        {visibleIssues.map((issue) => (
          <IssueCard key={issue.id} issue={issue}>
            {issue.status === 'open' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'end' }}>
                <div>
                  <label style={{ marginBottom: 4 }}>Assign to</label>
                  <select
                    value={assignState[issue.id]?.technician || ''}
                    onChange={(e) =>
                      setAssignState((s) => ({ ...s, [issue.id]: { ...s[issue.id], technician: e.target.value } }))
                    }
                  >
                    <option value="">Select technician</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>{t.full_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ marginBottom: 4 }}>SLA (minutes)</label>
                  <input
                    type="number"
                    placeholder={String(defaultSlaFor(issue.priority))}
                    value={assignState[issue.id]?.slaMinutes || ''}
                    onChange={(e) =>
                      setAssignState((s) => ({
                        ...s,
                        [issue.id]: { ...s[issue.id], slaMinutes: Number(e.target.value) }
                      }))
                    }
                  />
                </div>
                <button className="btn" style={{ padding: '11px 14px' }} onClick={() => assign(issue)}>
                  Assign
                </button>
              </div>
            )}
          </IssueCard>
        ))}
      </div>
    </>
  )
}
