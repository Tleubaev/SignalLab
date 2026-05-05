#!/usr/bin/env node

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  input += chunk;
});

process.stdin.on("end", () => {
  const raw = String(input || "");
  const normalized = raw.replace(/\\/g, "/").toLowerCase();

  const touchedPrismaSchema =
    normalized.includes("prisma/schema.prisma") ||
    normalized.includes("\"schema.prisma\"");

  if (!touchedPrismaSchema) {
    process.stdout.write("{}");
    return;
  }

  const additionalContext = [
    "Prisma schema changed.",
    "Reminder: create/apply migration, regenerate Prisma Client, and align backend DTO/service contracts.",
    "Suggested commands:",
    "- npx prisma migrate dev --schema=../../prisma/schema.prisma",
    "- npx prisma generate --schema=../../prisma/schema.prisma"
  ].join(" ");

  process.stdout.write(
    JSON.stringify({
      additional_context: additionalContext
    })
  );
});
