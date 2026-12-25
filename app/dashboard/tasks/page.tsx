'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useChat } from '@/contexts/ChatContext'
import { hapticFeedback } from '@/lib/haptic'
import { formatDistanceToNow, format, isToday, isPast } from 'date-fns'
import { 
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
  CalendarIcon,
  SparklesIcon,
  FireIcon,
  BoltIcon,
  FunnelIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid'
import { toast } from 'react-hot-toast'

interface Task {
  id: string
  title: string
  description?: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
  dueDate?: string
  createdAt: string
  assignedTo: {
    id: string
    name: string
    lastname: string
    roomNumber: string
  }
  createdBy: {
    id: string
    name: string
    lastname: string
  }
}

type FilterType = 'all' | 'pending' | 'completed' | 'overdue' | 'today'
type SortType = 'dueDate' | 'priority' | 'created' | 'title'

export default function TasksPage() {
  const { user, token } = useAuth()
  const { socket } = useChat()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')
  const [sortBy, setSortBy] = useState<SortType>('dueDate')
  const [updatingTasks, setUpdatingTasks] = useState<Set<string>>(new Set())

  const fetchTasks = useCallback(async () => {
    if (!token) {
      return
    }

    try {
      const response = await fetch('/api/tasks', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      
      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      } else {
        console.error('Failed to fetch tasks:', response.status, response.statusText)
        const errorData = await response.json().catch(() => ({}))
        console.error('Error details:', errorData)
        toast.error('Failed to load tasks')
      }
    } catch (error) {
      console.error('Error fetching tasks:', error)
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token) {
      fetchTasks()
    }
  }, [fetchTasks, token])

  // Real-time updates
  useEffect(() => {
    if (!socket) return

    const handleTaskUpdate = (updatedTask: Task) => {
      hapticFeedback.task.update()
      setTasks(prev => prev.map(task => 
        task.id === updatedTask.id ? updatedTask : task
      ))
      
      if (updatedTask.assignedTo.id === user?.id) {
        if (updatedTask.completed) {
          toast.success('Task completed! 🎉')
        } else {
          toast.success('Task updated!')
        }
      }
    }

    const handleNewTask = (newTask: Task) => {
      hapticFeedback.task.create()
      setTasks(prev => [newTask, ...prev])
      
      if (newTask.assignedTo.id === user?.id) {
        toast.success(`New task assigned: ${newTask.title}`)
      }
    }

    socket.on('task_updated', handleTaskUpdate)
    socket.on('new_task', handleNewTask)

    return () => {
      socket.off('task_updated', handleTaskUpdate)
      socket.off('new_task', handleNewTask)
    }
  }, [socket, user?.id])

  const handleTaskComplete = async (taskId: string, completed: boolean) => {
    if (updatingTasks.has(taskId)) return

    hapticFeedback.button()
    setUpdatingTasks(prev => new Set(prev).add(taskId))

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ completed }),
      })

      if (response.ok) {
        const updatedTask = await response.json()
        
        if (completed) {
          hapticFeedback.task.complete()
          toast.success('Task completed! 🎉')
        } else {
          hapticFeedback.task.update()
          toast.success('Task reopened')
        }

        // Emit real-time event
        if (socket) {
          socket.emit('task_updated', updatedTask)
        }

        fetchTasks()
      } else {
        hapticFeedback.error()
        const errorData = await response.json().catch(() => ({}))
        toast.error(errorData.error || 'Failed to update task')
      }
    } catch (error) {
      hapticFeedback.error()
      console.error('Task update error:', error)
      toast.error('An error occurred')
    } finally {
      setUpdatingTasks(prev => {
        const newSet = new Set(prev)
        newSet.delete(taskId)
        return newSet
      })
    }
  }

  const getPriorityConfig = (priority: string) => {
    switch (priority) {
      case 'high': 
        return {
          gradient: 'from-red-500 to-red-600',
          shadow: 'shadow-red-500/25',
          icon: <FireIcon className="h-4 w-4" />,
          text: 'High Priority'
        }
      case 'medium': 
        return {
          gradient: 'from-yellow-500 to-orange-500',
          shadow: 'shadow-yellow-500/25',
          icon: <BoltIcon className="h-4 w-4" />,
          text: 'Medium Priority'
        }
      case 'low': 
        return {
          gradient: 'from-green-500 to-green-600',
          shadow: 'shadow-green-500/25',
          icon: <CheckCircleIcon className="h-4 w-4" />,
          text: 'Low Priority'
        }
      default: 
        return {
          gradient: 'from-gray-500 to-gray-600',
          shadow: 'shadow-gray-500/25',
          icon: <ClockIcon className="h-4 w-4" />,
          text: 'Normal Priority'
        }
    }
  }

  const getFilteredTasks = () => {
    let filtered = tasks

    switch (filter) {
      case 'pending':
        filtered = tasks.filter(task => !task.completed)
        break
      case 'completed':
        filtered = tasks.filter(task => task.completed)
        break
      case 'overdue':
        filtered = tasks.filter(task => 
          !task.completed && task.dueDate && isPast(new Date(task.dueDate))
        )
        break
      case 'today':
        filtered = tasks.filter(task => 
          task.dueDate && isToday(new Date(task.dueDate))
        )
        break
      default:
        filtered = tasks
    }

    // Sort tasks
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        case 'priority':
          const priorityOrder = { high: 3, medium: 2, low: 1 }
          return priorityOrder[b.priority] - priorityOrder[a.priority]
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'title':
          return a.title.localeCompare(b.title)
        default:
          return 0
      }
    })
  }

  const getStats = () => {
    const totalTasks = tasks.length
    const completedTasks = tasks.filter(t => t.completed).length
    const pendingTasks = totalTasks - completedTasks
    const overdueTasks = tasks.filter(t => 
      !t.completed && t.dueDate && isPast(new Date(t.dueDate))
    ).length
    const todayTasks = tasks.filter(t => 
      t.dueDate && isToday(new Date(t.dueDate))
    ).length

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      todayTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
    }
  }

  const handleFilterChange = (newFilter: FilterType) => {
    hapticFeedback.select()
    setFilter(newFilter)
  }

  const handleSortChange = (newSort: SortType) => {
    hapticFeedback.select()
    setSortBy(newSort)
  }

  const filteredTasks = getFilteredTasks()
  const stats = getStats()

  // Don't render if user is not available
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-blue-800"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
          <SparklesIcon className="h-6 w-6 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-blue-800"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
          <SparklesIcon className="h-6 w-6 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="
        relative overflow-hidden
        bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
        backdrop-blur-xl border border-white/30 dark:border-gray-700/30
        rounded-3xl p-8 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
        before:absolute before:inset-0 before:rounded-3xl
        before:bg-gradient-to-br before:from-white/10 before:to-transparent
        before:opacity-40 before:pointer-events-none dark:before:from-white/5
      ">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                <ClipboardDocumentListIcon className="h-6 w-6 text-white" />
              </div>
              <span>My Tasks</span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 font-medium">
              Stay organized and productive
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-blue-50/20 to-blue-100/5 dark:from-blue-900/20 dark:to-blue-800/5
          backdrop-blur-xl border border-blue-200/30 dark:border-blue-700/30
          rounded-2xl p-6 shadow-xl shadow-blue-500/10 dark:shadow-blue-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-blue-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-blue-900/5
          transform transition-all duration-500 hover:scale-105
        ">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-blue-600 dark:text-blue-400 mb-1">Total Tasks</p>
              <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">{stats.totalTasks}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <ClipboardDocumentListIcon className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-green-50/20 to-green-100/5 dark:from-green-900/20 dark:to-green-800/5
          backdrop-blur-xl border border-green-200/30 dark:border-green-700/30
          rounded-2xl p-6 shadow-xl shadow-green-500/10 dark:shadow-green-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-green-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-green-900/5
          transform transition-all duration-500 hover:scale-105
        ">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-green-600 dark:text-green-400 mb-1">Completed</p>
              <p className="text-3xl font-bold text-green-700 dark:text-green-300">{stats.completedTasks}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-500/25">
              <CheckCircleSolidIcon className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-yellow-50/20 to-yellow-100/5 dark:from-yellow-900/20 dark:to-yellow-800/5
          backdrop-blur-xl border border-yellow-200/30 dark:border-yellow-700/30
          rounded-2xl p-6 shadow-xl shadow-yellow-500/10 dark:shadow-yellow-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-yellow-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-yellow-900/5
          transform transition-all duration-500 hover:scale-105
        ">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-yellow-600 dark:text-yellow-400 mb-1">Pending</p>
              <p className="text-3xl font-bold text-yellow-700 dark:text-yellow-300">{stats.pendingTasks}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl flex items-center justify-center shadow-lg shadow-yellow-500/25">
              <ClockIcon className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-red-50/20 to-red-100/5 dark:from-red-900/20 dark:to-red-800/5
          backdrop-blur-xl border border-red-200/30 dark:border-red-700/30
          rounded-2xl p-6 shadow-xl shadow-red-500/10 dark:shadow-red-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-red-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-red-900/5
          transform transition-all duration-500 hover:scale-105
        ">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-red-600 dark:text-red-400 mb-1">Overdue</p>
              <p className="text-3xl font-bold text-red-700 dark:text-red-300">{stats.overdueTasks}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/25">
              <ExclamationTriangleIcon className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="
          relative overflow-hidden
          bg-gradient-to-br from-purple-50/20 to-purple-100/5 dark:from-purple-900/20 dark:to-purple-800/5
          backdrop-blur-xl border border-purple-200/30 dark:border-purple-700/30
          rounded-2xl p-6 shadow-xl shadow-purple-500/10 dark:shadow-purple-900/20
          before:absolute before:inset-0 before:rounded-2xl
          before:bg-gradient-to-br before:from-purple-100/10 before:to-transparent
          before:opacity-40 before:pointer-events-none dark:before:from-purple-900/5
          transform transition-all duration-500 hover:scale-105
        ">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-purple-600 dark:text-purple-400 mb-1">Completion</p>
              <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">{stats.completionRate}%</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/25">
              <ChartBarIcon className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="
        relative overflow-hidden
        bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
        backdrop-blur-xl border border-white/30 dark:border-gray-700/30
        rounded-2xl p-6 shadow-xl shadow-gray-500/10 dark:shadow-gray-900/20
        before:absolute before:inset-0 before:rounded-2xl
        before:bg-gradient-to-br before:from-white/10 before:to-transparent
        before:opacity-40 before:pointer-events-none dark:before:from-white/5
      ">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0">
          {/* Filters */}
          <div className="flex items-center space-x-2">
            <FunnelIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            <span className="text-sm font-bold text-gray-700 dark:text-gray-300 mr-2">Filter:</span>
            {(['all', 'pending', 'completed', 'overdue', 'today'] as FilterType[]).map((filterType) => (
              <button
                key={filterType}
                onClick={() => handleFilterChange(filterType)}
                className={`
                  px-4 py-2 rounded-xl text-sm font-bold capitalize
                  transition-all duration-300 transform hover:scale-105 active:scale-95
                  ${filter === filterType
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 text-gray-700 dark:text-gray-300 hover:from-gray-200 hover:to-gray-300 dark:hover:from-gray-700 dark:hover:to-gray-600'
                  }
                  before:absolute before:inset-0 before:rounded-xl
                  before:bg-gradient-to-r before:from-white/10 before:to-transparent
                  before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-300
                  before:pointer-events-none
                `}
              >
                {filterType}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex items-center space-x-2">
            <span className="text-sm font-bold text-gray-700 dark:text-gray-300 mr-2">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortType)}
              onFocus={() => hapticFeedback.input.focus()}
              className="
                px-4 py-2 rounded-xl text-sm font-bold
                bg-gradient-to-r from-white/20 to-white/10 dark:from-gray-800/20 dark:to-gray-700/10
                backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                text-gray-900 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                transition-all duration-300 transform focus:scale-105
                cursor-pointer
              "
            >
              <option value="dueDate">Due Date</option>
              <option value="priority">Priority</option>
              <option value="created">Created Date</option>
              <option value="title">Title</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {filteredTasks.length === 0 ? (
          <div className="
            relative overflow-hidden
            bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
            backdrop-blur-xl border border-white/30 dark:border-gray-700/30
            rounded-3xl p-12 shadow-2xl shadow-gray-500/10 dark:shadow-gray-900/20
            before:absolute before:inset-0 before:rounded-3xl
            before:bg-gradient-to-br before:from-white/10 before:to-transparent
            before:opacity-40 before:pointer-events-none dark:before:from-white/5
            text-center
          ">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">No tasks found</h3>
            <p className="text-lg text-gray-500 dark:text-gray-400 font-medium">
              {filter === 'all' ? 'No tasks have been assigned to you yet.' : `No ${filter} tasks found.`}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const priorityConfig = getPriorityConfig(task.priority)
            const isOverdue = task.dueDate && !task.completed && isPast(new Date(task.dueDate))
            const isDueToday = task.dueDate && isToday(new Date(task.dueDate))
            const isUpdating = updatingTasks.has(task.id)

            return (
              <div 
                key={task.id} 
                className={`
                  relative overflow-hidden
                  bg-gradient-to-br from-white/20 to-white/5 dark:from-gray-800/20 dark:to-gray-700/5
                  backdrop-blur-xl border border-white/30 dark:border-gray-700/30
                  rounded-2xl p-6 shadow-xl shadow-gray-500/10 dark:shadow-gray-900/20
                  before:absolute before:inset-0 before:rounded-2xl
                  before:bg-gradient-to-br before:from-white/10 before:to-transparent
                  before:opacity-40 before:pointer-events-none dark:before:from-white/5
                  transform transition-all duration-500 hover:scale-[1.02]
                  ${task.completed ? 'opacity-75' : ''}
                  ${isOverdue ? 'ring-2 ring-red-500/50' : ''}
                  ${isDueToday ? 'ring-2 ring-yellow-500/50' : ''}
                `}
              >
                <div className="flex items-start space-x-4">
                  {/* Completion Button */}
                  <button
                    onClick={() => handleTaskComplete(task.id, !task.completed)}
                    disabled={isUpdating}
                    className={`
                      flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center
                      transition-all duration-300 transform hover:scale-110 active:scale-95
                      ${task.completed
                        ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25'
                        : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 text-gray-400 dark:text-gray-500 hover:from-green-100 hover:to-green-200 dark:hover:from-green-900 dark:hover:to-green-800 hover:text-green-600 dark:hover:text-green-400'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                      before:absolute before:inset-0 before:rounded-xl
                      before:bg-gradient-to-r before:from-white/10 before:to-transparent
                      before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-300
                      before:pointer-events-none
                    `}
                  >
                    {isUpdating ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
                    ) : task.completed ? (
                      <CheckCircleSolidIcon className="h-5 w-5" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border-2 border-current"></div>
                    )}
                  </button>

                  {/* Task Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className={`text-xl font-bold ${task.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>
                        {task.title}
                      </h3>
                      
                      {/* Status Badges */}
                      <div className="flex items-center space-x-2 ml-4">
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
                        
                        {isDueToday && !isOverdue && (
                          <span className="
                            inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                            bg-gradient-to-r from-yellow-500 to-yellow-600 text-white
                            shadow-lg shadow-yellow-500/25 animate-pulse-glow
                          ">
                            <CalendarDaysIcon className="h-3 w-3 mr-1" />
                            Due Today
                          </span>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className={`text-lg mb-4 leading-relaxed ${task.completed ? 'text-gray-500 dark:text-gray-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        {task.description}
                      </p>
                    )}

                    {/* Task Meta */}
                    <div className="flex flex-wrap gap-3">
                      {/* Priority Badge */}
                      <span className={`
                        inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-white
                        bg-gradient-to-r ${priorityConfig.gradient} shadow-lg ${priorityConfig.shadow}
                      `}>
                        {priorityConfig.icon}
                        <span className="ml-1">{priorityConfig.text}</span>
                      </span>

                      {/* Assigned To */}
                      <span className="
                        inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                        bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800
                        text-blue-700 dark:text-blue-300
                      ">
                        <UserGroupIcon className="h-3 w-3 mr-1" />
                        {task.assignedTo.name} {task.assignedTo.lastname}
                      </span>

                      {/* Due Date */}
                      {task.dueDate && (
                        <span className={`
                          inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                          ${isOverdue
                            ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25'
                            : isDueToday
                              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-lg shadow-yellow-500/25'
                              : 'bg-gradient-to-r from-indigo-100 to-indigo-200 dark:from-indigo-900 dark:to-indigo-800 text-indigo-700 dark:text-indigo-300'
                          }
                        `}>
                          <CalendarDaysIcon className="h-3 w-3 mr-1" />
                          Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
                        </span>
                      )}

                      {/* Status Badge */}
                      <span className={`
                        inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold
                        ${task.completed
                          ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25'
                          : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300'
                        }
                      `}>
                        {task.completed ? (
                          <>
                            <CheckCircleSolidIcon className="h-3 w-3 mr-1" />
                            Completed
                          </>
                        ) : (
                          <>
                            <ClockIcon className="h-3 w-3 mr-1" />
                            Pending
                          </>
                        )}
                      </span>
                    </div>

                    {/* Created Info */}
                    <div className="mt-4 text-xs text-gray-500 dark:text-gray-400 font-medium">
                      Created by {task.createdBy.name} {task.createdBy.lastname} • {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
} 