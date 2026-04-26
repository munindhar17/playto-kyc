import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

const STATUS_COLORS = {
  submitted:            'bg-blue-100 text-blue-700',
  under_review:         'bg-yellow-100 text-yellow-700',
  more_info_requested:  'bg-orange-100 text-orange-700',
  approved:             'bg-green-100 text-green-700',
  rejected:             'bg-red-100 text-red-700',
}

export default function ReviewerDashboard() {
  const [data, setData]           = useState(null)
  const [selected, setSelected]   = useState(null)
  const [note, setNote]           = useState('')
  const [message, setMessage]     = useState('')
  const navigate = useNavigate()

  async function load() {
    const res = await api.get('/kyc/queue/')
    setData(res.data)
  }

  useEffect(() => { load() }, [])

  function logout() { localStorage.clear(); navigate('/login') }

  async function doAction(id, status) {
    try {
      await api.post(`/kyc/${id}/action/`, { status, note })
      setMessage(`Marked as ${status}`)
      setSelected(null)
      setNote('')
      load()
    } catch (err) {
      setMessage(err.response?.data?.error || 'Error')
    }
  }

  async function openDetail(sub) {
    const res = await api.get(`/kyc/${sub.id}/`)
    setSelected(res.data)
    setNote('')
    setMessage('')
  }

  if (!data) return <div className="p-8 text-gray-500">Loading...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">Playto — Reviewer Dashboard</h1>
        <button onClick={logout} className="text-sm text-red-500 hover:underline">Logout</button>
      </nav>

      <div className="max-w-5xl mx-auto p-6">
        {/* Metrics */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'In Queue',         value: data.metrics.total_in_queue },
            { label: 'Avg Time (hrs)',    value: data.metrics.avg_time_in_queue_hours },
            { label: 'Approval Rate 7d', value: `${data.metrics.approval_rate_7d}%` },
          ].map(m => (
            <div key={m.label} className="bg-white rounded-xl shadow p-4 text-center">
              <p className="text-3xl font-bold text-blue-600">{m.value}</p>
              <p className="text-sm text-gray-500 mt-1">{m.label}</p>
            </div>
          ))}
        </div>

        {message && <p className="text-green-600 text-sm mb-4">{message}</p>}

        {/* Detail Panel */}
        {selected && (
          <div className="bg-white rounded-xl shadow p-6 mb-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-lg font-bold text-gray-800">{selected.full_name || selected.merchant_username}</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-gray-600 mb-4">
              <p><span className="font-medium">Email:</span> {selected.email}</p>
              <p><span className="font-medium">Phone:</span> {selected.phone}</p>
              <p><span className="font-medium">Business:</span> {selected.business_name}</p>
              <p><span className="font-medium">Type:</span> {selected.business_type}</p>
              <p><span className="font-medium">Monthly Vol:</span> ${selected.expected_monthly_volume}</p>
              <p><span className="font-medium">Status:</span> {selected.status}</p>
            </div>
            <div className="space-y-2 text-sm mb-4">
              {selected.pan_document     && <p>📄 <a href={selected.pan_document}     target="_blank" className="text-blue-500 underline">PAN Document</a></p>}
              {selected.aadhaar_document && <p>📄 <a href={selected.aadhaar_document} target="_blank" className="text-blue-500 underline">Aadhaar Document</a></p>}
              {selected.bank_statement   && <p>📄 <a href={selected.bank_statement}   target="_blank" className="text-blue-500 underline">Bank Statement</a></p>}
            </div>
            <textarea
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
              rows={2} placeholder="Add a note (optional)"
              value={note} onChange={e => setNote(e.target.value)}
            />
            <div className="flex gap-2 flex-wrap">
              {selected.status === 'submitted' && (
                <button onClick={() => doAction(selected.id, 'under_review')}
                  className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-yellow-600">
                  Start Review
                </button>
              )}
              {selected.status === 'under_review' && (<>
                <button onClick={() => doAction(selected.id, 'approved')}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">Approve</button>
                <button onClick={() => doAction(selected.id, 'rejected')}
                  className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-600">Reject</button>
                <button onClick={() => doAction(selected.id, 'more_info_requested')}
                  className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-orange-600">Request Info</button>
              </>)}
            </div>
          </div>
        )}

        {/* Queue Table */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                {['Merchant','Business','Status','Submitted','SLA','Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.submissions.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No submissions in queue</td></tr>
              )}
              {data.submissions.map(sub => (
                <tr key={sub.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{sub.merchant_username}</td>
                  <td className="px-4 py-3 text-gray-500">{sub.business_name || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[sub.status]}`}>
                      {sub.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {sub.submitted_at ? new Date(sub.submitted_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {sub.is_at_risk
                      ? <span className="text-red-500 font-medium">⚠ At Risk</span>
                      : <span className="text-green-500">✓ OK</span>}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => openDetail(sub)}
                      className="text-blue-600 hover:underline text-xs font-medium">
                      Review →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}