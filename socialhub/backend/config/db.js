const { PrismaClient } = require('@prisma/client');

// Cache PrismaClient on global to prevent exhausting DB connections in dev & serverless environments
const globalForPrisma = global;

function createPrismaClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  // Handle connection errors gracefully — NeonDB (pgbouncer) drops idle connections.
  // Log it but don't crash the process; Prisma will reconnect on the next query.
  client.$on('error', (e) => {
    if (e.message?.includes('Closed') || e.message?.includes('connection')) {
      console.warn('[Prisma] DB connection dropped — will reconnect on next query:', e.message);
    } else {
      console.error('[Prisma] Unexpected error:', e);
    }
  });

  return client;
}

const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;

// Gracefully disconnect when the process exits
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

module.exports = prisma;
