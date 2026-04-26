import axios from 'axios'

const api = axios.create({
  baseURL: 'https://playto-kyc-ynnd.onrender.com/api/v1',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

export default api