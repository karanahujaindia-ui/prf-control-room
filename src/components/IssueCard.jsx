import Countdown from './Countdown'

const STATUS_LABEL = {
  open: 'Open',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed'
}

const STATUS_CLASS = {
  open: 'open',
  assigned: 'assigned',
  in_progress: 'progress',
  resolved: 'resolved',
  closed: 'resolved'
}

export default function IssueCard({ issue, children }) {
  const breached =
    issue.sla_deadline &&
    !['resolved', 'closed'].includes(issue.status) &&
    new Date(issue.sla_deadline).getTime() < Date.now()

  return (
    <div className={`punch-tag ${breached ? 'is-breach' : ''}`} style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div className="eyebrow">
            {issue.department_label}
            {issue.sub_area ? ` · ${issue.sub_area}` : ''}
          </div>
          <div style={{ fontWeight: 600, fontSize: 15, marginTop: 2 }}>{issue.asset || 'Unspecified asset'}</div>
        </div>
        <span className={`stamp ${STATUS_CLASS[issue.status]}`}>{STATUS_LABEL[issue.status]}</span>
      </div>

      <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '10px 0' }}>{issue.description}</p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span className="eyebrow">
          {issue.priority ? issue.priority.toUpperCase() : ''} · Raised by {issue.raised_by_name || '—'}
        </span>
        {issue.status !== 'resolved' && issue.status !== 'closed' && <Countdown deadline={issue.sla_deadline} />}
      </div>

      {issue.assigned_to_name && (
        <div className="eyebrow" style={{ marginTop: 6 }}>
          Assigned to {issue.assigned_to_name}
        </div>
      )}

      {children && <div style={{ marginTop: 12 }}>{children}</div>}
    </div>
  )
}
