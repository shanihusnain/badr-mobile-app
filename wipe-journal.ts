/**
 * TEST ACCOUNTS ONLY — removes every trace of the journal for one or more accounts, so
 * each looks like a user who never used it.
 *
 * Deletes the account's rows in: user_journal_behaviors, journal_entries, journal_days,
 * journal_insights, journal_reports. Resets user_settings.journal_prompt_dismissed_on to
 * NULL and journal_enabled / journaling_reminder to their default (true).
 * The shared journal_behaviors catalog is never touched. All of an account's changes run
 * in one transaction: all or nothing.
 *
 * It writes to whatever DATABASE_URL points at — never point it at a real user.
 *
 * Usage:
 *   npm run journal:wipe -- --email test@example.com              # dry run
 *   npm run journal:wipe -- --email test@example.com --apply      # writes
 *   npm run journal:wipe -- --email a@x.com,b@x.com --apply       # several accounts
 */

//place this in prisma of backend

// in packages and script use     "journal:backdate": "tsx prisma/backdate-journal-customization.ts", "journal:wipe": "tsx prisma/wipe-journal.ts"
// terminal command DATABASE_URL='postgresql://neondb_owner:npg_Ft1SN4PesIgO@ep-shy-bonus-azeogimg-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require' npm run journal:wipe -- --email rrr@gmail.com --apply

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as dotenv from "dotenv";

dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const APPLY = process.argv.includes("--apply");
const EMAILS = (arg("email") ?? "")
  .split(",")
  .map((e) => e.trim())
  .filter(Boolean);

async function wipeOne(email: string) {
  const matches = await prisma.user.findMany({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true },
  });
  if (matches.length !== 1) {
    if (matches.length > 1) {
      console.log(`${email}: ${matches.length} accounts match — skipped`);
      return;
    }
    const local = email.split("@")[0];
    const similar = await prisma.user.findMany({
      where: { email: { contains: local, mode: "insensitive" } },
      select: { email: true },
      take: 10,
    });
    console.log(`${email}: no account — skipped`);
    if (similar.length > 0) {
      console.log(
        `  similar emails here: ${similar.map((u) => u.email).join(", ")}`,
      );
    }
    return;
  }
  const [user] = matches;
  const where = { userId: user.id };

  const [behaviors, entries, days, insights, reports] = await Promise.all([
    prisma.userJournalBehavior.count({ where }),
    prisma.journalEntry.count({ where }),
    prisma.journalDay.count({ where }),
    prisma.journalInsight.count({ where }),
    prisma.journalReport.count({ where }),
  ]);
  console.log(`${user.email} (${user.id})`);
  console.log(`  user_journal_behaviors: ${behaviors}`);
  console.log(`  journal_entries:        ${entries}`);
  console.log(`  journal_days:           ${days}`);
  console.log(`  journal_insights:       ${insights}`);
  console.log(`  journal_reports:        ${reports}`);
  console.log("  user_settings: journal columns reset to defaults");
  if (!APPLY) return;

  await prisma.$transaction([
    prisma.journalEntry.deleteMany({ where }),
    prisma.journalDay.deleteMany({ where }),
    prisma.journalInsight.deleteMany({ where }),
    prisma.journalReport.deleteMany({ where }),
    prisma.userJournalBehavior.deleteMany({ where }),
    prisma.userSettings.updateMany({
      where,
      data: {
        journalPromptDismissedOn: null,
        journalEnabled: true,
        journalingReminder: true,
      },
    }),
  ]);
  console.log("  wiped ✓");
}

async function main() {
  if (EMAILS.length === 0) {
    throw new Error("Pass --email <test account email>[,<another>...].");
  }
  const host = (() => {
    try {
      return new URL(process.env.DATABASE_URL ?? "").host;
    } catch {
      return "unknown";
    }
  })();
  console.log(`Database: ${host}\n`);
  for (const email of EMAILS) await wipeOne(email);
  if (!APPLY) {
    console.log("\nDry run — nothing written. Re-run with --apply to persist.");
  }
}

main()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
    void pool.end();
  });
