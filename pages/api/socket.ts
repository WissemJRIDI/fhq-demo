import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'
import { verifyToken } from '@/lib/auth'

// Store connected users and their status
const connectedUsers = new Map<string, {
  userId: string
  socketId: string
  lastSeen: Date
  currentPage?: string
  isInChat?: boolean
}>()

// Track which users have already been announced as online
const announcedOnlineUsers = new Set<string>()

const SocketHandler = (req: NextApiRequest, res: any) => {
  if (res.socket.server.io) {
    console.log('Socket is already running')
    res.end()
    return
  }

  console.log('Socket is initializing')
  const io = new ServerIO(res.socket.server, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      credentials: true
    },
    // Enhanced mobile compatibility settings
    transports: ['polling', 'websocket'],
    allowEIO3: true,
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 30000,
    maxHttpBufferSize: 1e6,
    // Mobile-specific optimizations
    allowUpgrades: true,
    perMessageDeflate: false,
    httpCompression: false,
    // Connection settings for mobile networks
    connectTimeout: 45000
  })
  res.socket.server.io = io

  io.use((socket: any, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) {
        return next(new Error('Authentication error'))
      }

      const decoded = verifyToken(token)
      if (!decoded) {
        return next(new Error('Authentication error'))
      }

      socket.userId = decoded.userId
      next()
    } catch (err) {
      next(new Error('Authentication error'))
    }
  })

  io.on('connection', (socket: any) => {
    console.log(`User ${socket.userId} connected with transport: ${socket.conn.transport.name}`)

    // Check if user was already online
    const wasAlreadyOnline = connectedUsers.has(socket.userId)
    const wasAlreadyAnnounced = announcedOnlineUsers.has(socket.userId)

    // If user was already connected, disconnect the old connection
    if (wasAlreadyOnline) {
      const existingUser = connectedUsers.get(socket.userId)
      if (existingUser && existingUser.socketId !== socket.id) {
        console.log(`Disconnecting old connection for user ${socket.userId}`)
        const oldSocket = io.sockets.sockets.get(existingUser.socketId)
        if (oldSocket) {
          oldSocket.disconnect()
        }
      }
    }

    // Track user connection
    connectedUsers.set(socket.userId, {
      userId: socket.userId,
      socketId: socket.id,
      lastSeen: new Date(),
      currentPage: 'dashboard',
      isInChat: false
    })

    // Log transport upgrades for debugging mobile issues
    socket.conn.on('upgrade', () => {
      console.log(`User ${socket.userId} upgraded to transport: ${socket.conn.transport.name}`)
    })

    socket.conn.on('upgradeError', (error: any) => {
      console.log(`User ${socket.userId} upgrade error:`, error)
    })

    // Only broadcast user online status if they weren't already announced
    if (!wasAlreadyAnnounced) {
      announcedOnlineUsers.add(socket.userId)
      socket.broadcast.emit('userOnline', {
        userId: socket.userId,
        timestamp: new Date()
      })
      console.log(`Broadcasting user ${socket.userId} came online`)
    } else {
      console.log(`User ${socket.userId} already announced as online, skipping broadcast`)
    }

    // Send current online users to the newly connected user
    const onlineUsers = Array.from(connectedUsers.values()).map(user => ({
      userId: user.userId,
      lastSeen: user.lastSeen,
      currentPage: user.currentPage
    }))
    socket.emit('onlineUsers', onlineUsers)

    // Handle page navigation tracking
    socket.on('pageChange', ({ page }: { page: string }) => {
      const user = connectedUsers.get(socket.userId)
      if (user) {
        const wasInChat = user.isInChat
        user.currentPage = page
        user.lastSeen = new Date()
        user.isInChat = page === 'chat'
        
        // Only broadcast if entering/leaving chat to avoid spam
        if (wasInChat !== user.isInChat) {
          socket.broadcast.emit('userPageChange', {
            userId: socket.userId,
            page,
            timestamp: new Date()
          })
        }
      }
    })

    // Handle heartbeat to track user activity
    socket.on('heartbeat', () => {
      const user = connectedUsers.get(socket.userId)
      if (user) {
        user.lastSeen = new Date()
      }
    })

    // Mobile-specific ping/pong handling
    socket.on('ping', () => {
      socket.emit('pong')
    })

    // === CHAT EVENTS ===
    
    // Join a chat room
    socket.on('joinChat', (chatId: string) => {
      socket.join(chatId)
      console.log(`User ${socket.userId} joined chat ${chatId}`)
      // Acknowledge join for mobile reliability
      socket.emit('joinedChat', { chatId })
    })

    // Leave a chat room
    socket.on('leaveChat', (chatId: string) => {
      socket.leave(chatId)
      console.log(`User ${socket.userId} left chat ${chatId}`)
      // Acknowledge leave for mobile reliability
      socket.emit('leftChat', { chatId })
    })

    // Handle sending messages
    socket.on('sendMessage', (message: any) => {
      console.log(`Broadcasting message to chat ${message.chatId}:`, message)
      
      // Broadcast the message to ALL users in the chat room (including sender for consistency)
      io.to(message.chatId).emit('newMessage', message)
      
      // Also broadcast to all users for unread count updates
      socket.broadcast.emit('messageUpdate', {
        type: 'new_message',
        chatId: message.chatId,
        message,
        timestamp: new Date()
      })
      
      // Acknowledge message sent for mobile reliability
      socket.emit('messageSent', { messageId: message.id })
      
      console.log(`Message broadcasted to chat ${message.chatId}`)
    })

    // Handle marking all messages as read (when typing starts or chat opens)
    socket.on('markAllMessagesAsRead', ({ chatId }: { chatId: string }) => {
      console.log(`User ${socket.userId} marked all messages in chat ${chatId} as read`)
      
      // Notify other users in the chat that all messages have been read
      socket.to(chatId).emit('allMessagesRead', { 
        chatId, 
        readByUserId: socket.userId 
      })

      // Broadcast read status update to all users for unread count updates
      socket.broadcast.emit('messageUpdate', {
        type: 'messages_read',
        chatId,
        readByUserId: socket.userId,
        timestamp: new Date()
      })
    })

    // Handle marking messages as read (legacy - keep for compatibility)
    socket.on('markAsRead', ({ chatId }: { chatId: string }) => {
      console.log(`User ${socket.userId} marked chat ${chatId} as read`)
      
      // Notify other users in the chat that messages have been read
      socket.to(chatId).emit('messageRead', { 
        chatId, 
        userId: socket.userId 
      })
      
      // Also notify the sender that their messages were read
      socket.to(chatId).emit('messagesReadByUser', { 
        chatId, 
        readByUserId: socket.userId 
      })

      // Broadcast read status update to all users for unread count updates
      socket.broadcast.emit('messageUpdate', {
        type: 'messages_read',
        chatId,
        readByUserId: socket.userId,
        timestamp: new Date()
      })
    })

    // Handle typing indicators
    socket.on('typing', ({ chatId, isTyping }: { chatId: string, isTyping: boolean }) => {
      socket.to(chatId).emit('userTyping', {
        userId: socket.userId,
        isTyping
      })
    })

    // === POSTS EVENTS ===
    
    // Handle new post creation
    socket.on('postCreated', (post: any) => {
      console.log(`Broadcasting new post from user ${socket.userId}:`, post.id)
      
      // Broadcast to all other users
      socket.broadcast.emit('newPost', {
        post,
        timestamp: new Date()
      })
    })

    // Handle post reactions
    socket.on('postReaction', ({ postId, reaction, type }: { 
      postId: string, 
      reaction: any, 
      type: 'add' | 'remove' 
    }) => {
      console.log(`Broadcasting post reaction: ${type} on post ${postId}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('postReactionUpdate', {
        postId,
        reaction,
        type,
        userId: socket.userId,
        timestamp: new Date()
      })
    })

    // === TASKS EVENTS ===
    
    // Handle task updates
    socket.on('taskUpdated', (task: any) => {
      console.log(`Broadcasting task update: ${task.id}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('taskUpdate', {
        task,
        updatedBy: socket.userId,
        timestamp: new Date()
      })
    })

    // Handle new task creation
    socket.on('taskCreated', (task: any) => {
      console.log(`Broadcasting new task: ${task.id}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('newTask', {
        task,
        createdBy: socket.userId,
        timestamp: new Date()
      })
    })

    // === USER EVENTS ===
    
    // Handle user profile updates
    socket.on('userUpdated', (user: any) => {
      console.log(`Broadcasting user update: ${user.id}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('userUpdate', {
        user,
        timestamp: new Date()
      })
    })

    // === ADMIN EVENTS ===
    
    // Handle admin actions
    socket.on('adminAction', ({ action, target, data }: { 
      action: string, 
      target: string, 
      data: any 
    }) => {
      console.log(`Broadcasting admin action: ${action} on ${target}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('adminUpdate', {
        action,
        target,
        data,
        adminId: socket.userId,
        timestamp: new Date()
      })
    })

    // === GENERAL EVENTS ===
    
    // Handle generic data updates
    socket.on('dataUpdate', ({ type, data }: { type: string, data: any }) => {
      console.log(`Broadcasting data update: ${type}`)
      
      // Broadcast to all other users
      socket.broadcast.emit('dataUpdate', {
        type,
        data,
        userId: socket.userId,
        timestamp: new Date()
      })
    })

    // Handle connection errors and disconnections
    socket.on('error', (error: any) => {
      console.error(`Socket error for user ${socket.userId}:`, error)
    })

    socket.on('disconnect', (reason: string) => {
      console.log(`User ${socket.userId} disconnected: ${reason}`)
      
      // Remove user from connected users
      connectedUsers.delete(socket.userId)
      announcedOnlineUsers.delete(socket.userId)
      
      // Broadcast user offline status to all remaining clients
      socket.broadcast.emit('userOffline', {
        userId: socket.userId,
        timestamp: new Date()
      })
    })
  })

  // Clean up inactive users every 30 seconds
  setInterval(() => {
    const now = new Date()
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
    
    for (const [userId, user] of Array.from(connectedUsers.entries())) {
      if (user.lastSeen < fiveMinutesAgo) {
        connectedUsers.delete(userId)
        announcedOnlineUsers.delete(userId)
        io.emit('userOffline', {
          userId,
          timestamp: now
        })
      }
    }
  }, 30000)

  res.end()
}

export default SocketHandler 