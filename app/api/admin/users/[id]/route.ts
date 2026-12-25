import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { roomNumber } = await request.json()

    const updatedUser = await prisma.user.update({
      where: {
        id: params.id,
      },
      data: {
        roomNumber,
      },
      select: {
        id: true,
        email: true,
        name: true,
        lastname: true,
        roomNumber: true,
        admin: true,
        avatar: true,
        createdAt: true,
      },
    })

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error('User update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 