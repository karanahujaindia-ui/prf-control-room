import { useEffect, useState } from 'react'

function formatRemaining(ms) {
  const abs = Math.abs(ms)
  const totalMin = Math.floor(abs / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  const sign = ms < 0 ? '+' : '-'
  return `${sign}${h}h ${m}m`
}

export default function Countdown({ deadline }) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  if (!deadline) return <span className="countdown ok">No SLA set</span>

  const diff = new Date(deadline).getTime() - now
  const breached = diff < 0

  return (
    <span className={`countdown ${breached ? 'breach' : 'ok'}`}>
      {breached ? 'SLA breached ' : 'SLA in '}
      {formatRemaining(diff)}
    </span>
  )
}
