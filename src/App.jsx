import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/AuthContext'
import Login from './pages/Login'
import RaiseIssue from './pages/RaiseIssue'
import ControlRoom from './pages/ControlRoom'
import TechnicianJobs from './pages/TechnicianJobs'
import Records from './pages/Records'

const TABS = {
  supervisor: [
    { to: '/raise', label: 'Raise' },
    { to: '/records', label: 'Records' }
  ],
  control_room: [
    { to: '/control-room', label: 'Control room' },
    { to: '/records', label: 'Records' }
  ],
  technician: [
    { to: '/jobs', label: 'My jobs' },
    { to: '/records', label: 'Records' }
  ],
  admin: [
    { to: '/raise', label: 'Raise' },
    { to: '/control-room', label: 'Control room' },
    { to: '/jobs', label: 'My jobs' },
    { to: '/records', label: 'Records' }
  ]
}

function homeFor(role) {
  if (role === 'control_room') return '/control-room'
  if (role === 'technician') return '/jobs'
  if (role === 'admin') return '/raise'
  return '/raise'
}

export default function App() {
  const { session, profile, loading, signOut } = useAuth()

  if (loading) {
    return (
      <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <p className="eyebrow">Loading…</p>
      </div>
    )
  }

  if (!session || !profile) {
    return <Login />
  }

  const tabs = TABS[profile.role] || TABS.supervisor

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/raise" element={<RaiseIssue />} />
        <Route path="/control-room" element={<ControlRoom />} />
        <Route path="/jobs" element={<TechnicianJobs />} />
        <Route path="/records" element={<Records />} />
        <Route path="*" element={<Navigate to={homeFor(profile.role)} replace />} />
      </Routes>

      <nav className="tabbar">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.label}
          </NavLink>
        ))}
        <a href="#" onClick={(e) => { e.preventDefault(); signOut() }}>Sign out</a>
      </nav>
    </div>
  )
}
