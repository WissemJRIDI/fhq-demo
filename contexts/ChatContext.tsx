'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { encryptMessage, decryptMessage } from '@/lib/encryption'
import toast from 'react-hot-toast'
import { io, Socket } from 'socket.io-client'
import { usePathname } from 'next/navigation'

interface User {
  id: string
  name: string
  lastname: string
  roomNumber: string
  avatar?: string
}

interface ChatMember {
  id: string
  userId: string
  user: User
}

interface Chat {
  id: string
  name: string
  isGroup: boolean
  members: ChatMember[]
  messages?: Message[]
  createdAt: string
  updatedAt: string
  unreadCount?: number
  lastMessageTime?: string
}

interface Message {
  id: string
  content: string
  iv?: string
  senderId: string
  chatId: string
  createdAt: string
  sender: User
  isRead?: boolean
}

interface OnlineUser {
  userId: string
  lastSeen: Date
  currentPage?: string
  isOnline: boolean
}

interface ChatContextType {
  chats: Chat[]
  activeChat: Chat | null
  messages: Message[]
  users: User[]
  onlineUsers: Map<string, OnlineUser>
  loading: boolean
  socket: Socket | null
  totalUnreadCount: number
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting'
  setActiveChat: (chat: Chat | null) => void
  sendMessage: (content: string) => Promise<void>
  createChat: (name: string, isGroup: boolean, memberIds: string[]) => Promise<Chat | undefined>
  fetchChats: () => Promise<void>
  fetchUsers: () => Promise<void>
  markChatAsRead: (chatId: string) => void
  markAllMessagesAsRead: (chatId: string) => Promise<void>
  isUserOnline: (userId: string) => boolean
  getUserStatus: (userId: string) => OnlineUser | null
  emitEvent: (event: string, data: any) => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChat, setActiveChat] = useState<Chat | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [onlineUsers, setOnlineUsers] = useState<Map<string, OnlineUser>>(new Map())
  const [loading, setLoading] = useState(false)
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'reconnecting'>('disconnected')
  const { user, token } = useAuth()
  const pathname = usePathname()

  // Calculate total unread count
  const totalUnreadCount = chats.reduce((total, chat) => total + (chat.unreadCount || 0), 0)

  // Sort chats by last message time and unread status
  const sortedChats = [...chats].sort((a, b) => {
    // First, prioritize chats with unread messages
    if (a.unreadCount && !b.unreadCount) return -1
    if (!a.unreadCount && b.unreadCount) return 1
    
    // Then sort by last message time
    const aTime = a.lastMessageTime || a.updatedAt
    const bTime = b.lastMessageTime || b.updatedAt
    return new Date(bTime).getTime() - new Date(aTime).getTime()
  })

  // Fallback polling for mobile when Socket.IO fails
  useEffect(() => {
    if (connectionStatus === 'disconnected' && user && token) {
      console.log('Socket disconnected, starting fallback polling')
      
      const fallbackInterval = setInterval(async () => {
        try {
          // Poll for new messages in active chat
          if (activeChat) {
            const response = await fetch(`/api/chats/${activeChat.id}/messages`, {
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            })
            
            if (response.ok) {
              const newMessages = await response.json()
              setMessages(prev => {
                const existingIds = new Set(prev.map(m => m.id))
                const freshMessages = newMessages.filter((m: Message) => !existingIds.has(m.id))
                if (freshMessages.length > 0) {
                  console.log('Fallback polling found new messages:', freshMessages.length)
                  return [...prev, ...freshMessages]
                }
                return prev
              })
            }
          }
          
          // Poll for chat updates
          const chatsResponse = await fetch('/api/chats', {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          })
          
          if (chatsResponse.ok) {
            const updatedChats = await chatsResponse.json()
            setChats(prev => {
              const hasChanges = JSON.stringify(prev) !== JSON.stringify(updatedChats)
              if (hasChanges) {
                console.log('Fallback polling found chat updates')
                return updatedChats
              }
              return prev
            })
          }
        } catch (error) {
          console.error('Fallback polling error:', error)
        }
      }, 3000) // Poll every 3 seconds when disconnected
      
      return () => {
        clearInterval(fallbackInterval)
      }
    }
  }, [connectionStatus, user, token, activeChat])

  // Helper functions for user presence
  const isUserOnline = useCallback((userId: string): boolean => {
    const userStatus = onlineUsers.get(userId)
    return userStatus?.isOnline || false
  }, [onlineUsers])

  const getUserStatus = useCallback((userId: string): OnlineUser | null => {
    return onlineUsers.get(userId) || null
  }, [onlineUsers])

  // Generic event emitter for real-time updates
  const emitEvent = useCallback((event: string, data: any) => {
    if (socket && socket.connected) {
      socket.emit(event, data)
    } else {
      console.warn('Socket not connected, event not sent:', event)
    }
  }, [socket])

  // Mark chat as read
  const markChatAsRead = useCallback((chatId: string) => {
    setChats(prev => prev.map(chat => 
      chat.id === chatId 
        ? { ...chat, unreadCount: 0 }
        : chat
    ))
    
    // Mark messages as read via socket for both private and group chats
    if (socket && socket.connected) {
      socket.emit('markAsRead', { chatId })
    }
  }, [socket])

  // Mark all messages as read (when typing starts)
  const markAllMessagesAsRead = useCallback(async (chatId: string) => {
    try {
      // Call API to mark messages as read on server
      const response = await fetch(`/api/chats/${chatId}/messages`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'markAsRead'
        }),
      })

      if (response.ok) {
        // Update local state - mark all messages from other users as read
        setMessages(prev => prev.map(msg => 
          msg.chatId === chatId && msg.senderId !== user?.id ? { ...msg, isRead: true } : msg
        ))
        
        // Update chat unread count
        setChats(prev => prev.map(chat => 
          chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
        ))
        
        // Notify other users via socket
        if (socket && socket.connected) {
          socket.emit('markAllMessagesAsRead', { chatId })
        }
      }
    } catch (error) {
      console.error('Error marking messages as read:', error)
    }
  }, [socket, user?.id, token])

  // Send heartbeat to track user activity
  useEffect(() => {
    if (socket && socket.connected) {
      const heartbeatInterval = setInterval(() => {
        socket.emit('heartbeat')
      }, 30000) // Every 30 seconds

      return () => clearInterval(heartbeatInterval)
    }
  }, [socket])

  // Track page changes
  useEffect(() => {
    if (socket && socket.connected && pathname) {
      const page = pathname.split('/').pop() || 'dashboard'
      socket.emit('pageChange', { page })
    }
  }, [socket?.connected, pathname]) // Only depend on connection and pathname

  // Fetch initial data when user is authenticated
  useEffect(() => {
    if (user && token) {
      fetchChats()
      fetchUsers()
    }
  }, [user, token])

  // Initialize Socket.IO connection
  useEffect(() => {
    if (user && token && !socket) {
      console.log('Initializing socket connection for user:', user.id)
      
      // Initialize the socket endpoint first
      fetch('/api/socket', { method: 'GET' })
        .then(() => {
          console.log('Socket endpoint initialized')
        })
        .catch(error => {
          console.log('Socket endpoint initialization failed, continuing anyway:', error)
        })
      
      const socketInstance = io(process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '', {
        path: '/api/socket',
        auth: {
          token
        },
        // Enhanced mobile compatibility settings
        transports: ['polling', 'websocket'],
        forceNew: false, // Don't force new connection
        // Mobile-specific timeouts and settings
        timeout: 20000,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        randomizationFactor: 0.5,
        // Upgrade settings for mobile
        upgrade: true,
        rememberUpgrade: false,
        // Additional mobile optimizations
        autoConnect: true,
        closeOnBeforeunload: false
      })

      // Enhanced connection event handling
      socketInstance.on('connect', () => {
        console.log('Connected to chat server with socket ID:', socketInstance.id)
        console.log('Transport:', socketInstance.io.engine.transport.name)
        setConnectionStatus('connected')
        
        // Send a test ping to verify connection
        socketInstance.emit('ping')
      })

      socketInstance.on('connect_error', (error) => {
        console.error('Socket connection error:', error)
        setConnectionStatus('disconnected')
        // Try to reconnect with polling only on mobile
        if (typeof navigator !== 'undefined' && navigator.userAgent.match(/Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i)) {
          console.log('Mobile device detected, forcing polling transport')
          socketInstance.io.opts.transports = ['polling']
        }
      })

      socketInstance.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason)
        setConnectionStatus('disconnected')
        if (reason === 'io server disconnect') {
          // Server disconnected, reconnect manually
          socketInstance.connect()
        }
      })

      socketInstance.on('reconnect', (attemptNumber) => {
        console.log('Socket reconnected after', attemptNumber, 'attempts')
        setConnectionStatus('connected')
      })

      socketInstance.on('reconnect_attempt', (attemptNumber) => {
        console.log('Socket reconnection attempt:', attemptNumber)
        setConnectionStatus('reconnecting')
      })

      socketInstance.on('reconnect_error', (error) => {
        console.error('Socket reconnection error:', error)
        setConnectionStatus('disconnected')
      })

      socketInstance.on('reconnect_failed', () => {
        console.error('Socket reconnection failed')
        setConnectionStatus('disconnected')
        // Force page reload as last resort
        setTimeout(() => {
          window.location.reload()
        }, 5000)
      })

      // Mobile-specific event handlers
      socketInstance.on('pong', () => {
        console.log('Received pong from server')
      })

      socketInstance.on('joinedChat', ({ chatId }: { chatId: string }) => {
        console.log('Successfully joined chat:', chatId)
      })

      socketInstance.on('leftChat', ({ chatId }: { chatId: string }) => {
        console.log('Successfully left chat:', chatId)
      })

      socketInstance.on('messageSent', ({ messageId }: { messageId: string }) => {
        console.log('Message sent confirmation:', messageId)
      })

      // Handle transport upgrades - using engine events
      socketInstance.io.engine.on('upgrade', () => {
        console.log('Transport upgraded to:', socketInstance.io.engine.transport.name)
      })

      socketInstance.io.engine.on('upgradeError', (error: any) => {
        console.log('Transport upgrade error:', error)
      })

      // === USER PRESENCE EVENTS ===
      
      socketInstance.on('onlineUsers', (users: Array<{ userId: string, lastSeen: Date, currentPage?: string }>) => {
        console.log('Received online users:', users)
        const newOnlineUsers = new Map<string, OnlineUser>()
        users.forEach(u => {
          newOnlineUsers.set(u.userId, {
            ...u,
            isOnline: true
          })
        })
        setOnlineUsers(newOnlineUsers)
      })

      socketInstance.on('userOnline', ({ userId, timestamp }: { userId: string, timestamp: Date }) => {
        console.log(`User ${userId} came online`)
        setOnlineUsers(prev => {
          const newMap = new Map(prev)
          const wasAlreadyOnline = newMap.has(userId) && newMap.get(userId)?.isOnline
          
          newMap.set(userId, {
            userId,
            lastSeen: new Date(timestamp),
            isOnline: true
          })
          
          // Only show toast if user wasn't already marked as online
          if (!wasAlreadyOnline) {
            const onlineUser = users.find(u => u.id === userId)
            if (onlineUser && userId !== user?.id) {
              toast.success(`${onlineUser.name} ${onlineUser.lastname} is now online`, {
                duration: 3000
              })
            }
          }
          
          return newMap
        })
      })

      socketInstance.on('userOffline', ({ userId, timestamp }: { userId: string, timestamp: Date }) => {
        console.log(`User ${userId} went offline`)
        setOnlineUsers(prev => {
          const newMap = new Map(prev)
          const user = newMap.get(userId)
          if (user) {
            newMap.set(userId, {
              ...user,
              lastSeen: new Date(timestamp),
              isOnline: false
            })
          }
          return newMap
        })
      })

      socketInstance.on('userPageChange', ({ userId, page, timestamp }: { 
        userId: string, 
        page: string, 
        timestamp: Date 
      }) => {
        console.log(`User ${userId} navigated to ${page}`)
        setOnlineUsers(prev => {
          const newMap = new Map(prev)
          const user = newMap.get(userId)
          if (user) {
            newMap.set(userId, {
              ...user,
              currentPage: page,
              lastSeen: new Date(timestamp)
            })
          }
          return newMap
        })
      })

      // === CHAT EVENTS ===

      socketInstance.on('newMessage', (message: Message) => {
        console.log('Received new message:', message)
        
        // Add message to the messages list
        setMessages(prev => {
          // Check if message is already in the list to avoid duplicates
          if (prev.find(m => m.id === message.id)) {
            console.log('Message already exists, skipping duplicate')
            return prev
          }
          
          console.log('Adding new message to messages list')
          return [...prev, message]
        })
        
        // Update the chat's last message and unread count
        setChats(prev => prev.map(chat => {
          if (chat.id === message.chatId) {
            const isOwnMessage = message.senderId === user?.id
            let newUnreadCount = chat.unreadCount || 0
            
            // Only increment unread count for messages from other users
            if (!isOwnMessage) {
              newUnreadCount += 1
            }
            
            return {
              ...chat,
              messages: [message],
              updatedAt: message.createdAt,
              lastMessageTime: message.createdAt,
              unreadCount: newUnreadCount
            }
          }
          return chat
        }))
      })

      socketInstance.on('messageUpdate', ({ type, chatId, message, readByUserId }: {
        type: 'new_message' | 'messages_read',
        chatId: string,
        message?: Message,
        readByUserId?: string
      }) => {
        if (type === 'new_message' && message) {
          // Update chat unread count for non-active chats
          setChats(prev => prev.map(chat => {
            if (chat.id === chatId && activeChat?.id !== chatId && message.senderId !== user?.id) {
              return {
                ...chat,
                unreadCount: (chat.unreadCount || 0) + 1,
                lastMessageTime: message.createdAt
              }
            }
            return chat
          }))
        } else if (type === 'messages_read' && readByUserId) {
          // Update message read status for messages sent by current user
          setMessages(prev => prev.map(msg => 
            msg.chatId === chatId && msg.senderId === user?.id ? { ...msg, isRead: true } : msg
          ))
          
          // If someone else read messages in the current active chat, update the chat's unread count
          if (readByUserId !== user?.id) {
            setChats(prev => prev.map(chat => 
              chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
            ))
          }
        }
      })

      socketInstance.on('allMessagesRead', ({ chatId, readByUserId }: { 
        chatId: string, 
        readByUserId: string 
      }) => {
        console.log(`All messages in chat ${chatId} marked as read by user ${readByUserId}`)
        
        // Update message read status for messages sent by current user
        setMessages(prev => prev.map(msg => 
          msg.chatId === chatId && msg.senderId === user?.id ? { ...msg, isRead: true } : msg
        ))
      })

      socketInstance.on('userTyping', ({ userId, isTyping }: { userId: string, isTyping: boolean }) => {
        // Handle typing indicators
        console.log(`User ${userId} is ${isTyping ? 'typing' : 'not typing'}`)
      })

      // === POSTS EVENTS ===

      socketInstance.on('newPost', ({ post, timestamp }: { post: any, timestamp: Date }) => {
        console.log('New post created:', post)
        
        // Show notification
        toast.success(`${post.author.name} ${post.author.lastname} created a new post`, {
          duration: 4000
        })
        
        // Trigger a refresh of posts data
        window.dispatchEvent(new CustomEvent('refreshPosts', { detail: { post } }))
      })

      socketInstance.on('postReactionUpdate', ({ postId, reaction, type, userId }: {
        postId: string,
        reaction: any,
        type: 'add' | 'remove',
        userId: string
      }) => {
        console.log(`Post reaction ${type}:`, postId, reaction)
        
        // Trigger a refresh of posts data
        window.dispatchEvent(new CustomEvent('refreshPosts', { 
          detail: { postId, reaction, type, userId } 
        }))
      })

      // === TASKS EVENTS ===

      socketInstance.on('taskUpdate', ({ task, updatedBy, timestamp }: {
        task: any,
        updatedBy: string,
        timestamp: Date
      }) => {
        console.log('Task updated:', task)
        
        // Show notification
        const updatedByUser = users.find(u => u.id === updatedBy)
        if (updatedByUser) {
          toast.success(`${updatedByUser.name} ${updatedByUser.lastname} updated a task`, {
            duration: 4000
          })
        }
        
        // Trigger a refresh of tasks data
        window.dispatchEvent(new CustomEvent('refreshTasks', { detail: { task, updatedBy } }))
      })

      socketInstance.on('newTask', ({ task, createdBy, timestamp }: {
        task: any,
        createdBy: string,
        timestamp: Date
      }) => {
        console.log('New task created:', task)
        
        // Show notification
        const createdByUser = users.find(u => u.id === createdBy)
        if (createdByUser) {
          toast.success(`${createdByUser.name} ${createdByUser.lastname} created a new task`, {
            duration: 4000
          })
        }
        
        // Trigger a refresh of tasks data
        window.dispatchEvent(new CustomEvent('refreshTasks', { detail: { task, createdBy } }))
      })

      // === USER EVENTS ===

      socketInstance.on('userUpdate', ({ user: updatedUser, timestamp }: {
        user: any,
        timestamp: Date
      }) => {
        console.log('User updated:', updatedUser)
        
        // Update users list
        setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u))
        
        // Trigger a refresh of user data
        window.dispatchEvent(new CustomEvent('refreshUsers', { detail: { user: updatedUser } }))
      })

      // === ADMIN EVENTS ===

      socketInstance.on('adminUpdate', ({ action, target, data, adminId, timestamp }: {
        action: string,
        target: string,
        data: any,
        adminId: string,
        timestamp: Date
      }) => {
        console.log('Admin action:', action, target, data)
        
        // Show notification
        const admin = users.find(u => u.id === adminId)
        if (admin) {
          toast.success(`Admin ${admin.name} ${admin.lastname} performed action: ${action}`, {
            duration: 4000
          })
        }
        
        // Trigger appropriate refresh based on target
        if (target === 'users') {
          window.dispatchEvent(new CustomEvent('refreshUsers', { detail: { action, data } }))
        } else if (target === 'tasks') {
          window.dispatchEvent(new CustomEvent('refreshTasks', { detail: { action, data } }))
        }
      })

      // === GENERAL EVENTS ===

      socketInstance.on('dataUpdate', ({ type, data, userId, timestamp }: {
        type: string,
        data: any,
        userId: string,
        timestamp: Date
      }) => {
        console.log('Data update:', type, data)
        
        // Trigger appropriate refresh based on type
        window.dispatchEvent(new CustomEvent(`refresh${type}`, { detail: { data, userId } }))
      })

      setSocket(socketInstance)

      // Handle page visibility changes for mobile
      const handleVisibilityChange = () => {
        if (document.hidden) {
          console.log('Page hidden, maintaining socket connection')
        } else {
          console.log('Page visible, checking socket connection')
          if (!socketInstance.connected) {
            console.log('Socket disconnected while page was hidden, reconnecting...')
            socketInstance.connect()
          }
        }
      }

      document.addEventListener('visibilitychange', handleVisibilityChange)

      // Handle mobile app state changes
      const handleAppStateChange = () => {
        if (!socketInstance.connected) {
          console.log('App resumed, reconnecting socket...')
          socketInstance.connect()
        }
      }

      window.addEventListener('focus', handleAppStateChange)
      window.addEventListener('online', handleAppStateChange)

      return () => {
        console.log('Cleaning up socket connection')
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        window.removeEventListener('focus', handleAppStateChange)
        window.removeEventListener('online', handleAppStateChange)
        if (socketInstance.connected) {
          socketInstance.disconnect()
        }
        setSocket(null)
      }
    }
  }, [user?.id, token])

  // Join chat rooms when chats are loaded
  useEffect(() => {
    if (socket && socket.connected && chats.length > 0) {
      // Keep track of joined rooms to prevent duplicates
      const joinedRooms = new Set<string>()
      
      chats.forEach(chat => {
        if (!joinedRooms.has(chat.id)) {
          socket.emit('joinChat', chat.id)
          joinedRooms.add(chat.id)
        }
      })
    }
  }, [socket?.connected, chats.length]) // Only depend on connection status and chat count

  const getPrivateKey = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(`privateKey_${user?.id}`)
    }
    return null
  }

  const sendMessage = async (content: string) => {
    if (!activeChat || !user) return

    try {
      let encryptedContent = content
      let iv = undefined

      // For now, we'll send messages unencrypted
      // TODO: Implement proper E2E encryption with public keys
      
      const response = await fetch(`/api/chats/${activeChat.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: encryptedContent,
          iv,
        }),
      })

      if (response.ok) {
        const message = await response.json()
        
        // Update chat's last message time
        setChats(prev => prev.map(chat => 
          chat.id === activeChat.id 
            ? { ...chat, lastMessageTime: message.createdAt, updatedAt: message.createdAt }
            : chat
        ))

        // Emit the message via socket if connected
        if (socket && socket.connected) {
          socket.emit('sendMessage', message)
        } else {
          // If socket is not connected, add message locally as fallback
          setMessages(prev => {
            // Check for duplicates
            if (prev.find(m => m.id === message.id)) {
              return prev
            }
            return [...prev, message]
          })
        }
      } else {
        toast.error('Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
    }
  }

  const createChat = async (name: string, isGroup: boolean, memberIds: string[]): Promise<Chat | undefined> => {
    console.log('createChat called with:', { name, isGroup, memberIds })
    
    try {
      const response = await fetch('/api/chats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          isGroup,
          memberIds,
        }),
      })

      console.log('createChat API response status:', response.status)

      if (response.ok) {
        const chat = await response.json()
        console.log('createChat API response data:', chat)
        
        // Check if this chat already exists in our local state
        const existingChatIndex = chats.findIndex(c => c.id === chat.id)
        console.log('Existing chat index in local state:', existingChatIndex)
        
        if (existingChatIndex === -1) {
          // Chat doesn't exist locally, add it
          console.log('Adding new chat to local state')
          setChats(prev => [chat, ...prev])
          toast.success('Chat created successfully!')
        } else {
          // Chat already exists, just move it to the top
          console.log('Moving existing chat to top of list')
          setChats(prev => {
            const updatedChats = [...prev]
            const existingChat = updatedChats.splice(existingChatIndex, 1)[0]
            return [existingChat, ...updatedChats]
          })
        }
        
        // Join the chat room if socket is connected
        if (socket && socket.connected) {
          socket.emit('joinChat', chat.id)
        }
        
        return chat
      } else {
        const errorData = await response.json()
        console.error('createChat API error:', errorData)
        toast.error('Failed to create chat')
        return undefined
      }
    } catch (error) {
      console.error('Error creating chat:', error)
      toast.error('Failed to create chat')
      return undefined
    }
  }

  const fetchChats = async () => {
    if (!token) return
    
    setLoading(true)
    try {
      const response = await fetch('/api/chats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setChats(data)
      } else {
        toast.error('Failed to load chats')
      }
    } catch (error) {
      console.error('Error fetching chats:', error)
      toast.error('Failed to load chats')
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    if (!token) return
    
    try {
      const response = await fetch('/api/users', {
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
    }
  }

  // Fetch messages when active chat changes
  useEffect(() => {
    if (activeChat && token) {
      const fetchMessages = async () => {
        try {
          const response = await fetch(`/api/chats/${activeChat.id}/messages`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          })

          if (response.ok) {
            const data = await response.json()
            
            // Decrypt messages if needed
            const decryptedMessages = data.map((message: Message) => {
              // For now, messages are stored unencrypted
              // TODO: Implement proper E2E decryption
              return message
            })
            
            setMessages(decryptedMessages)
            
            // Mark chat as read when opening and clear unread count
            markChatAsRead(activeChat.id)
            
            // Also mark all messages as read on the server
            markAllMessagesAsRead(activeChat.id)
          }
        } catch (error) {
          console.error('Error fetching messages:', error)
        }
      }

      fetchMessages()
    } else {
      setMessages([])
    }
  }, [activeChat?.id, token]) // Only depend on activeChat.id to avoid infinite loops

  // Auto-mark active chat as read when new messages arrive
  useEffect(() => {
    if (activeChat) {
      // Clear unread count for active chat when it has new messages
      setChats(prev => prev.map(chat => 
        chat.id === activeChat.id 
          ? { ...chat, unreadCount: 0 }
          : chat
      ))
    }
  }, [activeChat?.id, messages.length]) // React to message count changes

  return (
    <ChatContext.Provider value={{
      chats: sortedChats,
      activeChat,
      messages,
      users,
      onlineUsers,
      loading,
      socket,
      totalUnreadCount,
      connectionStatus,
      setActiveChat,
      sendMessage,
      createChat,
      fetchChats,
      fetchUsers,
      markChatAsRead,
      markAllMessagesAsRead,
      isUserOnline,
      getUserStatus,
      emitEvent
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
} 