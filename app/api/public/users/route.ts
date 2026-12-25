import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        lastname: true,
        roomNumber: true,
        admin: true,
        avatar: true
      },
      orderBy: [
        { name: 'asc' },
        { lastname: 'asc' }
      ]
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error('Public users fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 