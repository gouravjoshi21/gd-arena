/**
 * Seed script for GD Arena development database.
 * Uses mysql2 directly — compatible with MySQL 8.4.
 *
 * Creates:
 *  - 1 admin user
 *  - 5 regular users
 *  - 2 COMPLETED rooms (with participants + transcripts)
 *  - 2 ACTIVE rooms (with participants + partial transcripts)
 *  - 1 WAITING room
 *
 * Run with:
 *   node prisma/seed.js
 */

import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Parse mysql://user:pass@host:port/db
function parseDatabaseUrl(url) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: u.port ? parseInt(u.port, 10) : 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ""),
  };
}

const dbConfig = parseDatabaseUrl(process.env.DATABASE_URL);

async function hash(plain) {
  return bcrypt.hash(plain, 12);
}

function randomCode() {
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from({ length: 8 }, () =>
    charset[Math.floor(Math.random() * charset.length)]
  ).join("");
}

function uuid() {
  return crypto.randomUUID();
}

// ---- Transcript content per topic ----------------------------------------

const TRANSCRIPTS = {
  climate: [
    "Climate change is the defining challenge of our generation and we must act now.",
    "Renewable energy adoption has grown 30% year over year across major economies.",
    "Carbon taxes have shown measurable impact in reducing industrial emissions.",
    "Developing nations need technology transfers to leapfrog fossil fuel dependency.",
    "Individual actions matter but systemic change through policy is what drives scale.",
    "The Paris Agreement set the framework but enforcement mechanisms remain weak.",
    "Green hydrogen could be the bridge fuel we need for heavy industry.",
    "Deforestation accounts for nearly 15% of global greenhouse gas emissions.",
    "Coastal communities are already experiencing the effects of rising sea levels.",
    "Electric vehicles will only be truly green when the grid itself is clean.",
    "Agriculture needs to transition to regenerative practices to sequester carbon.",
    "Corporate ESG commitments are often greenwashing without third-party audits.",
  ],
  ai: [
    "Artificial intelligence will displace jobs but also create entirely new categories of work.",
    "Regulation must catch up with the pace of AI development before harm occurs.",
    "Large language models have demonstrated emergent reasoning nobody predicted.",
    "Bias in training data directly translates to discriminatory outcomes at scale.",
    "Open-source AI models democratise access but also lower the barrier for misuse.",
    "The compute cost of training frontier models is consolidating power in few companies.",
    "AI in healthcare diagnostics already outperforms specialists in narrow domains.",
    "We need international treaties on AI weapons systems similar to chemical weapons bans.",
    "Explainability is non-negotiable for AI used in judicial or financial decisions.",
    "The alignment problem remains unsolved and that should concern everyone.",
    "Creative AI challenges our fundamental assumptions about authorship and copyright.",
    "Education systems must evolve or AI will widen existing inequality gaps.",
  ],
  remote: [
    "Remote work has permanently shifted the employer-employee power dynamic.",
    "Urban real estate markets are still adjusting to the post-pandemic distribution of talent.",
    "Synchronous communication culture is the biggest productivity killer in remote teams.",
    "Companies mandating return to office are seeing higher attrition among top performers.",
    "Digital nomadism is creating tax and labour law grey areas governments must address.",
    "Mental health challenges from isolation are real and often underreported in remote setups.",
    "Asynchronous-first organisations ship faster because they document decisions better.",
    "Broadband infrastructure inequality means remote work benefits are not universally accessible.",
    "Junior employees suffer more from remote work due to reduced mentorship opportunities.",
    "Collaboration tools have matured but still cannot fully replicate spontaneous hallway conversations.",
    "The four-day work week trials show no productivity loss and significant wellbeing gains.",
    "Remote work reduces carbon footprint through lower commute and office energy usage.",
  ],
  education: [
    "The traditional university model is being disrupted by online credentials and bootcamps.",
    "Critical thinking skills are more valuable than subject-matter knowledge in the AI era.",
    "Standardised testing creates perverse incentives and fails to measure real competency.",
    "Teacher compensation must increase dramatically to attract talent into the profession.",
    "Early childhood education has the highest ROI of any public investment in human capital.",
    "EdTech companies have collected vast student data with little transparency or regulation.",
    "Vocational training is stigmatised despite producing more immediately employable graduates.",
    "Access to quality education remains the single greatest predictor of lifetime earnings.",
    "Peer-to-peer learning models are often more effective than top-down instruction.",
    "The student loan crisis is a cautionary tale for countries expanding higher education.",
    "Personalised learning through AI tutors could finally address the one-size-fits-all problem.",
    "Socio-emotional learning must be treated as seriously as academic achievement.",
  ],
};

// ---------------------------------------------------------------------------

