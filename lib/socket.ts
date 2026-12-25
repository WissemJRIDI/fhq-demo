import { Server as NetServer } from 'http'
import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO, Socket } from 'socket.io'
import { verifyToken } from './auth'
import { prisma } from './db'

// Extend Socket interface to include custom properties
declare module 'socket.io' {
  interface Socket {
    userId: string
    user: {
      id: string
      name: string
      lastname: string
      admin: boolean
    }
  }
}

export type NextApiResponseServerIO = NextApiResponse & {
  socket: {
    server: NetServer & {
      io: ServerIO
    }
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
}

const SocketHandler = (req: NextApiRequest, res: NextApiResponseServerIO) => {
  if (res.socket.server.io) {
    console.log('Socket is already running')
  } else {
    console.log('Socket is initializing')
    const io = new ServerIO(res.socket.server)
    res.socket.server.io = io

    io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token
        if (!token) {
          return next(new Error('Authentication error'))
        }

        const decoded = verifyToken(token)
        if (!decoded) {
          return next(new Error('Authentication error'))
        }

        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            name: true,
            lastname: true,
            admin: true,
          },
        })

        if (!user) {
          return next(new Error('User not found'))
        }

        socket.userId = user.id
        socket.user = user
        next()
      } catch (err) {
        next(new Error('Authentication error'))
      }
    })

    io.on('connection', (socket) => {
      console.log(`User ${socket.user.name} connected`)

      // Join user to their personal room
      socket.join(`user:${socket.userId}`)

      // Handle joining chat rooms
      socket.on('join-chat', (chatId: string) => {
        socket.join(`chat:${chatId}`)
      })

      // Handle leaving chat rooms
      socket.on('leave-chat', (chatId: string) => {
        socket.leave(`chat:${chatId}`)
      })

      // Handle sending messages
      socket.on('send-message', async (data) => {
        try {
          const { chatId, content, iv } = data

          // Verify user is member of the chat
          const chatMember = await prisma.chatMember.findUnique({
            where: {
              userId_chatId: {
                userId: socket.userId,
                chatId,
              },
            },
          })

          if (!chatMember) {
            socket.emit('error', 'Not authorized to send message to this chat')
            return
          }

          // Save message to database
          const message = await prisma.message.create({
            data: {
              content,
              iv,
              senderId: socket.userId,
              chatId,
            },
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  lastname: true,
                  avatar: true,
                },
              },
            },
          })

          // Broadcast message to chat room
          io.to(`chat:${chatId}`).emit('new-message', message)
        } catch (error) {
          console.error('Message sending error:', error)
          socket.emit('error', 'Failed to send message')
        }
      })

      // Handle typing indicators
      socket.on('typing', (data) => {
        socket.to(`chat:${data.chatId}`).emit('user-typing', {
          userId: socket.userId,
          userName: socket.user.name,
        })
      })

      socket.on('stop-typing', (data) => {
        socket.to(`chat:${data.chatId}`).emit('user-stop-typing', {
          userId: socket.userId,
        })
      })

      socket.on('disconnect', () => {
        console.log(`User ${socket.user.name} disconnected`)
      })
    })
  }
  res.end()
}

export default SocketHandler 