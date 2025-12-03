import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import apiService from '../services/api'
import { setAuthData } from '../utils/auth'

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'sales' // sales or admin
  })
  const [otpData, setOtpData] = useState({
    otp: '',
    email: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [step, setStep] = useState(1) // 1: Login, 2: OTP Verification, 3: Forgot Password, 4: Reset Password OTP
  const [otpSent, setOtpSent] = useState(false)
  const [forgotPasswordData, setForgotPasswordData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: '',
    otp: ''
  })
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccessMessage('')
    
    if (step === 1) {
      // Step 1: Verify credentials and send OTP
      if (formData.email && formData.password) {
        try {
          const response = await apiService.login(formData.email, formData.password)
          
          setOtpData({
            otp: '',
            email: formData.email
          })
          setStep(2)
          setOtpSent(true)
          setIsLoading(false)
        } catch (err) {
          setError(err.message || 'Login failed. Please try again.')
          setSuccessMessage('')
          setIsLoading(false)
        }
      } else {
        setError('Please fill in all fields.')
        setSuccessMessage('')
        setIsLoading(false)
      }
    } else if (step === 2) {
      // Step 2: Verify OTP
      if (otpData.otp.length === 6) {
        try {
          const response = await apiService.verifyOTP(otpData.email, otpData.otp)
          
          // Store token and user data with session management
          apiService.setToken(response.data.token)
          setAuthData(response.data.user, response.data.token)
          
          if (response.data.user.role === 'admin') {
            navigate('/admin')
          } else if (response.data.user.role === 'tl') {
            navigate('/tl')
          } else {
            navigate('/sales')
          }
          setIsLoading(false)
        } catch (err) {
          setError(err.message || 'OTP verification failed. Please try again.')
          setSuccessMessage('')
          setIsLoading(false)
        }
      } else {
        setError('Please enter a valid 6-digit OTP.')
        setSuccessMessage('')
        setIsLoading(false)
      }
    } else if (step === 3) {
      // Step 3: Forgot Password - Send OTP
      if (forgotPasswordData.email) {
        try {
          setError('')
          setSuccessMessage('')
          const response = await apiService.forgotPassword(forgotPasswordData.email)
          
          setForgotPasswordData(prev => ({
            ...prev,
            otp: ''
          }))
          setStep(4)
          setOtpSent(true)
          setSuccessMessage(response.message || 'Password reset code sent to your email!')
          setIsLoading(false)
        } catch (err) {
          setError(err.message || 'Failed to send reset code. Please try again.')
          setSuccessMessage('')
          setIsLoading(false)
        }
      } else {
        setError('Please enter your email address.')
        setSuccessMessage('')
        setIsLoading(false)
      }
    } else if (step === 4) {
      // Step 4: Reset Password with OTP
      if (forgotPasswordData.otp.length === 6 && forgotPasswordData.newPassword && forgotPasswordData.confirmPassword) {
        if (forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword) {
          setError('Passwords do not match.')
          setSuccessMessage('')
          setIsLoading(false)
        } else if (forgotPasswordData.newPassword.length < 6) {
          setError('Password must be at least 6 characters long.')
          setSuccessMessage('')
          setIsLoading(false)
        } else {
          try {
            setError('')
            setSuccessMessage('')
            const response = await apiService.resetPassword(
              forgotPasswordData.email,
              forgotPasswordData.otp,
              forgotPasswordData.newPassword
            )
            
            // Show success message
            setSuccessMessage(response.message || 'Password reset successful! Please login with your new password.')
            
            // Reset form and go back to login after a delay
            setTimeout(() => {
              setStep(1)
              setError('')
              setSuccessMessage('')
              setForgotPasswordData({
                email: '',
                newPassword: '',
                confirmPassword: '',
                otp: ''
              })
              setFormData({
                email: forgotPasswordData.email,
                password: '',
                role: 'sales'
              })
              setOtpSent(false)
            }, 2000)
            setIsLoading(false)
          } catch (err) {
            setError(err.message || 'Password reset failed. Please try again.')
            setSuccessMessage('')
            setIsLoading(false)
          }
        }
      } else {
        setError('Please fill in all fields.')
        setSuccessMessage('')
        setIsLoading(false)
      }
    }
  }

  const handleChange = (e) => {
    if (step === 1) {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      })
    } else if (step === 2) {
      setOtpData({
        ...otpData,
        [e.target.name]: e.target.value
      })
    } else if (step === 3 || step === 4) {
      setForgotPasswordData({
        ...forgotPasswordData,
        [e.target.name]: e.target.value
      })
    }
  }

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6)
    if (step === 2) {
      setOtpData({
        ...otpData,
        otp: value
      })
    } else if (step === 4) {
      setForgotPasswordData({
        ...forgotPasswordData,
        otp: value
      })
    }
  }

  const handleResendOtp = async () => {
    setIsLoading(true)
    setError('')
    setSuccessMessage('')
    
    try {
      if (step === 2) {
        // Resend login OTP
        await apiService.login(otpData.email, formData.password)
        setOtpSent(true)
        setSuccessMessage('OTP resent successfully!')
      } else if (step === 4) {
        // Resend password reset OTP
        const response = await apiService.forgotPassword(forgotPasswordData.email)
        setOtpSent(true)
        setSuccessMessage(response.message || 'Reset code resent successfully!')
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP. Please try again.')
      setSuccessMessage('')
    }
    setIsLoading(false)
  }

  const handleBackToLogin = () => {
    setStep(1)
    setError('')
    setSuccessMessage('')
    setOtpSent(false)
    setOtpData({ otp: '', email: '' })
    setForgotPasswordData({
      email: '',
      newPassword: '',
      confirmPassword: '',
      otp: ''
    })
  }

  const handleForgotPassword = () => {
    setStep(3)
    setError('')
    setSuccessMessage('')
    setForgotPasswordData({
      email: formData.email,
      newPassword: '',
      confirmPassword: '',
      otp: ''
    })
  }

  return (
    <div
      className="bg-gray-100 min-h-screen flex items-center justify-center p-2 py-8"
      style={{
        fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
        letterSpacing: "-0.03em",
      }}
    >
      <div className="max-w-5xl w-full rounded-xl overflow-hidden shadow-xl flex flex-col md:flex-row">
        {/* Visualization Side - Dark */}
        <div className="md:w-1/2 h-64 md:h-auto relative bg-gray-900 overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0">
            <div className="absolute inset-0 opacity-30">
              <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-500 rounded-full blur-3xl animate-pulse"></div>
              <div
                className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-blue-400 rounded-full blur-3xl animate-pulse"
                style={{ animationDelay: "1s" }}
              ></div>
              <div
                className="absolute top-1/2 right-1/3 w-24 h-24 bg-blue-300 rounded-full blur-2xl animate-pulse"
                style={{ animationDelay: "2s" }}
              ></div>
            </div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-gray-900/90 md:via-transparent md:to-gray-900 z-10"></div>

          <div className="absolute top-4 left-4 z-20">
            <div className="flex items-center mb-3">
              <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                <svg className="h-3 w-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="ml-2 text-xs font-light tracking-tight text-blue-200">
                KnotNetworks
              </span>
            </div>

            <span className="px-2 py-0.5 bg-blue-900/80 rounded-full text-xs text-blue-200 mb-1 inline-block tracking-tight">
              SECURE ACCESS
            </span>

            <h2 className="text-2xl font-light text-white tracking-tighter">
              Sales CRM
              <br/>
              Panel 
            </h2>

            <div className="h-0.5 w-12 bg-blue-400 mt-2 rounded-full"></div>

            <div className="mt-4 grid grid-cols-2 gap-3 max-w-xs">
              <div className="bg-black/30 backdrop-blur-sm rounded-lg p-2">
                <div className="text-xs text-gray-400 mb-0.5">UPTIME</div>
                <div className="text-white text-sm font-light">99.9%</div>
              </div>
              <div className="bg-black/30 backdrop-blur-sm rounded-lg p-2">
                <div className="text-xs text-gray-400 mb-0.5">TRAFFIC</div>
                <div className="text-white text-sm font-light">12.4 TB</div>
              </div>
            </div>
          </div>
        </div>

        {/* Login Form Side - Light */}
        <div className="md:w-1/2 p-6 flex flex-col justify-center bg-white">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-lg font-light text-gray-800 tracking-tight">
                {step === 1 ? 'Login' : 
                 step === 2 ? 'Verify OTP' :
                 step === 3 ? 'Forgot Password' : 'Reset Password'}
              </h3>
              {(step === 2 || step === 3 || step === 4) && (
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="text-xs text-blue-600 hover:text-blue-700 font-light"
                >
                  ← Back to Login
                </button>
              )}
            </div>  

            <p className="text-gray-500 text-sm font-light mb-4">
              {step === 1 
                ? 'Enter your email and password to continue'
                : step === 2
                ? `We've sent a 6-digit verification code to ${otpData.email}`
                : step === 3
                ? 'Enter your email address to receive a password reset code'
                : `We've sent a 6-digit verification code to ${forgotPasswordData.email}`
              }
            </p>

            {/* Error Message */}
            {error && (
              <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center">
                  <svg className="w-4 h-4 text-red-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <p className="text-red-600 text-sm font-medium">{error}</p>
                </div>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <svg className="w-4 h-4 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <p className="text-green-600 text-sm font-medium">{successMessage}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {step === 1 ? (
                <>
                  <div className="space-y-1">
                    <label htmlFor="email" className="block text-sm font-light text-gray-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="you@company.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="password" className="block text-sm font-light text-gray-700">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="password"
                        name="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        autoComplete="current-password"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="role" className="block text-sm font-light text-gray-700">
                      Role
                    </label>
                    <select
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="sales">Sales Representative</option>
                      <option value="tl">Team Leader</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-sm text-blue-600 hover:text-blue-700 font-light"
                    >
                      Forgot Password?
                    </button>
                  </div>
                </>
              ) : step === 2 ? (
                <>
                  <div className="space-y-1">
                    <label htmlFor="otp" className="block text-sm font-light text-gray-700">
                      Verification Code
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        id="otp"
                        name="otp"
                        placeholder="123456"
                        value={otpData.otp}
                        onChange={handleOtpChange}
                        maxLength={6}
                        required
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center tracking-widest"
                      />
                    </div>
                  </div>

                  {otpSent && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <p className="text-blue-600 text-sm font-medium">OTP sent successfully!</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isLoading}
                      className="text-sm text-blue-600 hover:text-blue-700 font-light disabled:text-gray-400"
                    >
                      Resend OTP
                    </button>
                    <p className="text-xs text-gray-500 font-light">
                      Check your email for the code
                    </p>
                  </div>
                </>
              ) : step === 3 ? (
                <>
                  <div className="space-y-1">
                    <label htmlFor="email" className="block text-sm font-light text-gray-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="you@company.com"
                        value={forgotPasswordData.email}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label htmlFor="otp" className="block text-sm font-light text-gray-700">
                      Verification Code
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        id="otp"
                        name="otp"
                        placeholder="123456"
                        value={forgotPasswordData.otp}
                        onChange={handleOtpChange}
                        maxLength={6}
                        required
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center tracking-widest"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="newPassword" className="block text-sm font-light text-gray-700">
                      New Password
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="newPassword"
                        name="newPassword"
                        placeholder="••••••••"
                        value={forgotPasswordData.newPassword}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="confirmPassword" className="block text-sm font-light text-gray-700">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        placeholder="••••••••"
                        value={forgotPasswordData.confirmPassword}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {otpSent && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <p className="text-blue-600 text-sm font-medium">Reset code sent successfully!</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isLoading}
                      className="text-sm text-blue-600 hover:text-blue-700 font-light disabled:text-gray-400"
                    >
                      Resend Code
                    </button>
                    <p className="text-xs text-gray-500 font-light">
                      Check your email for the code
                    </p>
                  </div>
                </>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition flex items-center justify-center font-light"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      {step === 1 ? 'Sending OTP...' : 
                       step === 2 ? 'Verifying...' :
                       step === 3 ? 'Sending Reset Code...' : 'Resetting Password...'}
                    </>
                  ) : (
                    <>
                      <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      {step === 1 ? 'Send OTP' : 
                       step === 2 ? 'Verify & Continue' :
                       step === 3 ? 'Send Reset Code' : 'Reset Password'}
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-500 font-light">
                  {step === 1 
                    ? 'Demo credentials: Use any email/password combination'
                    : step === 2
                    ? 'Check console for OTP code (demo mode)'
                    : step === 3
                    ? 'Enter your registered email address'
                    : 'Check console for reset code (demo mode)'
                  }
                </p>
                <div className="flex items-center text-xs text-gray-500 font-light">
                  <svg className="h-3 w-3 mr-1 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  SSL Secured
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
