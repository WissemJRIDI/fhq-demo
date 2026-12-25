import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { type } = await request.json()

    // Check if user already reacted to this post
    const existingReaction = await prisma.reaction.findUnique({
      where: {
        userId_postId: {
          userId: user.id,
          postId: params.id,
        },
      },
    })

    if (existingReaction) {
      // Update existing reaction
      const reaction = await prisma.reaction.update({
        where: {
          id: existingReaction.id,
        },
        data: {
          type,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              lastname: true,
            },
          },
        },
      })
      return NextResponse.json(reaction)
    } else {
      // Create new reaction
      const reaction = await prisma.reaction.create({
        data: {
          type,
          userId: user.id,
          postId: params.id,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              lastname: true,
            },
          },
        },
      })
      return NextResponse.json(reaction)
    }
  } catch (error) {
    console.error('Reaction error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await prisma.reaction.delete({
      where: {
        userId_postId: {
          userId: user.id,
          postId: params.id,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reaction deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 