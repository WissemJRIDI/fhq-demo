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

    const { title, description, priority, dueDate, completed } = await request.json()
    const taskId = params.id

    // Get the current task to check if it's being completed
    const currentTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignedTo: true,
      },
    })

    if (!currentTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data: {
        title,
        description,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        completed,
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
            name: true,
            lastname: true,
          },
        },
      },
    })

    // If task is being marked as completed and wasn't completed before, log it
    if (completed && !currentTask.completed) {
      const wasOverdue = currentTask.dueDate ? new Date() > currentTask.dueDate : false
      
      await prisma.taskCompletionLog.create({
        data: {
          taskId: taskId,
          userId: currentTask.assignedToId,
          wasOverdue,
          taskTitle: currentTask.title,
          taskDueDate: currentTask.dueDate,
        },
      })
    }

    return NextResponse.json(task)
  } catch (error) {
    console.error('Admin task update error:', error)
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
    if (!user || !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taskId = params.id

    await prisma.task.delete({
      where: { id: taskId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Admin task delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 