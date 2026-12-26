import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import webpush from 'web-push'

const prisma = new PrismaClient()

// Configure web-push with VAPID keys when provided. Without them the
// route must still load (e.g. `next build` in CI, where push is not
// configured); POST reports 503 instead of crashing at import time.
const vapidConfigured = Boolean(
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
)
if (vapidConfigured) {
  webpush.setVapidDetails(
    'mailto:demo@example.com',
    process.env.VAPID_PUBLIC_KEY as string,
    process.env.VAPID_PRIVATE_KEY as string
  )
}

export async function POST(request: NextRequest) {
  if (!vapidConfigured) {
    return NextResponse.json(
      { error: 'Push notifications are not configured (VAPID keys missing)' },
      { status: 503 }
    )
  }
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!user.admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { 
      title, 
      body, 
      icon, 
      badge, 
      tag, 
      url, 
      requireInteraction, 
      silent, 
      targetUsers, 
      data 
    } = await request.json()

    if (!title || !body) {
      return NextResponse.json({ error: 'Title and body are required' }, { status: 400 })
    }

    // Get subscriptions to send to
    let subscriptions
    if (targetUsers && targetUsers.length > 0) {
      // Send to specific users
      subscriptions = await prisma.pushSubscription.findMany({
        where: {
          userId: { in: targetUsers }
        },
        include: {
          user: true
        }
      })
    } else {
      // Send to all subscribed users
      subscriptions = await prisma.pushSubscription.findMany({
        include: {
          user: true
        }
      })
    }

    const payload = JSON.stringify({
      title,
      body,
      icon: icon || '/icon-192x192.png',
      badge: badge || '/badge-72x72.png',
      tag: tag || 'fhq-notification',
      requireInteraction: requireInteraction || false,
      silent: silent || false,
      data: {
        url: url || '/dashboard',
        timestamp: new Date().toISOString(),
        ...data
      }
    })

    const results = []
    const failedSubscriptions = []

    // Send notifications
    for (const subscription of subscriptions) {
      try {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dhKey,
            auth: subscription.authKey
          }
        }

        await webpush.sendNotification(pushSubscription, payload)
        results.push({
          userId: subscription.userId,
          email: subscription.user.email,
          status: 'sent'
        })
      } catch (error) {
        console.error(`Failed to send notification to user ${subscription.userId}:`, error)
        results.push({
          userId: subscription.userId,
          email: subscription.user.email,
          status: 'failed',
          error: error instanceof Error ? error.message : String(error)
        })

        // If subscription is invalid, mark for removal
        if (error && typeof error === 'object' && 'statusCode' in error) {
          const webPushError = error as { statusCode: number }
          if (webPushError.statusCode === 410 || webPushError.statusCode === 404) {
            failedSubscriptions.push(subscription.id)
          }
        }
      }
    }

    // Clean up invalid subscriptions
    if (failedSubscriptions.length > 0) {
      await prisma.pushSubscription.deleteMany({
        where: {
          id: { in: failedSubscriptions }
        }
      })
    }

    // Log notification
    await prisma.notificationLog.create({
      data: {
        title,
        body,
        sentBy: user.id,
        sentTo: subscriptions.length,
        successful: results.filter(r => r.status === 'sent').length,
        failed: results.filter(r => r.status === 'failed').length,
        payload: JSON.stringify(payload),
        createdAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Notifications sent',
      results,
      summary: {
        total: subscriptions.length,
        sent: results.filter(r => r.status === 'sent').length,
        failed: results.filter(r => r.status === 'failed').length
      }
    })
  } catch (error) {
    console.error('Error sending push notifications:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 