'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useChat } from '@/contexts/ChatContext'
import { formatDistanceToNow, format } from 'date-fns'
import { 
  UserGroupIcon,
  PlusIcon,
  PencilIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  XMarkIcon,
  SparklesIcon,
  FireIcon,
  BoltIcon,
  ClockIcon,
  CalendarIcon,
  UserIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

interface User {
  id: string
  email: string
  name: string
  lastname: string
  roomNumber: string
  admin: boolean
  avatar?: string
  createdAt: string
  _count: {
    assignedTasks: number
  }
}

interface Task {
  id: string
  title: string
  description?: string
  completed: boolean
  priority: string
  dueDate?: string
  createdAt: string
  assignedTo: {
    id: string
    name: string
    lastname: string
    roomNumber: string
  }
  createdBy: {
    name: string
    lastname: string
  }
}

interface TaskCompletionLog {
  id: string
  taskTitle: string
  taskDueDate?: string
  completedAt: string
  wasOverdue: boolean
  user: {
    name: string
    lastname: string
    roomNumber: string
  }
  task: {
    id: string
    title: string
    priority: string
  }
}

interface CreateTaskData {
  title: string
  description: string
  assignedToId: string
  priority: 'low' | 'medium' | 'high'
  dueDate: string
}

interface EditTaskData {
  title: string
  description: string
  priority: 'low' | 'medium' | 'high'
  dueDate: string
  completed: boolean
}

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskLogs, setTaskLogs] = useState<TaskCompletionLog[]>([])
  const [loading, setLoading] = useState(true)
  const [tasksLoading, setTasksLoading] = useState(true)
  const [logsLoading, setLogsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'tasks' | 'logs'>('users')
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [showEditUser, setShowEditUser] = useState<string | null>(null)
  const [showEditTask, setShowEditTask] = useState<string | null>(null)
  const [editRoomNumber, setEditRoomNumber] = useState('')
  const [taskData, setTaskData] = useState<CreateTaskData>({
    title: '',
    description: '',
    assignedToId: '',
    priority: 'medium',
    dueDate: '',
  })
  const [editTaskData, setEditTaskData] = useState<EditTaskData>({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    completed: false
  })
  const [submitting, setSubmitting] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all')
  const { user, token } = useAuth()
  const { emitEvent, isUserOnline } = useChat()

  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setUsers(data)
      } else {
        toast.error('Failed to load users')
      }
    } catch (error) {
      console.error('Error fetching users:', error)
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [token])

  const fetchTasks = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/tasks', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      } else {
        toast.error('Failed to load tasks')
      }
    } catch (error) {
      console.error('Error fetching tasks:', error)
      toast.error('Failed to load tasks')
    } finally {
      setTasksLoading(false)
    }
  }, [token])

  const fetchTaskLogs = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/task-logs', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setTaskLogs(data)
      } else {
        toast.error('Failed to load task logs')
      }
    } catch (error) {
      console.error('Error fetching task logs:', error)
      toast.error('Failed to load task logs')
    } finally {
      setLogsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (user?.admin) {
      fetchUsers()
      fetchTasks()
      fetchTaskLogs()
    }
  }, [user, fetchUsers, fetchTasks, fetchTaskLogs])

  // Listen for real-time updates
  useEffect(() => {
    const handleRefreshUsers = (event: CustomEvent) => {
      const { user: updatedUser, action, data } = event.detail
      
      if (updatedUser) {
        // User updated
        setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u))
      } else if (action && data) {
        // Admin action
        fetchUsers()
        fetchTasks()
        fetchTaskLogs()
      } else {
        // General refresh
        fetchUsers()
      }
    }

    const handleRefreshTasks = (event: CustomEvent) => {
      // Refresh users to update task counts when tasks change
      fetchUsers()
      fetchTasks()
      fetchTaskLogs()
    }

    window.addEventListener('refreshUsers', handleRefreshUsers as EventListener)
    window.addEventListener('refreshTasks', handleRefreshTasks as EventListener)
    
    return () => {
      window.removeEventListener('refreshUsers', handleRefreshUsers as EventListener)
      window.removeEventListener('refreshTasks', handleRefreshTasks as EventListener)
    }
  }, [fetchUsers, fetchTasks, fetchTaskLogs])

  const createTask = async () => {
    if (!taskData.title || !taskData.assignedToId) {
      toast.error('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(taskData),
      })

      if (response.ok) {
        const newTask = await response.json()
        toast.success('Task created successfully!')
        setShowCreateTask(false)
        setTaskData({
          title: '',
          description: '',
          assignedToId: '',
          priority: 'medium',
          dueDate: '',
        })
        
        // Emit real-time event
        emitEvent('taskCreated', newTask)
        emitEvent('adminAction', {
          action: 'task_created',
          target: 'tasks',
          data: newTask
        })
        
        // Refresh users to update task counts
        fetchUsers()
        fetchTasks()
      } else {
        toast.error('Failed to create task')
      }
    } catch (error) {
      console.error('Error creating task:', error)
      toast.error('Failed to create task')
    } finally {
      setSubmitting(false)
    }
  }

  const updateUserRoom = async (userId: string, roomNumber: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ roomNumber }),
      })

      if (response.ok) {
        const updatedUser = await response.json()
        setUsers(users.map(u => u.id === userId ? { ...u, roomNumber: updatedUser.roomNumber } : u))
        setShowEditUser(null)
        setEditRoomNumber('')
        toast.success('Room number updated successfully!')
        
        // Emit real-time event
        emitEvent('userUpdated', updatedUser)
        emitEvent('adminAction', {
          action: 'user_updated',
          target: 'users',
          data: updatedUser
        })
      } else {
        toast.error('Failed to update room number')
      }
    } catch (error) {
      console.error('Error updating user:', error)
      toast.error('Failed to update room number')
    }
  }

  const toggleTaskCompletion = async (taskId: string, completed: boolean) => {
    setUpdating(taskId)
    try {
      const response = await fetch(`/api/admin/tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ completed: !completed }),
      })

      if (response.ok) {
        const updatedTask = await response.json()
        setTasks(tasks.map(task => 
          task.id === taskId ? updatedTask : task
        ))
        toast.success(!completed ? 'Task completed! 🎉' : 'Task marked as pending')
        
        // Emit real-time event
        emitEvent('taskUpdated', updatedTask)
        emitEvent('adminAction', {
          action: 'task_updated',
          target: 'tasks',
          data: updatedTask
        })
        
        // Refresh logs if task was completed
        if (!completed) {
          fetchTaskLogs()
        }
      } else {
        toast.error('Failed to update task')
      }
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task')
    } finally {
      setUpdating(null)
    }
  }

  const openEditTaskModal = (task: Task) => {
    setEditTaskData({
      title: task.title,
      description: task.description || '',
      priority: task.priority as 'low' | 'medium' | 'high',
      dueDate: task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : '',
      completed: task.completed
    })
    setShowEditTask(task.id)
  }

  const updateTask = async () => {
    if (!showEditTask || !editTaskData.title) {
      toast.error('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`/api/admin/tasks/${showEditTask}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTaskData.title,
          description: editTaskData.description,
          priority: editTaskData.priority,
          dueDate: editTaskData.dueDate || null,
          completed: editTaskData.completed
        }),
      })

      if (response.ok) {
        const updatedTask = await response.json()
        setTasks(tasks.map(task => 
          task.id === showEditTask ? updatedTask : task
        ))
        toast.success('Task updated successfully!')
        setShowEditTask(null)
        
        // Emit real-time event
        emitEvent('taskUpdated', updatedTask)
        emitEvent('adminAction', {
          action: 'task_updated',
          target: 'tasks',
          data: updatedTask
        })
        
        // Refresh logs if task was completed
        fetchTaskLogs()
      } else {
        toast.error('Failed to update task')
      }
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task')
    } finally {
      setSubmitting(false)
    }
  }

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      return
    }

    setDeleting(taskId)
    try {
      const response = await fetch(`/api/admin/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        setTasks(tasks.filter(task => task.id !== taskId))
        toast.success('Task deleted successfully!')
        
        // Emit real-time event
        emitEvent('taskDeleted', { taskId })
        emitEvent('adminAction', {
          action: 'task_deleted',
          target: 'tasks',
          data: { taskId }
        })
      } else {
        toast.error('Failed to delete task')
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      toast.error('Failed to delete task')
    } finally {
      setDeleting(null)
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
          icon: <CheckCircleSolidIcon className="h-4 w-4" />,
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

  if (!user?.admin) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-red-100 to-red-200 dark:from-red-900 dark:to-red-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <ExclamationTriangleIcon className="h-8 w-8 text-red-600 dark:text-red-300" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Access Denied</h2>
          <p className="text-gray-500 dark:text-gray-400 font-medium">You don&apos;t have permission to access this page.</p>
        </div>
      </div>
    )
  }

  if (loading || tasksLoading || logsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-blue-800"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
          <SparklesIcon className="h-6 w-6 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    )
  }

  const filteredTasks = tasks.filter(task => {
    const statusMatch = filter === 'all' || 
      (filter === 'pending' && !task.completed) || 
      (filter === 'completed' && task.completed)
    
    const priorityMatch = priorityFilter === 'all' || task.priority === priorityFilter
    
    return statusMatch && priorityMatch
  })

  const completedCount = tasks.filter(task => task.completed).length
  const pendingCount = tasks.filter(task => !task.completed).length
  const totalCount = tasks.length
  const highPriorityCount = tasks.filter(task => task.priority === 'high' && !task.completed).length

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold gradient-text mb-2">Admin Dashboard</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
            Manage users, tasks, and monitor community activity
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mb-8 flex justify-center">
        <button
          onClick={() => setShowCreateTask(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <PlusIcon className="h-5 w-5" />
          <span>Create Task</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-8">
        <div className="flex justify-center space-x-4">
          {[
            { id: 'users', name: 'Users', icon: UserGroupIcon },
            { id: 'tasks', name: 'All Tasks', icon: ClipboardDocumentListIcon },
            { id: 'logs', name: 'Completion Log', icon: CheckCircleSolidIcon },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'users' | 'tasks' | 'logs')}
              className={`
                relative overflow-hidden px-6 py-3 rounded-2xl font-semibold flex items-center space-x-2
                transition-all duration-300 transform hover:scale-105 active:scale-95
                ${activeTab === tab.id
                  ? `
                    bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25
                    before:absolute before:inset-0 before:rounded-2xl 
                    before:bg-gradient-to-r before:from-white/20 before:to-transparent 
                    before:opacity-50 before:pointer-events-none
                  `
                  : `
                    bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                    text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100
                    shadow-lg hover:shadow-xl
                  `
                }
              `}
            >
              <tab.icon className="h-5 w-5" />
              <span className="relative z-10">{tab.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Community Members</h3>
            <p className="text-gray-600 dark:text-gray-400 font-medium">Manage user information and track activity</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200/50 dark:divide-gray-700/50">
              <thead className="table-header">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Room</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tasks</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200/50 dark:divide-gray-700/50">
                {users.map((userData) => {
                  const userIsOnline = isUserOnline(userData.id)
                  
                  return (
                    <tr key={userData.id} className="table-row">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg">
                              <span className="text-blue-600 dark:text-blue-300 font-bold">
                                {userData.name[0]}{userData.lastname[0]}
                              </span>
                            </div>
                            {userIsOnline && (
                              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full shadow-lg animate-pulse"></div>
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {userData.name} {userData.lastname}
                            </div>
                            {userData.admin && (
                              <span className="inline-flex items-center px-2 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/25">
                                Admin
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-gray-100 font-medium">{userData.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-3 py-1 rounded-xl text-sm font-bold bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300">
                          Room {userData.roomNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold ${userIsOnline ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25' : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300'}`}>
                          {userIsOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <ClipboardDocumentListIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {userData._count.assignedTasks}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-medium">
                        {formatDistanceToNow(new Date(userData.createdAt), { addSuffix: true })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="card hover:shadow-2xl transform transition-all duration-300 hover:scale-105">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <ClipboardDocumentListIcon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalCount}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Tasks</p>
                </div>
              </div>
            </div>
            <div className="card hover:shadow-2xl transform transition-all duration-300 hover:scale-105">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-yellow-500/25">
                  <ClockIcon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{pendingCount}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Pending</p>
                </div>
              </div>
            </div>
            <div className="card hover:shadow-2xl transform transition-all duration-300 hover:scale-105">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-500/25">
                  <CheckCircleSolidIcon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{completedCount}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Completed</p>
                </div>
              </div>
            </div>
            <div className="card hover:shadow-2xl transform transition-all duration-300 hover:scale-105">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/25">
                  <FireIcon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{highPriorityCount}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">High Priority</p>
                </div>
              </div>
            </div>
          </div>

          {/* Filter buttons */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 justify-center">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center">Status:</span>
              {(['all', 'pending', 'completed'] as const).map((filterOption) => (
                <button
                  key={filterOption}
                  onClick={() => setFilter(filterOption)}
                  className={`relative overflow-hidden px-4 py-2 rounded-2xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 active:scale-95 ${filter === filterOption ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300'}`}
                >
                  <span className="relative z-10">{filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center">Priority:</span>
              {(['all', 'high', 'medium', 'low'] as const).map((priorityOption) => (
                <button
                  key={priorityOption}
                  onClick={() => setPriorityFilter(priorityOption)}
                  className={`relative overflow-hidden px-4 py-2 rounded-2xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 active:scale-95 ${priorityFilter === priorityOption ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/25' : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300'}`}
                >
                  <span className="relative z-10">{priorityOption.charAt(0).toUpperCase() + priorityOption.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tasks */}
          <div className="space-y-6">
            {filteredTasks.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <ClipboardDocumentListIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No tasks found</h3>
                <p className="text-gray-500 dark:text-gray-400 font-medium">No tasks match the current filters.</p>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const priorityConfig = getPriorityConfig(task.priority)
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed

                return (
                  <div key={task.id} className={`card hover:shadow-2xl transform transition-all duration-300 hover:scale-[1.02] ${task.completed ? 'opacity-75' : ''} ${isOverdue ? 'ring-2 ring-red-500/50' : ''}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <button
                            onClick={() => toggleTaskCompletion(task.id, task.completed)}
                            disabled={updating === task.id}
                            className={`w-8 h-8 rounded-2xl flex items-center justify-center transition-all duration-200 transform hover:scale-110 active:scale-95 ${task.completed ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25' : 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-400 dark:text-gray-500'} ${updating === task.id ? 'animate-pulse' : ''}`}
                          >
                            {updating === task.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            ) : task.completed ? (
                              <CheckCircleSolidIcon className="h-5 w-5" />
                            ) : (
                              <CheckCircleSolidIcon className="h-5 w-5" />
                            )}
                          </button>
                          <h3 className={`text-xl font-bold ${task.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>
                            {task.title}
                          </h3>
                          {isOverdue && (
                            <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25 animate-pulse-glow">
                              <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                              Overdue
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className={`text-gray-600 dark:text-gray-400 mb-4 leading-relaxed ${task.completed ? 'line-through' : ''}`}>
                            {task.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-white bg-gradient-to-r ${priorityConfig.gradient} shadow-lg ${priorityConfig.shadow}`}>
                            {priorityConfig.icon}
                            <span className="ml-1">{priorityConfig.text}</span>
                          </span>
                          <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 text-blue-700 dark:text-blue-300">
                            <UserIcon className="h-3 w-3 mr-1" />
                            {task.assignedTo.name} {task.assignedTo.lastname} (Room {task.assignedTo.roomNumber})
                          </span>
                          {task.dueDate && (
                            <span className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold ${isOverdue ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25' : 'bg-gradient-to-r from-indigo-100 to-indigo-200 dark:from-indigo-900 dark:to-indigo-800 text-indigo-700 dark:text-indigo-300'}`}>
                              <CalendarIcon className="h-3 w-3 mr-1" />
                              Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
                            </span>
                          )}
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                            {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => openEditTaskModal(task)}
                          className="p-2 rounded-xl bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 text-blue-600 dark:text-blue-300 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95"
                          title="Edit task"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteTask(task.id)}
                          disabled={deleting === task.id}
                          className="p-2 rounded-xl bg-gradient-to-r from-red-100 to-red-200 dark:from-red-900 dark:to-red-800 text-red-600 dark:text-red-300 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete task"
                        >
                          {deleting === task.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-600 border-t-transparent"></div>
                          ) : (
                            <TrashIcon className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="card">
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Task Completion Log</h3>
            <p className="text-gray-600 dark:text-gray-400 font-medium">Track when users complete tasks and monitor overdue completions</p>
          </div>
          
          <div className="space-y-4">
            {taskLogs.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <CheckCircleSolidIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No completions yet</h3>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Task completions will appear here when users finish their tasks.</p>
              </div>
            ) : (
              taskLogs.map((log) => (
                <div key={log.id} className={`card hover:shadow-xl transform transition-all duration-300 hover:scale-[1.02] ${log.wasOverdue ? 'ring-2 ring-red-500/50' : 'ring-2 ring-green-500/50'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className={`w-8 h-8 rounded-2xl flex items-center justify-center ${log.wasOverdue ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gradient-to-r from-green-500 to-green-600'} text-white shadow-lg`}>
                          {log.wasOverdue ? (
                            <ExclamationTriangleIcon className="h-5 w-5" />
                          ) : (
                            <CheckCircleSolidIcon className="h-5 w-5" />
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                          {log.taskTitle}
                        </h3>
                        {log.wasOverdue && (
                          <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25">
                            Completed Late
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 text-blue-700 dark:text-blue-300">
                          <UserIcon className="h-3 w-3 mr-1" />
                          {log.user.name} {log.user.lastname} (Room {log.user.roomNumber})
                        </span>
                        <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 text-purple-700 dark:text-purple-300">
                          <ClockIcon className="h-3 w-3 mr-1" />
                          Completed {formatDistanceToNow(new Date(log.completedAt), { addSuffix: true })}
                        </span>
                        {log.taskDueDate && (
                          <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300">
                            <CalendarIcon className="h-3 w-3 mr-1" />
                            Due {format(new Date(log.taskDueDate), 'MMM d, yyyy')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {showCreateTask && (
        <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 animate-fade-in">
          <div className="modal-content rounded-2xl p-8 w-full max-w-lg mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create New Task</h3>
              <button
                onClick={() => setShowCreateTask(false)}
                className="p-2 rounded-2xl bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Task Title</label>
                <input
                  type="text"
                  value={taskData.title}
                  onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
                  placeholder="Enter task title"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={taskData.description}
                  onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
                  placeholder="Enter task description"
                  rows={3}
                  className="w-full px-4 py-3 rounded-2xl border-0 resize-none bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 shadow-inner shadow-gray-200/50 dark:shadow-gray-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:shadow-lg transition-all duration-200 backdrop-blur-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Assign To</label>
                <select
                  value={taskData.assignedToId}
                  onChange={(e) => setTaskData({ ...taskData, assignedToId: e.target.value })}
                  className="input"
                >
                  <option value="">Select a user</option>
                  {users.map((userData) => (
                    <option key={userData.id} value={userData.id}>
                      {userData.name} {userData.lastname} (Room {userData.roomNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Priority</label>
                  <select
                    value={taskData.priority}
                    onChange={(e) => setTaskData({ ...taskData, priority: e.target.value as 'low' | 'medium' | 'high' })}
                    className="input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Due Date</label>
                  <input
                    type="date"
                    value={taskData.dueDate}
                    onChange={(e) => setTaskData({ ...taskData, dueDate: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowCreateTask(false)}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={createTask}
                  disabled={!taskData.title || !taskData.assignedToId || submitting}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Creating...</span>
                    </div>
                  ) : (
                    'Create Task'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditTask && (
        <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 animate-fade-in">
          <div className="modal-content rounded-2xl p-8 w-full max-w-lg mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Edit Task</h3>
              <button
                onClick={() => setShowEditTask(null)}
                className="p-2 rounded-2xl bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Task Title</label>
                <input
                  type="text"
                  value={editTaskData.title}
                  onChange={(e) => setEditTaskData({ ...editTaskData, title: e.target.value })}
                  placeholder="Enter task title"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={editTaskData.description}
                  onChange={(e) => setEditTaskData({ ...editTaskData, description: e.target.value })}
                  placeholder="Enter task description"
                  rows={3}
                  className="w-full px-4 py-3 rounded-2xl border-0 resize-none bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 shadow-inner shadow-gray-200/50 dark:shadow-gray-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:shadow-lg transition-all duration-200 backdrop-blur-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Priority</label>
                  <select
                    value={editTaskData.priority}
                    onChange={(e) => setEditTaskData({ ...editTaskData, priority: e.target.value as 'low' | 'medium' | 'high' })}
                    className="input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Due Date</label>
                  <input
                    type="date"
                    value={editTaskData.dueDate}
                    onChange={(e) => setEditTaskData({ ...editTaskData, dueDate: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={editTaskData.completed}
                    onChange={(e) => setEditTaskData({ ...editTaskData, completed: e.target.checked })}
                    className="w-5 h-5 rounded-lg border-2 border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 focus:ring-2 bg-white dark:bg-gray-800"
                  />
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Mark as completed</span>
                </label>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowEditTask(null)}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={updateTask}
                  disabled={!editTaskData.title || submitting}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Updating...</span>
                    </div>
                  ) : (
                    'Update Task'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
} 