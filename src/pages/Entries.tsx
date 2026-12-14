import { useEffect, useState } from 'react'
import { EntriesPage, getEntries, getSites } from '../api'

const DAY = 86_400_000

export default function Entries() {
  const [page, setPage] = useState(1)
  const [data, setData] = useState<EntriesPage>()
  const [error, setError] = useState('')

  const [siteId, setSiteId] = useState<string>()

  useEffect(() => {
    getSites()
      .then((s) => setSiteId(localStorage.getItem('cms_site') ?? s[0]?.siteId))
      .catch(() => setError('Could not load sites'))
  }, [])

  useEffect(() => {
    if (!siteId) return
    let cancelled = false
    setError('')
    getEntries({ siteId, fromUtc: Date.now() - 7 * DAY, toUtc: Date.now() }, page)
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setError('Could not load entries'))
    return () => { cancelled = true }
  }, [siteId, page])

  return (
    <>
      <h2>Crowd Entries</h2>
      {error && <p className="banner">{error}</p>}
      {!data && !error && <p className="empty">Loading…</p>}
      {data && data.records.length === 0 && <p className="empty">No entries in the last 7 days</p>}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Gender</th><th>Zone</th><th>Entry</th><th>Exit</th><th>Dwell</th></tr>
          </thead>
          <tbody>
            {data?.records.map((r, i) => (
              <tr key={r.personId + i}>
                <td>{r.personName}</td>
                <td>{r.gender ?? '—'}</td>
                <td>{r.zoneName}</td>
                <td>{r.entryLocal}</td>
                <td>{r.exitLocal ?? 'Still inside'}</td>
                <td>{r.dwellMinutes != null ? `${Math.round(r.dwellMinutes)} min` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {data?.totalPages ?? 1}</span>
        <button disabled={!data || page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  )
}
