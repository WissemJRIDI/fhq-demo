import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tasks = await prisma.task.findMany({
      where: {
        assignedToId: user.id,
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            name: true,
            lastname: true,
            roomNumber: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            lastname: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error('Tasks fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { title, description, assignedToId, priority, dueDate } = await request.json()

    const task = await prisma.task.create({
      data: {
        title,
        description,
        assignedToId,
        createdById: user.id,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        assignedTo: {
          select: {
            name: true,
            lastname: true,
            email: true,
          },
        },
        createdBy: {
          select: {
            name: true,
            lastname: true,
          },
        },
      },
    })

    return NextResponse.json(task)
  } catch (error) {
    console.error('Task creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 