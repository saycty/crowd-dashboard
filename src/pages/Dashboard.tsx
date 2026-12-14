import { useEffect, useState } from 'react'
import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { getDemographics, getDwell, getFootfall, getOccupancy, getSites, Range, Site } from '../api'
import { useLive } from '../live'

const DAY = 86_400_000

// The brief doesn't pin down the bucket field names, so read the common ones.
const firstArray = (d: unknown): Record<string, any>[] =>
  Array.isArray(d) ? d : (Object.values(d as object).find(Array.isArray) as any[]) ?? []
const bucketTime = (b: Record<string, any>) => b.fromUtc ?? b.hourUtc ?? b.utc ?? b.timestamp ?? b.hour
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function change(now: number, before: number) {
  if (!before) return null
  return Math.round(((now - before) / before) * 100)
}

function Stat({ label, value, delta }: { label: string; value: string; delta: number | null }) {
  return (
    <div className="card stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      {delta !== null && (
        <span className={delta >= 0 ? 'up' : 'down'}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}% vs yesterday
        </span>
      )}
    </div>
  )
}

export default function Dashboard() {
  const [sites, setSites] = useState<Site[]>([])
  const [siteId, setSiteId] = useState<string>()
  const [stats, setStats] = useState({ footfall: 0, prevFootfall: 0, dwell: 0, prevDwell: 0 })
  const [occ, setOcc] = useState<{ time: string; value: number }[]>([])
  const [demo, setDemo] = useState<{ time: string; male: number; female: number }[]>([])
  const [error, setError] = useState('')
  const live = useLive(siteId)

  useEffect(() => {
    getSites()
      .then((s) => { setSites(s); setSiteId(s[0]?.siteId) })
      .catch(() => setError('Could not load sites'))
  }, [])

  useEffect(() => {
    if (!siteId) return
    const start = new Date().setHours(0, 0, 0, 0)
    const now = Date.now()
    const today: Range = { siteId, fromUtc: start, toUtc: now }
    const yesterday: Range = { siteId, fromUtc: start - DAY, toUtc: now - DAY }

    Promise.all([
      getFootfall(today), getFootfall(yesterday), getDwell(today), getDwell(yesterday),
      getOccupancy(today), getDemographics(today),
    ])
      .then(([f, pf, d, pd, o, g]) => {
        setStats({
          footfall: f.footfall, prevFootfall: pf.footfall,
          dwell: d.avgDwellMinutes, prevDwell: pd.avgDwellMinutes,
        })
        setOcc(firstArray(o).map((b) => ({
          time: hhmm(bucketTime(b)),
          value: Math.round(b.avgOccupancy ?? b.avg ?? b.occupancy ?? b.count ?? 0),
        })))
        setDemo(firstArray(g).map((b) => ({
          time: hhmm(bucketTime(b)), male: b.male ?? 0, female: b.female ?? 0,
        })))
      })
      .catch(() => setError('Could not load analytics'))
  }, [siteId])

  const total = demo.reduce((a, b) => ({ male: a.male + b.male, female: a.female + b.female }), { male: 0, female: 0 })
  const pie = [{ name: 'Male', value: total.male }, { name: 'Female', value: total.female }]
  const liveNow = live.occupancy ?? occ[occ.length - 1]?.value ?? 0

  return (
    <>
      <div className="row">
        <h2>Overview</h2>
        <select value={siteId ?? ''} onChange={(e) => setSiteId(e.target.value)}>
          {sites.map((s) => <option key={s.siteId} value={s.siteId}>{s.name}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="grid3">
        <Stat label="Live occupancy" value={String(liveNow)} delta={null} />
        <Stat label="Today's footfall" value={String(stats.footfall)} delta={change(stats.footfall, stats.prevFootfall)} />
        <Stat label="Avg dwell time" value={`${Math.round(stats.dwell)} min`} delta={change(stats.dwell, stats.prevDwell)} />
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Occupancy today</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={occ}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" /><YAxis /><Tooltip />
              <Area dataKey="value" name="People" stroke="#2563eb" fill="#bfdbfe" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Demographics today</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={demo}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" /><YAxis /><Tooltip /><Legend />
              <Line dataKey="male" name="Male" stroke="#2563eb" dot={false} />
              <Line dataKey="female" name="Female" stroke="#db2777" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Gender split</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" label>
                <Cell fill="#2563eb" /><Cell fill="#db2777" />
              </Pie>
              <Legend /><Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Live alerts</h3>
          {live.alerts.length === 0 && <p className="muted">Waiting for activity…</p>}
          <ul className="alerts">
            {live.alerts.map((a) => (
              <li key={a.at} className={a.severity}>
                <strong>{a.action}</strong> · {a.zoneName} <span className="muted">{hhmm(a.at)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
