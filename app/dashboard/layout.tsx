'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth, AuthProvider } from '@/contexts/AuthContext'
import { ChatProvider, useChat } from '@/contexts/ChatContext'
import { hapticFeedback } from '@/lib/haptic'
import { 
  HomeIcon, 
  ChatBubbleLeftRightIcon, 
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  UserGroupIcon,
  SparklesIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  UserIcon,
  PencilIcon
} from '@heroicons/react/24/outline'
import {
  HomeIcon as HomeSolidIcon,
  ClipboardDocumentListIcon as ClipboardSolidIcon,
  ChatBubbleLeftRightIcon as ChatSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
  Cog6ToothIcon as CogSolidIcon
} from '@heroicons/react/24/solid'

const navigation = [
  { name: 'Home', href: '/dashboard', icon: HomeIcon },
  { name: 'Chat', href: '/dashboard/chat', icon: ChatBubbleLeftRightIcon },
  { name: 'My Tasks', href: '/dashboard/tasks', icon: ClipboardDocumentListIcon },
]

const adminNavigation = [
  { name: 'Admin Panel', href: '/dashboard/admin', icon: UserGroupIcon },
]

function NavigationItem({ item, pathname, totalUnreadCount, isCollapsed }: { 
  item: any, 
  pathname: string, 
  totalUnreadCount: number,
  isCollapsed: boolean
}) {
  const isActive = pathname === item.href
  const isChat = item.href === '/dashboard/chat'
  
  return (
    <Link
      href={item.href}
      className={`
        relative overflow-hidden group flex items-center ${isCollapsed ? 'justify-center px-3 py-3' : 'px-4 py-3'} text-sm font-semibold rounded-2xl
        transition-all duration-500 ease-in-out transform hover:scale-105 mb-2
        ${isActive 
          ? `
            bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25
            before:absolute before:inset-0 before:rounded-2xl 
            before:bg-gradient-to-r before:from-white/20 before:to-transparent 
            before:opacity-50 before:pointer-events-none
            border border-blue-600
          `
          : `
            text-gray-800 dark:text-gray-300
            hover:bg-gradient-to-r hover:from-gray-200 hover:to-gray-100
            dark:hover:from-gray-700 dark:hover:to-gray-600
            hover:text-gray-900 dark:hover:text-gray-100
            hover:shadow-lg hover:shadow-gray-500/15 dark:hover:shadow-gray-900/20
            border border-transparent hover:border-gray-300 dark:hover:border-gray-600
          `
        }
      `}
      title={isCollapsed ? item.name : undefined}
    >
      <item.icon className={`${isCollapsed ? 'h-6 w-6' : 'mr-3 h-5 w-5'} relative z-10 transition-all duration-500 ease-in-out ${isActive ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`} />
      <span className={`relative z-10 transition-all duration-500 ease-in-out ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'} ${isChat && totalUnreadCount > 0 ? 'font-bold' : ''}`}>
        {item.name}
      </span>
      {isChat && totalUnreadCount > 0 && (
        <div className={`${isCollapsed ? 'absolute -top-1 -right-1' : 'ml-auto'} relative z-10 transition-all duration-500 ease-in-out`}>
          <div className={`
            min-w-[20px] h-5 px-2 flex items-center justify-center
            bg-gradient-to-r from-red-500 to-red-600 text-white
            rounded-full text-xs font-bold shadow-lg shadow-red-500/25
            animate-pulse-glow transition-all duration-500 ease-in-out
            ${isCollapsed ? 'min-w-[16px] h-4 px-1' : ''}
          `}>
            {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
          </div>
        </div>
      )}
    </Link>
  )
}

function MobileNavigationItem({ item, pathname, totalUnreadCount, isCollapsed }: { 
  item: any, 
  pathname: string, 
  totalUnreadCount: number,
  isCollapsed: boolean
}) {
  const isActive = pathname === item.href
  const isChat = item.href === '/dashboard/chat'
  
  return (
    <Link
      href={item.href}
      className={`
        relative overflow-hidden group flex items-center ${isCollapsed ? 'justify-center px-3 py-3' : 'px-4 py-3'} text-base font-semibold rounded-2xl
        transition-all duration-500 ease-in-out transform hover:scale-105 mb-2
        ${isActive 
          ? `
            bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25
            before:absolute before:inset-0 before:rounded-2xl 
            before:bg-gradient-to-r before:from-white/20 before:to-transparent 
            before:opacity-50 before:pointer-events-none
            border border-blue-600
          `
          : `
            text-gray-800 dark:text-gray-300
            hover:bg-gradient-to-r hover:from-gray-200 hover:to-gray-100
            dark:hover:from-gray-700 dark:hover:to-gray-600
            hover:text-gray-900 dark:hover:text-gray-100
            hover:shadow-lg hover:shadow-gray-500/15 dark:hover:shadow-gray-900/20
            border border-transparent hover:border-gray-300 dark:hover:border-gray-600
          `
        }
      `}
      title={isCollapsed ? item.name : undefined}
    >
      <item.icon className={`${isCollapsed ? 'h-6 w-6' : 'mr-4 h-6 w-6'} relative z-10 transition-all duration-500 ease-in-out ${isActive ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`} />
      <span className={`relative z-10 transition-all duration-500 ease-in-out ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'} ${isChat && totalUnreadCount > 0 ? 'font-bold' : ''}`}>
        {item.name}
      </span>
      {isChat && totalUnreadCount > 0 && (
        <div className={`${isCollapsed ? 'absolute -top-1 -right-1' : 'ml-auto'} relative z-10 transition-all duration-500 ease-in-out`}>
          <div className={`
            min-w-[20px] h-5 px-2 flex items-center justify-center
            bg-gradient-to-r from-red-500 to-red-600 text-white
            rounded-full text-xs font-bold shadow-lg shadow-red-500/25
            animate-pulse-glow transition-all duration-500 ease-in-out
            ${isCollapsed ? 'min-w-[16px] h-4 px-1' : ''}
          `}>
            {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
          </div>
        </div>
      )}
    </Link>
  )
}

function ProfileModal({ isOpen, onClose, user, logout, connectionStatus, getConnectionStatusColor }: {
  isOpen: boolean,
  onClose: () => void,
  user: any,
  logout: () => void,
  connectionStatus: string,
  getConnectionStatusColor: () => string
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div className="
        relative w-full max-w-md
        bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-700/50
        rounded-3xl shadow-2xl border border-gray-300 dark:border-gray-700
        backdrop-blur-xl animate-fade-in
        before:absolute before:inset-0 before:rounded-3xl
        before:bg-gradient-to-br before:from-white/30 before:to-transparent
        before:opacity-60 before:pointer-events-none dark:before:from-white/5
      ">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-300 dark:border-gray-700/50">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Profile</h2>
          <button
            onClick={onClose}
            className="
              p-2 rounded-xl
              bg-gradient-to-r from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-700
              text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100
              shadow-lg hover:shadow-xl transition-all duration-300 ease-in-out
              transform hover:scale-105 active:scale-95
              border border-gray-300 dark:border-gray-600
            "
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Profile Content */}
        <div className="p-6 space-y-6">
          {/* Avatar and Basic Info */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-blue-600 dark:text-blue-300 font-bold text-2xl">
                  {user?.name?.[0]}{user?.lastname?.[0]}
                </span>
              </div>
              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-gray-800 ${getConnectionStatusColor()} ${connectionStatus === 'reconnecting' ? 'animate-pulse' : ''}`}></div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {user?.name} {user?.lastname}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Room {user?.roomNumber}</p>
              <p className="text-xs text-gray-500 dark:text-gray-500 capitalize">
                {connectionStatus === 'connected' ? 'Online' : connectionStatus}
              </p>
            </div>
          </div>

          {/* User Details */}
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 border border-gray-300 dark:border-gray-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Account Type</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {user?.admin ? 'Administrator' : 'Resident'}
                  </p>
                </div>
                {user?.admin && (
                  <div className="px-3 py-1 bg-gradient-to-r from-purple-500 to-purple-600 text-white text-xs font-bold rounded-full">
                    ADMIN
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 border border-gray-300 dark:border-gray-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Room Number</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Room {user?.roomNumber}
                  </p>
                </div>
                <UserIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              className="
                w-full flex items-center justify-center space-x-3 p-4 rounded-2xl
                bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700
                text-white font-semibold shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30
                transition-all duration-300 ease-in-out transform hover:scale-105 active:scale-95
                before:absolute before:inset-0 before:rounded-2xl
                before:bg-gradient-to-r before:from-white/20 before:to-transparent
                before:opacity-50 before:pointer-events-none
                border border-blue-600
              "
              onClick={() => {
                // TODO: Implement edit profile functionality
                console.log('Edit profile clicked')
              }}
            >
              <PencilIcon className="h-5 w-5" />
              <span>Edit Profile</span>
            </button>

            <button
              onClick={() => {
                logout()
                onClose()
              }}
              className="
                w-full flex items-center justify-center space-x-3 p-4 rounded-2xl
                bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700
                text-white font-semibold shadow-lg shadow-red-500/25 hover:shadow-xl hover:shadow-red-500/30
                transition-all duration-300 ease-in-out transform hover:scale-105 active:scale-95
                before:absolute before:inset-0 before:rounded-2xl
                before:bg-gradient-to-r before:from-white/20 before:to-transparent
                before:opacity-50 before:pointer-events-none
                border border-red-600
              "
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarCollapsed, setMobileSidebarCollapsed] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [isBottomBarVisible, setIsBottomBarVisible] = useState(false)
  const [isBottomBarExpanded, setIsBottomBarExpanded] = useState(false)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [isUserInteracting, setIsUserInteracting] = useState(false)
  const { user, logout } = useAuth()
  const { totalUnreadCount, connectionStatus } = useChat()
  const pathname = usePathname() || ''

  // Enhanced auto-hide bottom bar logic
  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout
    
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      
      // Clear any existing timeout
      clearTimeout(scrollTimeout)
      
      // If user is interacting (typing, clicking), don't hide
      if (isUserInteracting || isBottomBarExpanded) {
        return
      }
      
      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        // Scrolling down and past 50px - hide immediately
        setIsBottomBarVisible(false)
      } else if (currentScrollY < lastScrollY) {
        // Scrolling up - show immediately
        setIsBottomBarVisible(true)
      }
      
      // Show after stopping scroll for 2 seconds
      scrollTimeout = setTimeout(() => {
        setIsBottomBarVisible(true)
      }, 2000)
      
      setLastScrollY(currentScrollY)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      clearTimeout(scrollTimeout)
    }
  }, [lastScrollY, isUserInteracting, isBottomBarExpanded])

  // Detect user interactions that should keep the bar visible
  useEffect(() => {
    let interactionTimeout: NodeJS.Timeout

    const handleUserInteraction = () => {
      setIsUserInteracting(true)
      if (isBottomBarExpanded) {
        setIsBottomBarVisible(true)
      }
      
      clearTimeout(interactionTimeout)
      interactionTimeout = setTimeout(() => {
        setIsUserInteracting(false)
      }, 3000) // Keep visible for 3 seconds after interaction
    }

    // Listen for various interaction events
    const events = ['touchstart', 'touchmove', 'keydown', 'input', 'focus', 'click']
    events.forEach(event => {
      document.addEventListener(event, handleUserInteraction, { passive: true })
    })

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleUserInteraction)
      })
      clearTimeout(interactionTimeout)
    }
  }, [isBottomBarExpanded])

  // Show bar when navigating to different pages
  useEffect(() => {
    if (isBottomBarExpanded) {
      setIsBottomBarVisible(true)
      setIsUserInteracting(true)
      
      const timeout = setTimeout(() => {
        setIsUserInteracting(false)
      }, 2000)
      
      return () => clearTimeout(timeout)
    }
  }, [pathname, isBottomBarExpanded])

  // Handle toggle button click
  const handleToggleBar = () => {
    setIsBottomBarExpanded(!isBottomBarExpanded)
    setIsBottomBarVisible(true)
    setIsUserInteracting(true)
  }

  // Auto-collapse after inactivity
  useEffect(() => {
    if (!isBottomBarExpanded) return

    let inactivityTimeout: NodeJS.Timeout

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimeout)
      inactivityTimeout = setTimeout(() => {
        if (!isUserInteracting) {
          setIsBottomBarExpanded(false)
        }
      }, 5000) // Auto-collapse after 5 seconds of inactivity
    }

    resetInactivityTimer()

    const events = ['touchstart', 'click', 'scroll']
    events.forEach(event => {
      document.addEventListener(event, resetInactivityTimer, { passive: true })
    })

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, resetInactivityTimer)
      })
      clearTimeout(inactivityTimeout)
    }
  }, [isBottomBarExpanded, isUserInteracting])

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-blue-800"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
          <SparklesIcon className="h-6 w-6 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    )
  }

  const allNavigation = user.admin ? [...navigation, ...adminNavigation] : navigation

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500'
      case 'reconnecting': return 'bg-yellow-500'
      case 'disconnected': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Mobile toggle button and navigation bar */}
      <div className="fixed bottom-4 left-4 z-50 md:hidden">
        {!isBottomBarExpanded ? (
          // Small toggle button
          <button
            onClick={handleToggleBar}
            className="
              h-12 w-12 flex items-center justify-center rounded-full
              bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700
              text-white shadow-xl shadow-blue-500/25 hover:shadow-blue-500/35
              transition-all duration-300 ease-out
              transform hover:scale-110 active:scale-95
              backdrop-blur-sm
              before:absolute before:inset-0 before:rounded-full
              before:bg-gradient-to-r before:from-white/15 before:to-transparent
              before:opacity-50 before:pointer-events-none
              border border-white/20
            "
            title="Open navigation"
          >
            <Bars3Icon className="h-6 w-6" />
            {totalUnreadCount > 0 && (
              <div className="absolute -top-1 -right-1">
                <div className="
                  min-w-[16px] h-4 px-1 flex items-center justify-center
                  bg-gradient-to-r from-red-500 to-red-600 text-white
                  rounded-full text-xs font-bold shadow-md shadow-red-500/25
                  animate-pulse-glow border border-white
                ">
                  {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                </div>
              </div>
            )}
          </button>
        ) : null}
      </div>

      {/* Expanded navigation bar - centered */}
      {isBottomBarExpanded && (
        <div className={`
          fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 md:hidden
          transition-all duration-500 ease-out
          ${isBottomBarVisible 
            ? 'translate-y-0 opacity-100 scale-100' 
            : 'translate-y-16 opacity-0 scale-95 pointer-events-none'
          }
        `}>
          <div className="flex items-center justify-center space-x-4">
            {/* Main navigation bar */}
            <div className="
              flex items-center justify-center space-x-3 px-4 py-2.5
              bg-white/20 dark:bg-gray-800/20
              backdrop-blur-xl border border-white/30 dark:border-gray-700/30
              rounded-full shadow-xl shadow-gray-500/15 dark:shadow-gray-900/25
              before:absolute before:inset-0 before:rounded-full
              before:bg-gradient-to-r before:from-white/10 before:to-transparent
              before:opacity-40 before:pointer-events-none dark:before:from-white/5
              animate-fade-in
            ">
              {allNavigation.map((item) => {
                const isActive = pathname === item.href
                const isChat = item.href === '/dashboard/chat'
                
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsBottomBarExpanded(false)}
                    className={`
                      relative h-12 w-12 flex items-center justify-center rounded-full
                      transition-all duration-200 ease-out
                      transform hover:scale-110 active:scale-95
                      ${isActive 
                        ? `
                          bg-white/30 dark:bg-gray-700/40 text-blue-600 dark:text-blue-400
                          shadow-lg shadow-blue-500/20 border border-blue-500/30
                        `
                        : `
                          bg-white/20 dark:bg-gray-700/20 text-gray-700 dark:text-gray-300
                          hover:bg-white/30 dark:hover:bg-gray-700/30 hover:text-gray-900 dark:hover:text-gray-100
                          shadow-md hover:shadow-lg border border-white/20 dark:border-gray-600/20
                        `
                      }
                      backdrop-blur-sm
                      before:absolute before:inset-0 before:rounded-full
                      before:bg-gradient-to-r before:from-white/10 before:to-transparent
                      before:opacity-30 before:pointer-events-none
                    `}
                    title={item.name}
                    onTouchStart={() => setIsUserInteracting(true)}
                  >
                    <item.icon className="h-6 w-6 relative z-10" />
                    {isChat && totalUnreadCount > 0 && (
                      <div className="absolute -top-1 -right-1">
                        <div className="
                          min-w-[16px] h-4 px-1 flex items-center justify-center
                          bg-gradient-to-r from-red-500 to-red-600 text-white
                          rounded-full text-xs font-bold shadow-md shadow-red-500/25
                          animate-pulse-glow border border-white
                        ">
                          {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                        </div>
                      </div>
                    )}
                  </Link>
                )
              })}
              
              {/* Close button inside main bar */}
              <button
                onClick={() => setIsBottomBarExpanded(false)}
                className="
                  relative h-12 w-12 flex items-center justify-center rounded-full
                  bg-white/20 dark:bg-gray-700/20 text-gray-700 dark:text-gray-300
                  hover:bg-white/30 dark:hover:bg-gray-700/30 hover:text-gray-900 dark:hover:text-gray-100
                  shadow-md hover:shadow-lg border border-white/20 dark:border-gray-600/20
                  transition-all duration-200 ease-out
                  transform hover:scale-110 active:scale-95
                  backdrop-blur-sm
                  before:absolute before:inset-0 before:rounded-full
                  before:bg-gradient-to-r before:from-white/10 before:to-transparent
                  before:opacity-30 before:pointer-events-none
                "
                title="Close navigation"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {/* Profile button - positioned to the right */}
            <button
              onClick={() => {
                setProfileModalOpen(true)
                setIsUserInteracting(true)
              }}
              onTouchStart={() => setIsUserInteracting(true)}
              className="
                relative h-12 w-12 flex items-center justify-center rounded-full
                bg-white/20 dark:bg-gray-700/20 text-gray-700 dark:text-gray-300
                hover:bg-white/30 dark:hover:bg-gray-700/30 hover:text-gray-900 dark:hover:text-gray-100
                shadow-md hover:shadow-lg border border-white/20 dark:border-gray-600/20
                transition-all duration-200 ease-out
                transform hover:scale-110 active:scale-95
                backdrop-blur-xl
                before:absolute before:inset-0 before:rounded-full
                before:bg-gradient-to-r before:from-white/10 before:to-transparent
                before:opacity-30 before:pointer-events-none
              "
              title="Profile"
            >
              <div className="relative">
                <span className="text-sm font-bold">
                  {user?.name?.[0]}{user?.lastname?.[0]}
                </span>
                <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-white ${getConnectionStatusColor()} ${connectionStatus === 'reconnecting' ? 'animate-pulse' : ''}`}></div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        logout={logout}
        connectionStatus={connectionStatus}
        getConnectionStatusColor={getConnectionStatusColor}
      />

      {/* Desktop sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className={`flex flex-col transition-all duration-500 ease-in-out ${sidebarCollapsed ? 'w-20' : 'w-72'}`}>
          <div className="flex flex-col h-0 flex-1 glass bg-gradient-to-br from-white to-gray-100 dark:from-gray-800/95 dark:to-gray-700/95 backdrop-blur-xl border-r border-gray-300 dark:border-gray-700/50">
            <div className="flex-1 flex flex-col pt-6 pb-4 overflow-y-auto">
              {/* Header with collapse button */}
              <div className={`flex items-center flex-shrink-0 ${sidebarCollapsed ? 'px-3 justify-center' : 'px-6 justify-between'} mb-8 transition-all duration-500 ease-in-out`}>
                {!sidebarCollapsed && (
                  <div className="flex items-center space-x-3 transition-all duration-500 ease-in-out">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/25">
                      <SparklesIcon className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h1 className="text-xl font-bold gradient-text">H1L1</h1>
                      <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">FlurHub</p>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  className="
                    p-2 rounded-xl
                    bg-gradient-to-r from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-700
                    text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100
                    shadow-lg hover:shadow-xl transition-all duration-300 ease-in-out
                    transform hover:scale-105 active:scale-95
                    border border-gray-300 dark:border-gray-600
                  "
                  title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {sidebarCollapsed ? (
                    <ChevronRightIcon className="h-4 w-4" />
                  ) : (
                    <ChevronLeftIcon className="h-4 w-4" />
                  )}
                </button>
              </div>
              
              {/* Navigation */}
              <div className="flex flex-col flex-1">
                <nav className={`flex-1 space-y-2 ${sidebarCollapsed ? 'px-2' : 'px-4'} pb-4 transition-all duration-500 ease-in-out`}>
                  {allNavigation.map((item) => (
                    <NavigationItem 
                      key={item.name} 
                      item={item} 
                      pathname={pathname} 
                      totalUnreadCount={totalUnreadCount}
                      isCollapsed={sidebarCollapsed}
                    />
                  ))}
                </nav>
                
                {/* User Profile at bottom */}
                <div className={`${sidebarCollapsed ? 'px-2' : 'px-4'} pb-4 mt-auto transition-all duration-500 ease-in-out`}>
                  <div className={`flex ${sidebarCollapsed ? 'flex-col items-center space-y-3' : 'items-center space-x-3'} p-3 rounded-2xl bg-gradient-to-r from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-700 border border-gray-300 dark:border-gray-600 transition-all duration-500 ease-in-out`}>
                    <div className="relative">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-blue-600 dark:text-blue-300 font-bold">
                          {user?.name?.[0]}{user?.lastname?.[0]}
                        </span>
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-gray-800 ${getConnectionStatusColor()} ${connectionStatus === 'reconnecting' ? 'animate-pulse' : ''} transition-all duration-300 ease-in-out`}></div>
                    </div>
                    <div className={`transition-all duration-500 ease-in-out ${sidebarCollapsed ? 'text-center' : 'flex-1 min-w-0'}`}>
                      <p className={`text-sm font-semibold text-gray-900 dark:text-gray-100 ${sidebarCollapsed ? '' : 'truncate'}`}>
                        {sidebarCollapsed ? user?.name : `${user?.name} ${user?.lastname}`}
                      </p>
                      <p className={`text-xs text-gray-600 dark:text-gray-400 ${sidebarCollapsed ? '' : 'truncate'}`}>
                        {sidebarCollapsed ? user?.roomNumber : `Room ${user?.roomNumber}`}
                      </p>
                    </div>
                    <button
                      onClick={logout}
                      className="
                        p-2 rounded-xl
                        bg-gradient-to-r from-red-100 to-red-200 dark:from-red-900 dark:to-red-800
                        text-red-600 dark:text-red-300 hover:text-red-800 dark:hover:text-red-100
                        shadow-lg hover:shadow-xl transition-all duration-300 ease-in-out
                        transform hover:scale-105 active:scale-95
                      "
                      title="Logout"
                    >
                      <ArrowRightOnRectangleIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none animate-fade-in pb-20 md:pb-0">
          {children}
        </main>
      </div>
    </div>
  )
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ChatProvider>
        <DashboardLayout>{children}</DashboardLayout>
      </ChatProvider>
    </AuthProvider>
  )
} 