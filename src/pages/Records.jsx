import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEPARTMENTS } from '../lib/departments'
import IssueCard from '../components/IssueCard'

function deptLabel(key) {
  return DEPARTMENTS.find((d) => d.key === key)?.label || key
}

function toCsv(rows) {
  const headers = [
    'id', 'department', 'sub_area', 'asset', 'description', 'priority', 'status',
    'raised_by', 'assigned_to', 'created_at', 'assigned_at', 'sla_deadline',
    'resolved_at', 'resolution_note'
  ]
  const lines = [headers.join(',')]
  for (const r of rows) {
    const vals = headers.map((h) => {
      const raw = h === 'raised_by' ? r.raised_by_name : h === 'assigned_to' ? r.assigned_to_name : r[h]
      const cell = (raw ?? '').toString().replace(/"/g, '""')
      return `"${cell}"`
    })
    lines.push(vals.join(','))
  }
  return lines.join('\n')
}

export default function Records() {
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState('all')

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('issues')
      .select('*, raised_by_profile:profiles!issues_raised_by_fkey(full_name), assigned_to_profile:profiles!issues_assigned_to_fkey(full_name)')
      .order('created_at', { ascending: false })
      .limit(500)

    setIssues(
      (data || []).map((r) => ({
        ...r,
        department_label: deptLabel(r.department),
        raised_by_name: r.raised_by_profile?.full_name,
        assigned_to_name: r.assigned_to_profile?.full_name
      }))
    )
    setLoading(false)
  }

  const filtered = issues.filter((i) => {
    if (department !== 'all' && i.department !== department) return false
    if (status !== 'all' && i.status !== status) return false
    return true
  })

  function exportCsv() {
    const csv = toCsv(filtered)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prf-maintenance-records-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Records</h1>
          <div className="sub">{filtered.length} of {issues.length}</div>
        </div>
        <button className="btn secondary" style={{ padding: '8px 12px', fontSize: 13 }} onClick={exportCsv}>
          Export CSV
        </button>
      </div>
      <div className="content">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="all">All departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.key} value={d.key}>{d.label}</option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {loading && <p className="eyebrow">Loading…</p>}
        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <h3>No records</h3>
            <p>Nothing matches these filters.</p>
          </div>
        )}
        {filtered.map((issue) => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
    </>
  )
}
