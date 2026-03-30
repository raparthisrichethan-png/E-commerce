import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: false,
})

const token = localStorage.getItem('token')
if (token) {
  apiClient.defaults.headers.common.Authorization = `Bearer ${token}`
}

export default apiClient

