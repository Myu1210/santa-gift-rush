// Santa Gift Rush — leaderboard + daily seed (Netlify Server Function + Blobs).
// Core primitive: the daily seed makes every player face the SAME falling
// pattern on a given day, so the daily leaderboard is a fair competition,
// not just a scoreboard. Scores are stored in Netlify Blobs (free tier).
//
// GET  /.netlify/functions/leaderboard            -> today's top 10
// GET  /.netlify/functions/leaderboard?all=1      -> all-time top 10
// GET  /.netlify/functions/leaderboard?seed=1     -> { date, seed } for today
// POST /.netlify/functions/leaderboard {name, score, nice}
//      -> { rank, top } (rank is 1-based within today's board, -1 if outside top 10)

const { connectLambda, getStore } = require("@netlify/blobs");

const STORE_NAME = "gift-rush-leaderboard";
const MAX_ENTRIES = 10;
const MAX_SCORE = 10000; // sanity cap: a 60s game cannot legitimately score more
const MAX_NAME_LEN = 12;

// FNV-1a hash: deterministic daily seed from a "YYYY-MM-DD" string.
// The browser runs the same hash, so the game works even if the seed
// endpoint is briefly unreachable — both sides agree on the seed.
function dailySeed(dateStr) {
  let h = 0x811c9dc5;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function cleanName(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, MAX_NAME_LEN);
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  try {
    // Lambda compatibility mode (local `netlify dev` + Lambda-style handlers):
    // the Blobs context arrives on event.blobs and must be connected first.
    // In production the context also exists as an env var, so this is a no-op
    // there when event.blobs is absent.
    if (event.blobs) {
      try {
        connectLambda(event);
      } catch {
        // fall through: getStore will use the environment context if present
      }
    }

    if (event.httpMethod === "OPTIONS") {
      return { statusCode: 204, headers: { "Access-Control-Allow-Origin": "*" } };
    }

    const params = event.queryStringParameters || {};
    const today = todayStr();

    // Daily seed endpoint — no store access needed.
    if (event.httpMethod === "GET" && params.seed !== undefined) {
      return json(200, { date: today, seed: dailySeed(today) });
    }

    const store = getStore(STORE_NAME);
    const key = params.all ? "scores-all" : `scores-${today}`;

    if (event.httpMethod === "GET") {
      const list = (await store.get(key, { type: "json" })) || [];
      return json(200, { date: today, scope: params.all ? "all" : "today", top: list });
    }

    if (event.httpMethod === "POST") {
      let payload;
      try {
        payload = JSON.parse(event.body || "{}");
      } catch {
        return json(400, { error: "Invalid JSON body." });
      }
      const name = cleanName(payload.name) || "Elf";
      const score = Math.floor(Number(payload.score));
      const nice = Math.max(0, Math.min(100, Math.round(Number(payload.nice) || 0)));
      if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE) {
        return json(400, { error: "Score out of range." });
      }
      const entry = { name, score, nice, date: today, ts: Date.now() };
      const list = (await store.get(key, { type: "json" })) || [];
      list.push(entry);
      list.sort((a, b) => b.score - a.score || a.ts - b.ts);
      const top = list.slice(0, MAX_ENTRIES);
      await store.setJSON(key, top);
      const rank = top.indexOf(entry) + 1; // 0 if the entry did not make top 10
      return json(200, { rank: rank === 0 ? -1 : rank, top });
    }

    return json(405, { error: "Method not allowed." });
  } catch (err) {
    console.error("leaderboard error:", err);
    return json(500, { error: "Leaderboard unavailable, try again." });
  }
};
