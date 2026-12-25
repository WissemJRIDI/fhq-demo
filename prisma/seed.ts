/**
 * Seeded demo data — invented people and content only.
 * Roommate 1..4 @example.com, password "demo-password" (disposable DB only).
 * Run: npx prisma db push && npx prisma db seed
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('demo-password', 12)
  const roommates = []
  for (let i = 1; i <= 4; i++) {
    roommates.push(
      await prisma.user.upsert({
        where: { email: `roommate${i}@example.com` },
        update: {},
        create: {
          email: `roommate${i}@example.com`,
          name: 'Roommate',
          lastname: `${i}`,
          password,
          roomNumber: `10${i}`,
          admin: i === 1,
        },
      }),
    )
  }
  const [r1, r2, r3, r4] = roommates

  const tasks = [
    ['Water the hallway plants', 'Balcony herbs too, if the soil is dry.', r2, 'medium'],
    ['Restock shared coffee', 'Whole beans, medium roast.', r3, 'low'],
    ['Book the common room', 'Friday evening, two hours.', r1, 'high'],
    ['Sort recycling rota', 'Swap next week with Roommate 4.', r4, 'medium'],
  ] as const
  for (const [title, description, assignee, priority] of tasks) {
    const existing = await prisma.task.findFirst({ where: { title } })
    if (!existing) {
      await prisma.task.create({
        data: {
          title,
          description,
          priority,
          assignedToId: assignee.id,
          createdById: r1.id,
          dueDate: new Date(Date.now() + 3 * 24 * 3600 * 1000),
        },
      })
    }
  }

  let chat = await prisma.chat.findFirst({ where: { name: 'Floor chat (demo)' } })
  if (!chat) {
    chat = await prisma.chat.create({
      data: {
        name: 'Floor chat (demo)',
        isGroup: true,
        members: { create: roommates.map((u) => ({ userId: u.id })) },
      },
    })
    const messages: Array<[typeof r1, string]> = [
      [r1, 'Welcome to the demo floor chat.'],
      [r2, 'Plants are watered, coffee is on the list.'],
      [r3, 'Common room request sent for Friday.'],
      [r4, 'Recycling swap works for me.'],
    ]
    for (const [sender, content] of messages) {
      await prisma.message.create({ data: { content, senderId: sender.id, chatId: chat.id } })
    }
    await prisma.post.create({
      data: { content: 'Demo announcement: seeded data only, no real residents here.', authorId: r1.id },
    })
  }

  console.log('Seeded Roommate 1-4 (example.com). Demo login: roommate1@example.com / demo-password')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
