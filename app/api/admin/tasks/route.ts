import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tasks = await prisma.task.findMany({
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
            name: true,
            lastname: true,
          },
        },
      },
      orderBy: [
        { completed: 'asc' }, // Show pending tasks first
        { priority: 'desc' }, // High priority first
        { createdAt: 'desc' }, // Newest first
      ],
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error('Admin tasks fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 