import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, generateToken } from '@/lib/auth'
import { generateKeyPair } from '@/lib/encryption'

export async function POST(request: NextRequest) {
  try {
    const { email, password, name, lastname, roomNumber } = await request.json()

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Generate encryption keys
    const { publicKey, privateKey } = generateKeyPair()

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        lastname,
        roomNumber,
        publicKey,
      },
      select: {
        id: true,
        email: true,
        name: true,
        lastname: true,
        roomNumber: true,
        admin: true,
        avatar: true,
        publicKey: true,
      },
    })

    // Generate JWT token
    const token = generateToken(user.id)

    return NextResponse.json({
      user,
      token,
      privateKey, // Send private key to client for storage
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 