import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { clearToken, getToken } from '../api'

export default function Layout() {
  const nav = useNavigate()
  if (!getToken()) return <Navigate to="/login" replace />

  function logout() {
    clearToken()
    nav('/login', { replace: true })
  }

  return (
    <>
      <header className="top">
        <strong>Crowd Management</strong>
        <nav>
          <NavLink to="/" end>Overview</NavLink>
          <NavLink to="/entries">Crowd Entries</NavLink>
        </nav>
        <button className="link" onClick={logout}>Log out</button>
      </header>
      <main className="page"><Outlet /></main>
    </>
  )
}
