import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const logs = await prisma.taskCompletionLog.findMany({
      include: {
        user: {
          select: {
            name: true,
            lastname: true,
            roomNumber: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
            priority: true,
          },
        },
      },
      orderBy: {
        completedAt: 'desc',
      },
      take: 50, // Limit to last 50 completions
    })

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Task logs fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 