async function insertTranscripts(conn, roomId, participants, lines, startedAt) {
  let ms = 0;
  for (let i = 0; i < lines.length; i++) {
    const speaker = participants[i % participants.length];
    const durationMs = 8000 + Math.floor(Math.random() * 12000);
    const createdAt = new Date(startedAt.getTime() + ms);
    await conn.execute(
      `INSERT INTO transcripts
         (id, room_id, participant_id, sequence, start_ms, end_ms, text, language, confidence, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid(),
        roomId,
        speaker.id,
        i + 1,
        ms,
        ms + durationMs,
        lines[i],
        "en",
        parseFloat((0.85 + Math.random() * 0.14).toFixed(4)),
        createdAt,
      ]
    );
    ms += durationMs + 500;
  }
}

async function main() {
  console.log("🌱 Seeding GD Arena database...\n");

  const conn = await mysql.createConnection(dbConfig);

  try {
    const password = await hash("password123");
    const now = new Date();

    // ----------------------------------------------------------------
    // 1. Users
    // ----------------------------------------------------------------
    const users = [
      { name: "Admin", email: "admin@gdarena.dev", role: "ADMIN" },
      { name: "Alice Chen", email: "alice@gdarena.dev", role: null },
      { name: "Bob Sharma", email: "bob@gdarena.dev", role: null },
      { name: "Carol Nair", email: "carol@gdarena.dev", role: null },
      { name: "David Osei", email: "david@gdarena.dev", role: null },
      { name: "Eva Kowalski", email: "eva@gdarena.dev", role: null },
    ];

    const userIds = {};
    for (const u of users) {
      // Upsert: insert or update name/password on duplicate email
      await conn.execute(
        `INSERT INTO users (name, email, password, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password)`,
        [u.name, u.email, password, u.role, now, now]
      );
      const [[row]] = await conn.execute(
        "SELECT id FROM users WHERE email = ?",
        [u.email]
      );
      userIds[u.email] = row.id;
    }

    const adminId = userIds["admin@gdarena.dev"];
    const aliceId = userIds["alice@gdarena.dev"];
    const bobId = userIds["bob@gdarena.dev"];
    const carolId = userIds["carol@gdarena.dev"];
    const davidId = userIds["david@gdarena.dev"];
    const evaId = userIds["eva@gdarena.dev"];

    console.log(`✅ Created/updated ${users.length} users`);

    // ----------------------------------------------------------------
    // 2. COMPLETED rooms
    // ----------------------------------------------------------------

    // Room 1 — Climate Change
    const r1Start = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const r1End = new Date(r1Start.getTime() + 45 * 60 * 1000);

    await conn.execute(
      `INSERT INTO rooms (host_id, code, name, topic, description, duration, status, started_at, ended_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [aliceId, randomCode(), "Climate Action Debate",
        "Should carbon taxes be mandatory for all nations?",
        "A structured debate on global carbon pricing mechanisms.",
        45, "COMPLETED", r1Start, r1End, now, now]
    );
    const [[r1]] = await conn.execute("SELECT id FROM rooms WHERE host_id = ? ORDER BY id DESC LIMIT 1", [aliceId]);
    const room1Id = r1.id;

    const r1Participants = [];
    for (const [userId, role, status, joinedAt, leftAt] of [
      [aliceId, "HOST", "ACTIVE", r1Start, null],
      [bobId, "PARTICIPANT", "LEFT", r1Start, r1End],
      [carolId, "PARTICIPANT", "LEFT", r1Start, r1End],
      [davidId, "PARTICIPANT", "LEFT", r1Start, r1End],
    ]) {
      await conn.execute(
        `INSERT INTO participants (room_id, user_id, role, status, joined_at, left_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [room1Id, userId, role, status, joinedAt, leftAt, now, now]
      );
      const [[p]] = await conn.execute(
        "SELECT id FROM participants WHERE room_id = ? AND user_id = ?",
        [room1Id, userId]
      );
      r1Participants.push({ id: p.id });
    }

    await insertTranscripts(conn, room1Id, r1Participants, TRANSCRIPTS.climate, r1Start);
    console.log(`✅ Created COMPLETED room: "Climate Action Debate"`);

    // Room 2 — AI & Society
    const r2Start = new Date(Date.now() - 5 * 60 * 60 * 1000);
    const r2End = new Date(r2Start.getTime() + 30 * 60 * 1000);

    await conn.execute(
      `INSERT INTO rooms (host_id, code, name, topic, description, duration, status, started_at, ended_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [bobId, randomCode(), "AI & Society",
        "Will AI cause more harm than good in the next decade?",
        null, 30, "COMPLETED", r2Start, r2End, now, now]
    );
    const [[r2]] = await conn.execute("SELECT id FROM rooms WHERE host_id = ? ORDER BY id DESC LIMIT 1", [bobId]);
    const room2Id = r2.id;

    const r2Participants = [];
    for (const [userId, role, status, joinedAt, leftAt] of [
      [bobId, "HOST", "ACTIVE", r2Start, null],
      [evaId, "PARTICIPANT", "LEFT", r2Start, r2End],
      [aliceId, "PARTICIPANT", "LEFT", r2Start, r2End],
    ]) {
      await conn.execute(
        `INSERT INTO participants (room_id, user_id, role, status, joined_at, left_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [room2Id, userId, role, status, joinedAt, leftAt, now, now]
      );
      const [[p]] = await conn.execute(
        "SELECT id FROM participants WHERE room_id = ? AND user_id = ?",
        [room2Id, userId]
      );
      r2Participants.push({ id: p.id });
    }

    await insertTranscripts(conn, room2Id, r2Participants, TRANSCRIPTS.ai, r2Start);
    console.log(`✅ Created COMPLETED room: "AI & Society"`);

    // ----------------------------------------------------------------
    // 3. ACTIVE rooms
    // ----------------------------------------------------------------

    // Room 3 — Remote Work (15 min ago)
    const r3Start = new Date(Date.now() - 15 * 60 * 1000);

    await conn.execute(
      `INSERT INTO rooms (host_id, code, name, topic, description, duration, status, started_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [carolId, randomCode(), "Future of Work",
        "Is remote work better for productivity and wellbeing?",
        "Live discussion on remote vs in-office work cultures.",
        60, "ACTIVE", r3Start, now, now]
    );
    const [[r3]] = await conn.execute("SELECT id FROM rooms WHERE host_id = ? ORDER BY id DESC LIMIT 1", [carolId]);
    const room3Id = r3.id;

    const r3Participants = [];
    for (const [userId, role, status] of [
      [carolId, "HOST", "ACTIVE"],
      [davidId, "PARTICIPANT", "ACTIVE"],
      [evaId, "PARTICIPANT", "ACTIVE"],
    ]) {
      await conn.execute(
        `INSERT INTO participants (room_id, user_id, role, status, joined_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [room3Id, userId, role, status, r3Start, now, now]
      );
      const [[p]] = await conn.execute(
        "SELECT id FROM participants WHERE room_id = ? AND user_id = ?",
        [room3Id, userId]
      );
      r3Participants.push({ id: p.id });
    }

    await insertTranscripts(conn, room3Id, r3Participants, TRANSCRIPTS.remote.slice(0, 6), r3Start);
    console.log(`✅ Created ACTIVE room: "Future of Work"`);

    // Room 4 — Education (5 min ago)
    const r4Start = new Date(Date.now() - 5 * 60 * 1000);

    await conn.execute(
      `INSERT INTO rooms (host_id, code, name, topic, description, duration, status, started_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [davidId, randomCode(), "Education Reform",
        "Should university education be free for all?",
        null, 45, "ACTIVE", r4Start, now, now]
    );
    const [[r4]] = await conn.execute("SELECT id FROM rooms WHERE host_id = ? ORDER BY id DESC LIMIT 1", [davidId]);
    const room4Id = r4.id;

    const r4Participants = [];
    for (const [userId, role, status, joinedAt] of [
      [davidId, "HOST", "ACTIVE", r4Start],
      [aliceId, "PARTICIPANT", "ACTIVE", r4Start],
      [bobId, "PARTICIPANT", "ACTIVE", r4Start],
      [carolId, "PARTICIPANT", "PENDING", null],
    ]) {
      await conn.execute(
        `INSERT INTO participants (room_id, user_id, role, status, joined_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [room4Id, userId, role, status, joinedAt, now, now]
      );
      const [[p]] = await conn.execute(
        "SELECT id FROM participants WHERE room_id = ? AND user_id = ?",
        [room4Id, userId]
      );
      r4Participants.push({ id: p.id });
    }

    // Only seed transcripts for the 3 active participants
    await insertTranscripts(conn, room4Id, r4Participants.slice(0, 3), TRANSCRIPTS.education.slice(0, 3), r4Start);
    console.log(`✅ Created ACTIVE room: "Education Reform"`);

    // ----------------------------------------------------------------
    // 4. WAITING room
    // ----------------------------------------------------------------

    await conn.execute(
      `INSERT INTO rooms (host_id, code, name, topic, description, duration, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [evaId, randomCode(), "Social Media & Democracy",
        "Has social media done more harm than good for democracy?",
        null, 30, "WAITING", now, now]
    );
    const [[r5]] = await conn.execute("SELECT id FROM rooms WHERE host_id = ? ORDER BY id DESC LIMIT 1", [evaId]);
    const room5Id = r5.id;

    await conn.execute(
      `INSERT INTO participants (room_id, user_id, role, status, joined_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [room5Id, evaId, "HOST", "ACTIVE", now, now, now]
    );
    await conn.execute(
      `INSERT INTO participants (room_id, user_id, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [room5Id, aliceId, "PARTICIPANT", "PENDING", now, now]
    );

    console.log(`✅ Created WAITING room: "Social Media & Democracy"`);

    // ----------------------------------------------------------------
    // Summary
    // ----------------------------------------------------------------
    console.log("\n🎉 Seed complete!\n");
    console.log("──────────────────────────────────────────");
    console.log("Login credentials (all passwords: password123)");
    console.log("──────────────────────────────────────────");
    console.log("  Admin : admin@gdarena.dev");
    console.log("  Alice : alice@gdarena.dev");
    console.log("  Bob   : bob@gdarena.dev");
    console.log("  Carol : carol@gdarena.dev");
    console.log("  David : david@gdarena.dev");
    console.log("  Eva   : eva@gdarena.dev");
    console.log("──────────────────────────────────────────");
  } finally {
    await conn.end();
  }
}

main().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
});
