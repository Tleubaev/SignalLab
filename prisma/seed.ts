import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const existing = await prisma.scenarioRun.count();
  if (existing > 0) {
    return;
  }

  await prisma.scenarioRun.create({
    data: {
      type: 'seed-demo',
      status: 'completed',
      duration: 0,
      metadata: { source: 'prisma-seed' },
    },
  });
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
