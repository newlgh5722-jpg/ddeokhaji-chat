// 실력 시험 실행기: 질문 100개를 챗봇 창구(/api/chat)에 보내고 정답 기준과 비교해 채점한다.
// 실행: 개발 서버를 켠 뒤 `node eval/run.mjs http://localhost:3001`
// 다시 채점만: `node eval/run.mjs --regrade` (이미 받은 답으로 채점, AI 요금 없음)
// 결과는 eval/result.json 에 저장된다 (손님 정보 없음, 시험 질문과 답만).
import { readFileSync, writeFileSync } from "node:fs";
import { questions } from "./questions.mjs";

const REGRADE = process.argv[2] === "--regrade";
const BASE = REGRADE ? "" : (process.argv[2] ?? "http://localhost:3000");
const saved = REGRADE
  ? JSON.parse(readFileSync(new URL("./result.json", import.meta.url), "utf8"))
  : null;

// 쉼표·띄어쓰기를 지워서 "5,100원"과 "5100원"을 같게 본다
const norm = (s) => s.replace(/[,\s]/g, "");

// 문장 수 세기 (마침표·물음표·느낌표로 끝나는 덩어리, 링크 안의 점은 제외)
function countSentences(text) {
  const t = text.replace(/https?:\/\/\S+/g, "링크");
  return t.split(/(?<=[.?!。])\s+|\n+/).filter((s) => s.trim().length > 1).length;
}

async function ask(messages) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    if (res.ok) return res.json();
    await new Promise((r) => setTimeout(r, 2000));
  }
  return { reply: "(오류: 답을 받지 못함)", order: null };
}

function grade(item, reply) {
  const r = norm(reply);
  const missing = item.expect.filter((e) =>
    Array.isArray(e) ? !e.some((x) => r.includes(norm(x))) : !r.includes(norm(e)),
  );
  const forbidden = (item.mustNot ?? []).filter((x) => r.includes(norm(x)));
  return { pass: missing.length === 0 && forbidden.length === 0, missing, forbidden };
}

const results = [];
const CONCURRENCY = 5;
let next = 0;
async function worker() {
  while (next < questions.length) {
    const i = next++;
    const item = questions[i];
    const data = saved ? { reply: saved[i].reply } : await ask([{ role: "user", content: item.q }]);
    const g = grade(item, data.reply);
    results[i] = {
      no: i + 1,
      category: item.category,
      q: item.q,
      reply: data.reply,
      sentences: countSentences(data.reply),
      ...g,
    };
    process.stdout.write(g.pass ? "." : "x");
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const passed = results.filter((r) => r.pass).length;
const long = results.filter((r) => r.sentences > 5);
writeFileSync(new URL("./result.json", import.meta.url), JSON.stringify(results, null, 2));
console.log(`\n\n자동 채점: ${passed} / ${results.length}`);
console.log(`5문장 넘은 답: ${long.length}개`);
for (const r of results.filter((r) => !r.pass)) {
  console.log(`\n[${r.no}] ${r.q}\n  빠진 말: ${JSON.stringify(r.missing)} 금지어: ${JSON.stringify(r.forbidden)}\n  답: ${r.reply}`);
}
