import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

export default function TopBar({ title, showBack = false, rightAction = null }) {
  const navigate = useNavigate()
  return (
    <header className="topbar">
      {showBack ? (
        <button className="topbar-action" onClick={() => navigate(-1)} aria-label="Go back">
          <ChevronLeft size={24} />
        </button>
      ) : <div style={{ width: 40 }} />}
      <span className="topbar-title">{title}</span>
      {rightAction || <div style={{ width: 40 }} />}
    </header>
  )
}
