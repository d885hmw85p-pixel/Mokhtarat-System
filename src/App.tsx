import { Routes, Route, Navigate } from 'react-router-dom'
import { isConfigured } from './lib/supabase'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import Processing from './pages/Processing'
import Expenses from './pages/Expenses'
import Sales from './pages/Sales'
import CashOps from './pages/CashOps'
import SettingsPage from './pages/SettingsPage'

function Setup() {
  return (
    <div className="flex min-h-full items-center justify-center bg-slate-900 p-6 text-slate-100">
      <div className="card max-w-lg space-y-3 p-6 text-slate-700">
        <h1 className="text-xl font-bold text-slate-900">Almost there — connect Supabase</h1>
        <p className="text-sm">
          The app isn't connected to a database yet. Create a free Supabase project, run{' '}
          <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code>, then create a{' '}
          <code className="rounded bg-slate-100 px-1">.env</code> file (copy{' '}
          <code className="rounded bg-slate-100 px-1">.env.example</code>) with your project URL and
          anon key and restart the dev server.
        </p>
        <p className="text-sm">Full steps are in the README.</p>
      </div>
    </div>
  )
}

export default function App() {
  const { session, loading } = useAuth()

  if (!isConfigured) return <Setup />
  if (loading)
    return (
      <div className="flex min-h-full items-center justify-center text-slate-500">Loading…</div>
    )
  if (!session) return <Login />

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/processing" element={<Processing />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/cash" element={<CashOps />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
