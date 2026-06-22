import { PrismaClient, Prisma } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Never log full SQL (with PII params) in production. Query logging is opt-in
// for local debugging via DEBUG_PRISMA=1.
const log: Prisma.LogLevel[] =
  process.env.NODE_ENV === 'production'
    ? ['error']
    : process.env.DEBUG_PRISMA === '1'
      ? ['query', 'warn', 'error']
      : ['warn', 'error']

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ log })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db