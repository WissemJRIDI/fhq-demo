'use client'

import { useState, useEffect } from 'react'
import { formatDistanceToNow, format, isToday } from 'date-fns'
import { hapticFeedback } from '@/lib/haptic'
import { 
  ClockIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  ChatBubbleLeftRightIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChatBubbleOvalLeftIcon,
  UserPlusIcon,
  HomeIcon,
  ArrowLeftIcon,
  CloudIcon,
  SunIcon,
  MapPinIcon,
  SparklesIcon,
  FireIcon,
  BoltIcon,
  BellIcon
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid'
import { notificationService, NotificationPayload } from '@/lib/notifications'

interface Task {
  id: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  dueDate?: string
  assignedTo: {
    id: string
    name: string
    lastname: string
    roomNumber: string
  }
  completed: boolean
  createdAt: string
}

interface Post {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string
    lastname: string
  }
  reactions?: any[]
}

interface WeatherData {
  temperature: number
  description: string
  icon: string
  humidity: number
  windSpeed: number
}

export default function TabletPage() {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeView, setActiveView] = useState<'overview' | 'tasks' | 'feed'>('overview')
  const [tasks, setTasks] = useState<Task[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    fetchData()
    fetchWeather()
    initializeNotifications()

    // Refresh data every 5 minutes
    const dataRefreshTimer = setInterval(() => {
      hapticFeedback.notification()
      fetchData()
      fetchWeather()
    }, 5 * 60 * 1000)

    return () => {
      clearInterval(timer)
      clearInterval(dataRefreshTimer)
    }
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Fetch tasks from public API
      const tasksResponse = await fetch('/api/public/tasks')
      if (tasksResponse.ok) {
        const tasksData = await tasksResponse.json()
        setTasks(tasksData)
      } else {
        console.error('Failed to fetch tasks')
      }

      // Fetch posts from public API
      const postsResponse = await fetch('/api/public/posts')
      if (postsResponse.ok) {
        const postsData = await postsResponse.json()
        setPosts(postsData)
      } else {
        console.error('Failed to fetch posts')
      }
      
      // Success haptic feedback
      hapticFeedback.success()
    } catch (error) {
      console.error('Error fetching data:', error)
      setError('Failed to load community data.')
      // Error haptic feedback
      hapticFeedback.error()
    } finally {
      setLoading(false)
    }
  }

  const fetchWeather = async () => {
    try {
      const response = await fetch('/api/weather')
      
      if (response.ok) {
        const weatherData = await response.json()
        setWeather(weatherData)
      } else {
        console.error('Weather API error:', response.status, response.statusText)
        setWeather(null)
      }
    } catch (error) {
      console.error('Error fetching weather:', error)
      setWeather(null)
    }
  }

  const initializeNotifications = async () => {
    try {
      if (!notificationService || !notificationService.isSupported()) {
        console.log('Notifications not supported on this device')
        return
      }

      const permission = notificationService.getPermissionStatus()
      setNotificationPermission(permission)

      if (permission === 'granted') {
        const initialized = await notificationService.initialize()
        if (initialized) {
          const subscription = await notificationService.subscribe()
          setNotificationsEnabled(!!subscription)
          
          // Show welcome notification
          if (subscription) {
            await notificationService.showLocalNotification({
              title: 'FHQ Notifications Enabled',
              body: 'You will now receive community updates and task notifications',
              tag: 'welcome',
              url: '/tablet'
            })
          }
        }
      }
    } catch (error) {
      console.error('Failed to initialize notifications:', error)
    }
  }

  const enableNotifications = async () => {
    try {
      if (!notificationService) return
      
      const initialized = await notificationService.initialize()
      if (initialized) {
        const subscription = await notificationService.subscribe()
        setNotificationsEnabled(!!subscription)
        setNotificationPermission(notificationService.getPermissionStatus())
        
        if (subscription) {
          hapticFeedback.success()
          await notificationService.showLocalNotification({
            title: 'Notifications Enabled!',
            body: 'You will now receive community updates',
            tag: 'enabled',
            url: '/tablet'
          })
        }
      }
    } catch (error) {
      console.error('Failed to enable notifications:', error)
      hapticFeedback.error()
    }
  }

  const disableNotifications = async () => {
    try {
      if (!notificationService) return
      
      const success = await notificationService.unsubscribe()
      if (success) {
        setNotificationsEnabled(false)
        hapticFeedback.warning()
      }
    } catch (error) {
      console.error('Failed to disable notifications:', error)
      hapticFeedback.error()
    }
  }

  const getPriorityConfig = (priority: string) => {
    switch (priority) {
      case 'high': 
        return {
          gradient: 'from-red-500 to-red-600',
          shadow: 'shadow-red-500/25',
          icon: <FireIcon className="h-5 w-5" />,
          text: 'High Priority'
        }
      case 'medium': 
        return {
          gradient: 'from-yellow-500 to-orange-500',
          shadow: 'shadow-yellow-500/25',
          icon: <BoltIcon className="h-5 w-5" />,
          text: 'Medium Priority'
        }
      case 'low': 
        return {
          gradient: 'from-green-500 to-green-600',
          shadow: 'shadow-green-500/25',
          icon: <CheckCircleIcon className="h-5 w-5" />,
          text: 'Low Priority'
        }
      default: 
        return {
          gradient: 'from-gray-500 to-gray-600',
          shadow: 'shadow-gray-500/25',
          icon: <ClockIcon className="h-5 w-5" />,
          text: 'Normal Priority'
        }
    }
  }

  const getStats = () => {
    const totalTasks = tasks.length
    const completedTasks = tasks.filter(t => t.completed).length
    const pendingTasks = totalTasks - completedTasks
    const urgentTasks = tasks.filter(t => t.priority === 'high' && !t.completed).length
    const todaysPosts = posts.filter(p => isToday(new Date(p.createdAt))).length
    const recentlyCompletedTasks = tasks.filter(t => 
      t.completed && isToday(new Date(t.createdAt))
    ).length

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      urgentTasks,
      todaysPosts,
      recentlyCompletedTasks
    }
  }

  const stats = getStats()

  const getWeatherBackground = (weather: WeatherData | null) => {
    if (!weather) {
      return 'bg-gradient-to-br from-blue-500 to-blue-600'
    }

    const condition = weather.description.toLowerCase()
    const icon = weather.icon

    if (condition.includes('clear') || condition.includes('sunny')) {
      return icon.includes('d') 
        ? 'bg-gradient-to-br from-yellow-400 via-orange-400 to-red-500'
        : 'bg-gradient-to-br from-indigo-900 via-purple-900 to-black'
    }
    
    if (condition.includes('cloud') || condition.includes('overcast')) {
      return icon.includes('d')
        ? 'bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600'
        : 'bg-gradient-to-br from-gray-700 via-gray-800 to-gray-900'
    }
    
    if (condition.includes('rain') || condition.includes('drizzle')) {
      return 'bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800'
    }
    
    if (condition.includes('snow')) {
      return 'bg-gradient-to-br from-blue-100 via-blue-200 to-blue-300'
    }
    
    if (condition.includes('thunder') || condition.includes('storm')) {
      return 'bg-gradient-to-br from-gray-800 via-purple-900 to-black'
    }
    
    return 'bg-gradient-to-br from-blue-500 to-blue-600'
  }

  const getWeatherOverlay = (weather: WeatherData | null) => {
    if (!weather) return ''
    
    const condition = weather.description.toLowerCase()
    
    if (condition.includes('rain') || condition.includes('drizzle')) {
      return 'rain-overlay'
    }
    
    if (condition.includes('snow')) {
      return 'snow-overlay'
    }
    
    return ''
  }

  const renderOverview = () => (
    <div className="space-y-8 animate-fade-in">
      {/* Header with Time and Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Time Display */}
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
          <div className="flex items-center justify-center space-x-6">
              <div className="text-9xl font-bold text-gray-600 dark:text-gray-200 mb-2">
                {format(currentTime, 'HH:mm')}
              </div>
              <div className="text-3xl text-center text-gray-600 dark:text-gray-400 font-medium">
                {format(currentTime, 'EEEE, MMMM d, yyyy')}
              </div>
          </div>
        </div>

        {/* Weather Display */}
        {weather && (
          <div className={`
            relative overflow-hidden rounded-3xl p-8 shadow-2xl
            ${getWeatherBackground(weather)} ${getWeatherOverlay(weather)}
            transform transition-all duration-500 hover:scale-105
            before:absolute before:inset-0 before:rounded-3xl
            before:bg-gradient-to-br before:from-white/10 before:to-transparent
            before:opacity-30 before:pointer-events-none
          `}>
            <div className="relative z-10 flex items-center justify-between text-white">
              <div>
                <div className="text-4xl font-bold mb-2">
                  {Math.round(weather.temperature)}°C
                </div>
                <div className="text-xl font-medium capitalize mb-1">
                  {weather.description}
                </div>
                <div className="flex items-center space-x-4 text-sm opacity-90">
                  <span className="flex items-center space-x-1">
                    <MapPinIcon className="h-4 w-4" />
                    <span>Munich</span>
                  </span>
                  <span>Humidity: {weather.humidity}%</span>
                </div>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                {weather.icon.includes('01') ? <SunIcon className="h-8 w-8" /> : <CloudIcon className="h-8 w-8" />}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="
        relative overflow-hidden
        bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
        backdrop-blur-xl border border-white/30 dark:border-gray-700/30
        rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
        before:absolute before:inset-0 before:rounded-3xl
        before:bg-gradient-to-br before:from-white/10 before:to-transparent
        before:opacity-40 before:pointer-events-none dark:before:from-white/5
      ">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <SparklesIcon className="h-5 w-5 text-white" />
            </div>
            <span>Recent Activity</span>
          </h3>
          
          {/* Notification Settings Button */}
          {notificationService && notificationService.isSupported() && (
            <button
              onClick={() => {
                hapticFeedback.lightTap()
                notificationsEnabled ? disableNotifications() : enableNotifications()
              }}
              className={`
                flex items-center px-4 py-2 rounded-xl font-semibold text-sm
                transition-all duration-300 transform hover:scale-105 active:scale-95
                ${notificationsEnabled 
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25' 
                  : notificationPermission === 'denied'
                    ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25'
                    : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25'
                }
              `}
            >
              <BellIcon className="h-4 w-4 mr-2" />
              {notificationsEnabled 
                ? 'Notifications On' 
                : notificationPermission === 'denied'
                  ? 'Notifications Blocked'
                  : 'Enable Notifications'
              }
            </button>
          )}
        </div>
        <div className="space-y-4">
          {posts.slice(0, 3).map((post) => (
            <div 
              key={post.id} 
              className="
                relative overflow-hidden
                bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
                backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
                before:absolute before:inset-0 before:rounded-3xl
                before:bg-gradient-to-br before:from-white/10 before:to-transparent
                before:opacity-40 before:pointer-events-none dark:before:from-white/5
                transform transition-all duration-500 hover:scale-[1.02] cursor-pointer
              "
              onMouseEnter={() => hapticFeedback.lightTap()}
              onTouchStart={() => hapticFeedback.lightTap()}
            >
              <div className="flex items-start space-x-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-3xl flex items-center justify-center shadow-xl shadow-blue-500/25">
                  <span className="text-blue-600 dark:text-blue-300 font-bold text-xl">
                    {post.author.name[0]}{post.author.lastname[0]}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-4">
                    <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {post.author.name} {post.author.lastname}
                    </span>
                    <span className="
                      inline-flex items-center px-3 py-1 rounded-xl text-sm font-bold
                      bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                      text-gray-700 dark:text-gray-300
                    ">
                      <ClockIcon className="h-3 w-3 mr-1" />
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xl text-gray-700 dark:text-gray-300 leading-relaxed">{post.content}</p>
                  {post.reactions && post.reactions.length > 0 && (
                    <div className="mt-4 flex items-center space-x-2">
                      <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                        {post.reactions.length} reaction{post.reactions.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const renderTasks = () => {
    const pendingTasks = tasks.filter(task => !task.completed)
    
    return (
      <div className="space-y-8 animate-fade-in relative">
        {/* Sticky Back Button - Left Side */}
        <button
          onClick={() => {
            hapticFeedback.mediumTap()
            setActiveView('overview')
          }}
          className="
            fixed left-4 top-[5%] z-50
            w-[10vw] h-[90vh] flex items-center justify-center rounded-2xl font-semibold
            bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800
            text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100
            shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95
            border border-gray-300 dark:border-gray-600
          "
        >
          <ArrowLeftIcon className="h-8 w-8" />
        </button>

        <div className="flex items-center justify-center ml-20">
          <h1 className="text-5xl font-bold text-gray-600 dark:text-gray-200">Pending Tasks</h1>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 ml-20">
          {pendingTasks.map(task => {
            const priorityConfig = getPriorityConfig(task.priority)
            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date()

            return (
              <div 
                key={task.id} 
                className={`
                  relative overflow-hidden
                  bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
                  backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                  rounded-3xl p-6 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
                  before:absolute before:inset-0 before:rounded-3xl
                  before:bg-gradient-to-br before:from-white/10 before:to-transparent
                  before:opacity-40 before:pointer-events-none dark:before:from-white/5
                  transform transition-all duration-500 hover:scale-[1.02]
                  ${isOverdue ? 'ring-2 ring-red-500/50' : ''}
                  h-fit cursor-pointer
                `}
                onMouseEnter={() => hapticFeedback.lightTap()}
                onTouchStart={() => hapticFeedback.lightTap()}
              >
                <div className="flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <ClipboardDocumentListIcon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                    </div>
                    {isOverdue && (
                      <span className="
                        inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                        bg-gradient-to-r from-red-500 to-red-600 text-white
                        shadow-lg shadow-red-500/25 animate-pulse-glow
                      ">
                        <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                        Overdue
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3 line-clamp-2">
                    {task.title}
                  </h3>

                  {task.description && (
                    <p className="text-lg text-gray-600 dark:text-gray-400 mb-4 leading-relaxed line-clamp-3">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 mb-4">
                    {/* Priority Badge */}
                    <span className={`
                      inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-white
                      bg-gradient-to-r ${priorityConfig.gradient} shadow-lg ${priorityConfig.shadow}
                    `}>
                      {priorityConfig.icon}
                      <span className="ml-1">{priorityConfig.text}</span>
                    </span>

                    {/* Status Badge */}
                    <span className="
                      inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                      bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300
                    ">
                      <ClockIcon className="h-3 w-3 mr-1" />
                      Pending
                    </span>
                  </div>

                  {/* Assigned To */}
                  <div className="mb-3">
                    <span className="
                      inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                      bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800
                      text-blue-700 dark:text-blue-300
                    ">
                      <UserGroupIcon className="h-3 w-3 mr-1" />
                      {task.assignedTo.name} {task.assignedTo.lastname}
                    </span>
                  </div>

                  <div className="mt-auto space-y-2">
                    {task.dueDate && (
                      <div className={`
                        inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                        ${isOverdue
                          ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25'
                          : 'bg-gradient-to-r from-indigo-100 to-indigo-200 dark:from-indigo-900 dark:to-indigo-800 text-indigo-700 dark:text-indigo-300'
                        }
                      `}>
                        <CalendarDaysIcon className="h-3 w-3 mr-1" />
                        Due {format(new Date(task.dueDate), 'MMM d')}
                      </div>
                    )}
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                      Created {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
          {pendingTasks.length === 0 && (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400 dark:text-gray-500" />
              </div>
              <h3 className="text-3xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No pending tasks</h3>
              <p className="text-xl text-gray-500 dark:text-gray-400 font-medium">All tasks are completed!</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  const renderFeed = () => (
    <div className="space-y-8 animate-fade-in relative">
      {/* Sticky Back Button - Left Side */}
      <button
        onClick={() => {
          hapticFeedback.mediumTap()
          setActiveView('overview')
        }}
        className="
          fixed left-4 top-[5%] z-50
          w-[10vw] h-[90vh] flex items-center justify-center rounded-2xl font-semibold
          bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800
          text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100
          shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95
          border border-gray-300 dark:border-gray-600
        "
      >
        <ArrowLeftIcon className="h-8 w-8" />
      </button>

      <div className="flex items-center justify-center ml-20">
         <h1 className="text-5xl font-bold text-gray-600 dark:text-gray-200">Latest Posts</h1>
      </div>
      
      <div className="space-y-8 ml-20">
        {posts.map(post => (
          <div 
            key={post.id} 
            className="
              relative overflow-hidden
              bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
              backdrop-blur-xl border border-white/30 dark:border-gray-700/30
              rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
              before:absolute before:inset-0 before:rounded-3xl
              before:bg-gradient-to-br before:from-white/10 before:to-transparent
              before:opacity-40 before:pointer-events-none dark:before:from-white/5
              transform transition-all duration-500 hover:scale-[1.02] cursor-pointer
            "
            onMouseEnter={() => hapticFeedback.lightTap()}
            onTouchStart={() => hapticFeedback.lightTap()}
          >
            <div className="flex items-start space-x-6">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-3xl flex items-center justify-center shadow-xl shadow-blue-500/25">
                <span className="text-blue-600 dark:text-blue-300 font-bold text-xl">
                  {post.author.name[0]}{post.author.lastname[0]}
                </span>
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-4 mb-4">
                  <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {post.author.name} {post.author.lastname}
                  </span>
                  <span className="
                    inline-flex items-center px-3 py-1 rounded-xl text-sm font-bold
                    bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                    text-gray-700 dark:text-gray-300
                  ">
                    <ClockIcon className="h-3 w-3 mr-1" />
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-xl text-gray-700 dark:text-gray-300 leading-relaxed">{post.content}</p>
                {post.reactions && post.reactions.length > 0 && (
                  <div className="mt-4 flex items-center space-x-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                      {post.reactions.length} reaction{post.reactions.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <ChatBubbleOvalLeftIcon className="h-12 w-12 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-3xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No posts yet</h3>
            <p className="text-xl text-gray-500 dark:text-gray-400 font-medium">Community posts will appear here</p>
          </div>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-24 w-24 border-4 border-blue-200 dark:border-blue-800"></div>
            <div className="animate-spin rounded-full h-24 w-24 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
            <SparklesIcon className="h-8 w-8 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-2xl text-gray-600 dark:text-gray-400 font-medium mt-6">Loading community data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-red-100 to-red-200 dark:from-red-900 dark:to-red-800 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <ExclamationTriangleIcon className="h-12 w-12 text-red-600 dark:text-red-300" />
          </div>
          <p className="text-2xl text-red-600 dark:text-red-400 font-semibold mb-6">{error}</p>
          <button
            onClick={() => {
              hapticFeedback.mediumTap()
              fetchData()
            }}
            className="
              px-8 py-4 rounded-2xl font-semibold text-lg
              bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700
              text-white shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30
              transition-all duration-300 transform hover:scale-105 active:scale-95
              before:absolute before:inset-0 before:rounded-2xl
              before:bg-gradient-to-r before:from-white/20 before:to-transparent
              before:opacity-50 before:pointer-events-none
              border border-blue-600
            "
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Content based on active view */}
        {activeView === 'overview' && renderOverview()}
        {activeView === 'tasks' && renderTasks()}
        {activeView === 'feed' && renderFeed()}

        {/* Action Buttons - only show on overview */}
        {activeView === 'overview' && (
          <div className="flex justify-center items-center gap-16 mt-12">
            <button 
              onClick={() => {
                hapticFeedback.lightTap()
                setActiveView('tasks')
              }}
              className="
                relative overflow-hidden w-48 h-48 rounded-full text-white font-semibold text-center
                bg-gradient-to-br from-green-500/20 to-green-600/20 hover:from-green-500/30 hover:to-green-600/30
                backdrop-blur-xl border border-green-500/30 hover:border-green-400/50
                shadow-2xl shadow-green-500/20 hover:shadow-green-500/30
                transition-all duration-500 transform hover:scale-110 active:scale-95
                before:absolute before:inset-0 before:rounded-full
                before:bg-gradient-to-br before:from-white/10 before:to-transparent
                before:opacity-50 before:pointer-events-none
                group
              "
            >
              <div className="flex flex-col items-center justify-center h-full">
                <ClipboardDocumentListIcon className="h-20 w-20 mb-4 text-green-400 group-hover:text-green-300 transition-colors duration-300" />
                <div className="text-3xl font-bold mb-2 text-green-100">Tasks</div>
              </div>
            </button>
            
            <button 
              onClick={() => {
                hapticFeedback.lightTap()
                setActiveView('feed')
              }}
              className="
                relative overflow-hidden w-48 h-48 rounded-full text-white font-semibold text-center
                bg-gradient-to-br from-purple-500/20 to-purple-600/20 hover:from-purple-500/30 hover:to-purple-600/30
                backdrop-blur-xl border border-purple-500/30 hover:border-purple-400/50
                shadow-2xl shadow-purple-500/20 hover:shadow-purple-500/30
                transition-all duration-500 transform hover:scale-110 active:scale-95
                before:absolute before:inset-0 before:rounded-full
                before:bg-gradient-to-br before:from-white/10 before:to-transparent
                before:opacity-50 before:pointer-events-none
                group
              "
            >
              <div className="flex flex-col items-center justify-center h-full">
                <ChatBubbleOvalLeftIcon className="h-20 w-20 mb-4 text-purple-400 group-hover:text-purple-300 transition-colors duration-300" />
                <div className="text-3xl font-bold mb-2 text-purple-100">Feed</div>
              </div>
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="mt-16 text-center">
          <div className="
            relative overflow-hidden
            bg-gradient-to-r from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
            backdrop-blur-xl border border-white/30 dark:border-gray-700/30
            rounded-2xl p-6 shadow-xl shadow-gray-500/10 dark:shadow-gray-900/20
            before:absolute before:inset-0 before:rounded-2xl
            before:bg-gradient-to-r before:from-white/10 before:to-transparent
            before:opacity-40 before:pointer-events-none dark:before:from-white/5
            inline-block
          ">
            <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
              {activeView === 'overview' ? 'Touch any section above to explore' : 'Touch back to return to overview'} • Last updated: {format(new Date(), 'HH:mm')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
} 