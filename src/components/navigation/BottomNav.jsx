import { useNavigate, useLocation } from 'react-router-dom'
import { Home, Ship, Package, MessageCircle, User, LayoutDashboard, Users, Megaphone } from 'lucide-react'

const customerTabs = [
  { path: '/home', icon: Home, label: 'Home' },
  { path: '/trips', icon: Ship, label: 'Trips' },
  { path: '/bookings', icon: Package, label: 'Bookings' },
  { path: '/messages', icon: MessageCircle, label: 'Messages' },
  { path: '/profile', icon: User, label: 'Profile' },
]

const adminTabs = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/admin/trips', icon: Ship, label: 'Trips' },
  { path: '/admin/bookings', icon: Package, label: 'Bookings' },
  { path: '/admin/messages', icon: MessageCircle, label: 'Messages' },
  { path: '/admin/profile', icon: User, label: 'Profile' },
]

export default function BottomNav({ isAdmin }) {
  const navigate = useNavigate()
  const location = useLocation()
  const tabs = isAdmin ? adminTabs : customerTabs

  return (
    <nav className="bottom-nav" id="bottom-navigation">
      {tabs.map(tab => {
        const isActive = location.pathname === tab.path || 
          (tab.path !== '/home' && tab.path !== '/admin' && location.pathname.startsWith(tab.path))
        const Icon = tab.icon
        return (
          <button
            key={tab.path}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(tab.path)}
            id={`nav-${tab.label.toLowerCase()}`}
          >
            <span className="nav-icon">
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
            </span>
            <span>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
