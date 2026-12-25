import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { completed } = await request.json()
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

    // Check if user is authorized to update this task
    if (currentTask.assignedToId !== user.id && !user.admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Update the task
    const task = await prisma.task.update({
      where: { id: taskId },
      data: { completed },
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
    console.error('Task update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 