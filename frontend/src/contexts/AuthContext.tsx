import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'

interface User {
  id: string
  username: string
  email: string
  full_name?: string
  is_active: boolean
  created_at: string
}

interface AuthResponse {
  success: boolean
  error?: string
  session_id?: string
  message?: string
}

interface AuthContextType {
  user: User | null
  login: (username: string, password: string) => Promise<AuthResponse>
  register: (userData: RegisterData) => Promise<AuthResponse>
  logout: () => void
  loading: boolean
  isAuthenticated: boolean
  // Enhanced authentication methods
  loginStep1: (username: string, password: string) => Promise<AuthResponse>
  loginStep2: (sessionId: string, otpCode: string) => Promise<AuthResponse>
  resendOtp: (sessionId: string) => Promise<AuthResponse>
  authStep: 'credentials' | 'otp_verification'
  sessionId: string | null
}

interface RegisterData {
  username: string
  email: string
  password: string
  full_name?: string
}

interface AuthProviderProps {
  children: ReactNode
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [authStep, setAuthStep] = useState<'credentials' | 'otp_verification'>('credentials')
  const [sessionId, setSessionId] = useState<string | null>(null)

  // Configure axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  // Check if user is authenticated on app load
  useEffect(() => {
    const checkAuth = async (): Promise<void> => {
      if (token) {
        try {
          const response = await axios.get<User>('http://localhost:8000/auth/me')
          setUser(response.data)
        } catch (error) {
          console.error('Auth check failed:', error)
          logout()
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [token])

  const login = async (username: string, password: string): Promise<AuthResponse> => {
    try {
      // Use the original /auth/login endpoint for single-stage authentication
      const response = await axios.post<{ access_token: string }>('http://localhost:8000/auth/login', {
        username,
        password
      })
      
      const { access_token } = response.data
      setToken(access_token)
      localStorage.setItem('token', access_token)
      
      // Get user info
      const userResponse = await axios.get<User>('http://localhost:8000/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      })
      setUser(userResponse.data)
      
      return { success: true }
    } catch (error: any) {
      console.error('Login failed:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Login failed' 
      }
    }
  }

  const register = async (userData: RegisterData): Promise<AuthResponse> => {
    try {
      await axios.post('http://localhost:8000/auth/register', userData)
      
      // Auto-login after registration
      const loginResult = await login(userData.username, userData.password)
      return loginResult
    } catch (error: any) {
      console.error('Registration failed:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Registration failed' 
      }
    }
  }

  const loginStep1 = async (username: string, password: string): Promise<AuthResponse> => {
    try {
      const response = await axios.post<{ session_id: string; message: string }>('http://localhost:8000/auth/login-step1', {
        username,
        password
      })
      
      setSessionId(response.data.session_id)
      setAuthStep('otp_verification')
      
      return { 
        success: true, 
        session_id: response.data.session_id,
        message: response.data.message
      }
    } catch (error: any) {
      console.error('Login step 1 failed:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Authentication failed' 
      }
    }
  }

  const loginStep2 = async (sessionId: string, otpCode: string): Promise<AuthResponse> => {
    try {
      const response = await axios.post<{ access_token: string }>('http://localhost:8000/auth/login-step2', {
        session_id: sessionId,
        otp_code: otpCode
      })
      
      const { access_token } = response.data
      setToken(access_token)
      localStorage.setItem('token', access_token)
      
      // Get user info
      const userResponse = await axios.get<User>('http://localhost:8000/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      })
      setUser(userResponse.data)
      
      // Reset auth state
      setAuthStep('credentials')
      setSessionId(null)
      
      return { success: true }
    } catch (error: any) {
      console.error('Login step 2 failed:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'OTP verification failed' 
      }
    }
  }

  const resendOtp = async (sessionId: string): Promise<AuthResponse> => {
    try {
      const response = await axios.post<{ message: string }>('http://localhost:8000/auth/resend-otp', {
        session_id: sessionId
      })
      
      return { 
        success: true, 
        message: response.data.message
      }
    } catch (error: any) {
      console.error('Resend OTP failed:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Failed to resend OTP' 
      }
    }
  }

  const logout = (): void => {
    setUser(null)
    setToken(null)
    setAuthStep('credentials')
    setSessionId(null)
    localStorage.removeItem('token')
    delete axios.defaults.headers.common['Authorization']
  }

  const value: AuthContextType = {
    user,
    login,
    register,
    logout,
    loading,
    isAuthenticated: !!user,
    // Enhanced authentication methods
    loginStep1,
    loginStep2,
    resendOtp,
    authStep,
    sessionId
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}