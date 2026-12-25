'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { hapticFeedback } from '@/lib/haptic'
import { 
  EyeIcon, 
  EyeSlashIcon, 
  EnvelopeIcon, 
  LockClosedIcon,
  UserIcon,
  HomeIcon,
  ArrowRightIcon,
  UserPlusIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

export const dynamic = 'force-dynamic'

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    lastname: '',
    password: '',
    confirmPassword: '',
    roomNumber: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    hapticFeedback.input.submit()

    if (formData.password !== formData.confirmPassword) {
      hapticFeedback.error()
      toast.error('Passwords do not match')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          name: formData.name,
          lastname: formData.lastname,
          password: formData.password,
          roomNumber: formData.roomNumber
        }),
      })

      if (response.ok) {
        hapticFeedback.success()
        toast.success('Account created successfully!')
        router.push('/login')
      } else {
        const error = await response.json()
        hapticFeedback.error()
        toast.error(error.error || 'Registration failed')
      }
    } catch (error) {
      hapticFeedback.error()
      toast.error('An error occurred during registration')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const togglePasswordVisibility = () => {
    hapticFeedback.toggle()
    setShowPassword(!showPassword)
  }

  const toggleConfirmPasswordVisibility = () => {
    hapticFeedback.toggle()
    setShowConfirmPassword(!showConfirmPassword)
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
            <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-500/25">
              <UserPlusIcon className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Join FHQ Community
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
              Create your account to get started
            </p>
          </div>
        </div>

        {/* Registration Form */}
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
                  value={formData.email}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-4 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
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

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                  First Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <UserIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                  </div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="given-name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                    className="
                      block w-full pl-12 pr-4 py-4 text-lg
                      bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                      backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                      rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                      text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                      focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
                      transition-all duration-300 transform focus:scale-105
                      before:absolute before:inset-0 before:rounded-2xl
                      before:bg-gradient-to-r before:from-white/10 before:to-transparent
                      before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                      before:pointer-events-none
                    "
                    placeholder="First name"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lastname" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                  Last Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <UserIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                  </div>
                  <input
                    id="lastname"
                    name="lastname"
                    type="text"
                    autoComplete="family-name"
                    required
                    value={formData.lastname}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                    className="
                      block w-full pl-12 pr-4 py-4 text-lg
                      bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                      backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                      rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                      text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                      focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
                      transition-all duration-300 transform focus:scale-105
                      before:absolute before:inset-0 before:rounded-2xl
                      before:bg-gradient-to-r before:from-white/10 before:to-transparent
                      before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                      before:pointer-events-none
                    "
                    placeholder="Last name"
                  />
                </div>
              </div>
            </div>

            {/* Room Number Field */}
            <div>
              <label htmlFor="roomNumber" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                Room Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <HomeIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  id="roomNumber"
                  name="roomNumber"
                  type="text"
                  required
                  value={formData.roomNumber}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-4 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
                    transition-all duration-300 transform focus:scale-105
                    before:absolute before:inset-0 before:rounded-2xl
                    before:bg-gradient-to-r before:from-white/10 before:to-transparent
                    before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                    before:pointer-events-none
                  "
                  placeholder="e.g., 101, A-205"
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
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-12 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
                    transition-all duration-300 transform focus:scale-105
                    before:absolute before:inset-0 before:rounded-2xl
                    before:bg-gradient-to-r before:from-white/10 before:to-transparent
                    before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                    before:pointer-events-none
                  "
                  placeholder="Create a password"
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

            {/* Confirm Password Field */}
            <div>
              <label htmlFor="confirmPassword" className="block text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  className="
                    block w-full pl-12 pr-12 py-4 text-lg
                    bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                    backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                    rounded-2xl shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent
                    transition-all duration-300 transform focus:scale-105
                    before:absolute before:inset-0 before:rounded-2xl
                    before:bg-gradient-to-r before:from-white/10 before:to-transparent
                    before:opacity-0 focus:before:opacity-100 before:transition-opacity before:duration-300
                    before:pointer-events-none
                  "
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  onClick={toggleConfirmPasswordVisibility}
                  className="
                    absolute inset-y-0 right-0 pr-4 flex items-center
                    text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300
                    transition-all duration-300 transform hover:scale-110 active:scale-95
                    rounded-xl hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-800 dark:hover:to-gray-700
                    p-2
                  "
                >
                  {showConfirmPassword ? (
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
                bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700
                disabled:from-gray-400 disabled:to-gray-500
                text-white rounded-2xl shadow-lg shadow-green-500/25 hover:shadow-xl hover:shadow-green-500/30
                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500
                transition-all duration-300 transform hover:scale-105 active:scale-95 disabled:scale-100
                before:absolute before:inset-0 before:rounded-2xl
                before:bg-gradient-to-r before:from-white/20 before:to-transparent
                before:opacity-50 before:pointer-events-none
                border border-green-600 disabled:border-gray-500
                disabled:cursor-not-allowed
              "
            >
              {isLoading ? (
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                  <span>Creating account...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <span>Create Account</span>
                  <ArrowRightIcon className="h-6 w-6 group-hover:translate-x-1 transition-transform duration-300" />
                </div>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-8 text-center">
            <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
              Already have an account?{' '}
              <Link 
                href="/login" 
                onClick={() => hapticFeedback.navigate()}
                className="
                  font-bold text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300
                  transition-all duration-300 transform hover:scale-105 active:scale-95
                  underline decoration-2 underline-offset-4 hover:decoration-green-600 dark:hover:decoration-green-400
                "
              >
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
} 