import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

const STEPS = ['Personal Info', 'Business Details', 'Upload Documents']

const STATUS_COLORS = {
  draft:                'bg-gray-100 text-gray-600',
  submitted:            'bg-blue-100 text-blue-600',
  under_review:         'bg-yellow-100 text-yellow-700',
  approved:             'bg-green-100 text-green-700',
  rejected:             'bg-red-100 text-red-600',
  more_info_requested:  'bg-orange-100 text-orange-600',
}

export default function MerchantDashboard() {
  const [step, setStep]               = useState(0)
  const [submission, setSubmission]   = useState(null)
  const [message, setMessage]         = useState('')
  const [error, setError]             = useState('')
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    business_name: '', business_type: '', expected_monthly_volume: '',
  })
  const [files, setFiles] = useState({ pan_document: null, aadhaar_document: null, bank_statement: null })

  useEffect(() => {
    api.get('/kyc/my-submission/').then(res => {
      setSubmission(res.data)
      setForm({
        full_name: res.data.full_name || '',
        email: res.data.email || '',
        phone: res.data.phone || '',
        business_name: res.data.business_name || '',
        business_type: res.data.business_type || '',
        expected_monthly_volume: res.data.expected_monthly_volume || '',
      })
    }).catch(() => {})
  }, [])

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  async function saveStep() {
    setError('')
    try {
      const data = new FormData()
      Object.entries(form).forEach(([k, v]) => { if (v) data.append(k, v) })
      if (step === 2) {
        Object.entries(files).forEach(([k, v]) => { if (v) data.append(k, v) })
      }
      const res = await api.post('/kyc/my-submission/', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setSubmission(res.data)
      setMessage('Progress saved!')
      if (step < 2) setStep(step + 1)
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong.')
    }
  }

  async function submitKYC() {
    setError('')
    try {
      await api.post('/kyc/submit/')
      const res = await api.get('/kyc/my-submission/')
      setSubmission(res.data)
      setMessage('KYC submitted successfully!')
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit.')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">Playto KYC</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">{localStorage.getItem('username')}</span>
          <button onClick={logout} className="text-sm text-red-500 hover:underline">Logout</button>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto p-6">
        {/* Status Banner */}
        {submission && (
          <div className={`mb-6 px-4 py-3 rounded-lg font-medium text-sm ${STATUS_COLORS[submission.status] || 'bg-gray-100'}`}>
            Status: {submission.status.replace(/_/g, ' ').toUpperCase()}
            {submission.review_note && <p className="mt-1 font-normal">Note: {submission.review_note}</p>}
          </div>
        )}

        {message && <p className="text-green-600 text-sm mb-4">{message}</p>}
        {error   && <p className="text-red-500 text-sm mb-4">{error}</p>}

        {/* Step Indicator */}
        <div className="flex gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex-1">
              <div className={`h-2 rounded-full ${i <= step ? 'bg-blue-500' : 'bg-gray-200'}`} />
              <p className={`text-xs mt-1 ${i === step ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>{s}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow p-6 space-y-4">
          {step === 0 && (
            <>
              <h2 className="font-semibold text-gray-700 mb-2">Personal Information</h2>
              {['full_name','email','phone'].map(field => (
                <input key={field}
                  className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={field.replace(/_/g, ' ')}
                  value={form[field]}
                  onChange={e => setForm({...form, [field]: e.target.value})}
                />
              ))}
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="font-semibold text-gray-700 mb-2">Business Details</h2>
              <input
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Business Name"
                value={form.business_name}
                onChange={e => setForm({...form, business_name: e.target.value})}
              />
              <select
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.business_type}
                onChange={e => setForm({...form, business_type: e.target.value})}
              >
                <option value="">Select Business Type</option>
                {['freelancer','agency','ecommerce','saas','other'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                type="number"
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Expected Monthly Volume (USD)"
                value={form.expected_monthly_volume}
                onChange={e => setForm({...form, expected_monthly_volume: e.target.value})}
              />
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-semibold text-gray-700 mb-2">Upload Documents</h2>
              {[
                { key: 'pan_document',     label: 'PAN Card (PDF/JPG/PNG, max 5MB)' },
                { key: 'aadhaar_document', label: 'Aadhaar Card (PDF/JPG/PNG, max 5MB)' },
                { key: 'bank_statement',   label: 'Bank Statement (PDF/JPG/PNG, max 5MB)' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="text-sm text-gray-600 block mb-1">{label}</label>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png"
                    onChange={e => setFiles({...files, [key]: e.target.files[0]})}
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
                  />
                </div>
              ))}
            </>
          )}

          <div className="flex gap-3 pt-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)}
                className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-lg hover:bg-gray-50">
                Back
              </button>
            )}
            <button onClick={saveStep}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700">
              {step < 2 ? 'Save & Continue' : 'Save Documents'}
            </button>
          </div>

          {step === 2 && submission?.status === 'draft' && (
            <button onClick={submitKYC}
              className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 mt-2">
              Submit KYC for Review
            </button>
          )}
        </div>
      </div>
    </div>
  )
}