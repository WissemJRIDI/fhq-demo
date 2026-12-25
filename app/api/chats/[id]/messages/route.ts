import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const chatId = params.id

    // Verify user is a member of this chat
    const chatMember = await prisma.chatMember.findUnique({
      where: {
        userId_chatId: {
          userId: decoded.userId,
          chatId
        }
      }
    })

    if (!chatMember) {
      return NextResponse.json({ error: 'Not authorized to access this chat' }, { status: 403 })
    }

    // Get messages for this chat
    const messages = await prisma.message.findMany({
      where: {
        chatId
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            lastname: true,
            avatar: true
          }
        },
        readBy: {
          where: {
            userId: decoded.userId
          },
          select: {
            readAt: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    // Transform messages to include isRead status
    const messagesWithReadStatus = messages.map(message => ({
      ...message,
      isRead: message.readBy.length > 0 || message.senderId === decoded.userId, // Own messages are always "read"
      readBy: undefined // Remove the readBy array from response
    }))

    return NextResponse.json(messagesWithReadStatus)
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const chatId = params.id
    const { content, iv } = await request.json()

    if (!content) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }

    // Verify user is a member of this chat
    const chatMember = await prisma.chatMember.findUnique({
      where: {
        userId_chatId: {
          userId: decoded.userId,
          chatId
        }
      }
    })

    if (!chatMember) {
      return NextResponse.json({ error: 'Not authorized to send messages to this chat' }, { status: 403 })
    }

    // Create the message
    const message = await prisma.message.create({
      data: {
        content,
        iv,
        senderId: decoded.userId,
        chatId
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            lastname: true,
            avatar: true
          }
        }
      }
    })

    // Update chat's updatedAt timestamp
    await prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() }
    })

    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const chatId = params.id
    const { action, messageIds } = await request.json()

    // Verify user is a member of this chat
    const chatMember = await prisma.chatMember.findUnique({
      where: {
        userId_chatId: {
          userId: decoded.userId,
          chatId
        }
      }
    })

    if (!chatMember) {
      return NextResponse.json({ error: 'Not authorized to access this chat' }, { status: 403 })
    }

    if (action === 'markAsRead') {
      if (messageIds && messageIds.length > 0) {
        // Mark specific messages as read
        for (const messageId of messageIds) {
          await prisma.messageRead.upsert({
            where: {
              messageId_userId: {
                messageId,
                userId: decoded.userId
              }
            },
            update: {},
            create: {
              messageId,
              userId: decoded.userId
            }
          })
        }
      } else {
        // Mark all unread messages in this chat as read
        const unreadMessages = await prisma.message.findMany({
          where: {
            chatId,
            senderId: { not: decoded.userId }, // Don't mark own messages
            readBy: {
              none: {
                userId: decoded.userId
              }
            }
          },
          select: {
            id: true
          }
        })

        if (unreadMessages.length > 0) {
          for (const message of unreadMessages) {
            await prisma.messageRead.upsert({
              where: {
                messageId_userId: {
                  messageId: message.id,
                  userId: decoded.userId
                }
              },
              update: {},
              create: {
                messageId: message.id,
                userId: decoded.userId
              }
            })
          }
        }
      }

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Error updating message read status:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 