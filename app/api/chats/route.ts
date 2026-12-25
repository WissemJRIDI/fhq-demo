import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    // Get all chats where the user is a member
    const chats = await prisma.chat.findMany({
      where: {
        members: {
          some: {
            userId: decoded.userId
          }
        }
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                lastname: true,
                avatar: true
              }
            }
          }
        },
        messages: {
          orderBy: {
            createdAt: 'desc'
          },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                lastname: true
              }
            }
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    })

    // Calculate unread count for each chat
    const chatsWithUnreadCount = await Promise.all(
      chats.map(async (chat) => {
        const unreadCount = await prisma.message.count({
          where: {
            chatId: chat.id,
            senderId: { not: decoded.userId }, // Don't count own messages
            readBy: {
              none: {
                userId: decoded.userId
              }
            }
          }
        })

        return {
          ...chat,
          unreadCount
        }
      })
    )

    return NextResponse.json(chatsWithUnreadCount)
  } catch (error) {
    console.error('Error fetching chats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { name, isGroup, memberIds } = await request.json()

    if (!name || !memberIds || !Array.isArray(memberIds)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Add the creator to the member list if not already included
    const memberSet = new Set([decoded.userId, ...memberIds])
    const allMemberIds = Array.from(memberSet)

    // For private chats (not group chats), check if a chat already exists between these users
    if (!isGroup && allMemberIds.length === 2) {
      const existingChat = await prisma.chat.findFirst({
        where: {
          isGroup: false,
          // Find chats that have exactly these 2 members
          AND: [
            {
              members: {
                some: {
                  userId: allMemberIds[0]
                }
              }
            },
            {
              members: {
                some: {
                  userId: allMemberIds[1]
                }
              }
            },
            {
              // Ensure the chat has exactly 2 members (no more, no less)
              members: {
                every: {
                  userId: {
                    in: allMemberIds
                  }
                }
              }
            }
          ]
        },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  lastname: true,
                  avatar: true
                }
              }
            }
          }
        }
      })

      if (existingChat) {
        console.log(`Found existing chat ${existingChat.id} between users ${allMemberIds.join(' and ')}`)
        // Return the existing chat instead of creating a new one
        return NextResponse.json(existingChat, { status: 200 })
      } else {
        console.log(`No existing chat found between users ${allMemberIds.join(' and ')}, creating new one`)
      }
    }

    // Create the chat
    const chat = await prisma.chat.create({
      data: {
        name,
        isGroup,
        members: {
          create: allMemberIds.map(userId => ({
            userId
          }))
        }
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                lastname: true,
                avatar: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json(chat, { status: 201 })
  } catch (error) {
    console.error('Error creating chat:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 