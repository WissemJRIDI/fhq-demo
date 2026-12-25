'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { hapticFeedback } from '@/lib/haptic'
import { 
  EyeIcon, 
  EyeSlashIcon, 
  EnvelopeIcon, 
  LockClosedIcon,
  ArrowRightIcon,
  UserIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

export const dynamic = 'force-dynamic'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  // Safely get login function from auth context
  let login: ((email: string, password: string) => Promise<void>) | null = null
  try {
    const auth = useAuth()
    login = auth.login
  } catch (error) {
    // AuthProvider not available during static generation
    console.log('AuthProvider not available')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    hapticFeedback.input.submit()
    setIsLoading(true)

    try {
      if (login) {
        await login(email, password)
        hapticFeedback.success()
        toast.success('Welcome back!')
        router.push('/dashboard')
      } else {
        // Fallback login logic
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        })

        if (response.ok) {
          const data = await response.json()
          localStorage.setItem('token', data.token)
          hapticFeedback.success()
          toast.success('Welcome back!')
          router.push('/dashboard')
        } else {
          throw new Error('Login failed')
        }
      }
    } catch (error) {
      hapticFeedback.error()
      toast.error('Invalid email or password')
    } finally {
      setIsLoading(false)
    }
  }

  const togglePasswordVisibility = () => {
    hapticFeedback.toggle()
    setShowPassword(!showPassword)
  }

  const handleInputFocus = () => {
    hapticFeedback.input.focus()
  }

  const handleInputBlur = () => {
    hapticFeedback.input.blur()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="
            relative overflow-hidden
            bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
            backdrop-blur-xl border border-white/30 dark:border-gray-700/30
            rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
            before:absolute before:inset-0 before:rounded-3xl
            before:bg-gradient-to-br before:from-white/10 before:to-transparent
            before:opacity-40 before:pointer-events-none dark:before:from-white/5
            transform transition-all duration-500 hover:scale-105
          ">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-500/25">
              <UserIcon className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Welcome Back
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
              Sign in to your FHQ Community account
            </p>
          </div>
        </div>

        {/* Login Form */}
        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
          backdrop-blur-xl border border-white/30 dark:border-gray-700/30
          rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
          before:absolute before:inset-0 before:rounded-3xl
          before:bg-gradient-to-br before:from-white/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-white/5
        ">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <EnvelopeIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-4 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    transition-all duration-300 transform focus:scale-105
                    before:absolute before:inset-0 before:rounded-2xl
                    before:bg-gradient-to-r before:from-white/10 before:to-transparent
                    before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                    before:pointer-events-none
                  "
                  placeholder="Enter your email"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-12 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    transition-all duration-300 transform focus:scale-105
                    before:absolute before:inset-0 before:rounded-2xl
                    before:bg-gradient-to-r before:from-white/10 before:to-transparent
                    before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                    before:pointer-events-none
                  "
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="
                    absolute inset-y-0 right-0 pr-4 flex items-center
                    text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300
                    transition-all duration-300 transform hover:scale-110 active:scale-95
                    rounded-xl hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-800 dark:hover:to-gray-700
                    p-2
                  "
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-6 w-6" />
                  ) : (
                    <EyeIcon className="h-6 w-6" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              onClick={() => hapticFeedback.button()}
              className="
                group relative w-full flex justify-center items-center py-4 px-6 text-lg font-bold
                bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700
                disabled:from-gray-400 disabled:to-gray-500
                text-white rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30
                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                transition-all duration-300 transform hover:scale-105 active:scale-95 disabled:scale-100
                before:absolute before:inset-0 before:rounded-2xl
                before:bg-gradient-to-r before:from-white/20 before:to-transparent
                before:opacity-50 before:pointer-events-none
                border border-blue-600 disabled:border-gray-500
                disabled:cursor-not-allowed
              "
            >
              {isLoading ? (
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                  <span>Signing in...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <span>Sign In</span>
                  <ArrowRightIcon className="h-6 w-6 group-hover:translate-x-1 transition-transform duration-300" />
                </div>
              )}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-8 text-center">
            <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
              Don&apos;t have an account?{' '}
              <Link 
                href="/register" 
                onClick={() => hapticFeedback.navigate()}
                className="
                  font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300
                  transition-all duration-300 transform hover:scale-105 active:scale-95
                  underline decoration-2 underline-offset-4 hover:decoration-blue-600 dark:hover:decoration-blue-400
                "
              >
                Create one here
              </Link>
            </p>
          </div>
        </div>

        {/* Demo Credentials */}
        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-yellow-50/20 to-yellow-100/5 dark:from-yellow-900/20 dark:to-yellow-800/5
          backdrop-blur-xl border border-yellow-200/30 dark:border-yellow-700/30
          rounded-2xl p-6 shadow-xl shadow-yellow-500/10 dark:shadow-yellow-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-yellow-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-yellow-900/5
        ">
          <h3 className="text-lg font-bold text-yellow-800 dark:text-yellow-200 mb-3">
            Demo Credentials
          </h3>
          <div className="space-y-2 text-sm text-yellow-700 dark:text-yellow-300 font-medium">
            <p><strong>Demo:</strong> roommate1@example.com / demo-password</p>
            <p><strong>User:</strong> roommate1@example.com / user123</p>
          </div>
        </div>
      </div>
    </div>
  )
} 