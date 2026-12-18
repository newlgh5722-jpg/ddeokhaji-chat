// 채팅 서버 창구: 화면에서 받은 대화를 ChatGPT(OpenAI)에 보내고 답을 돌려준다.
// API 키는 서버에서만 .env의 OPENAI_API_KEY로 읽으며, 화면 쪽 코드로는 절대 보내지 않는다.
import OpenAI from "openai";

// 사용할 모델. .env에 OPENAI_MODEL을 적으면 그 값으로 바꿀 수 있다.
const MODEL = process.env.OPENAI_MODEL ?? "gpt-6.2-sol";

// 한 번에 받을 수 있는 대화 양 제한 (과도한 요금 방지)
const MAX_MESSAGES = 30;
const MAX_CHARS_PER_MESSAGE = 1000;

// 응대 수칙은 5번 작업에서 PRD 규칙과 제품 안내서로 채운다. 지금은 연결 확인용 기본 지시문이다.
const INSTRUCTIONS =
  "당신은 떡집 '떡하지'의 상담 챗봇입니다. 한국어로 친절하고 짧게 답하세요.";

type ChatMessage = { role: "user" | "assistant"; content: string };

// 화면에서 온 대화가 올바른 모양인지 검사한다.
function isValidMessages(value: unknown): value is ChatMessage[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_MESSAGES &&
    value.every(
      (m) =>
        m !== null &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0 &&
        m.content.length <= MAX_CHARS_PER_MESSAGE,
    )
  );
}

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "AI 열쇠(OPENAI_API_KEY)가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const messages = (body as { messages?: unknown })?.messages;
  if (!isValidMessages(messages)) {
    return Response.json({ error: "대화 내용이 올바르지 않습니다." }, { status: 400 });
  }

  try {
    const client = new OpenAI();
    const response = await client.responses.create({
      model: MODEL,
      instructions: INSTRUCTIONS,
      input: messages.map((m) => ({ role: m.role, content: m.content })),
    });
    return Response.json({ reply: response.output_text });
  } catch (error) {
    // 키나 대화 내용이 기록에 남지 않도록 오류 종류만 남긴다.
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    console.error("OpenAI 호출 실패", { status });
    return Response.json(
      { error: "지금은 답변을 만들 수 없습니다. 잠시 후 다시 시도해 주세요." },
      { status: 502 },
    );
  }
}
