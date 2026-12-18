// 채팅 서버 창구: 화면에서 받은 대화를 ChatGPT(OpenAI)에 보내고 답을 돌려준다.
// API 키는 서버에서만 .env의 OPENAI_API_KEY로 읽으며, 화면 쪽 코드로는 절대 보내지 않는다.
import OpenAI from "openai";
import { checkOrder, DAPRYEO_MIN_QUANTITY, todayKST, type Order } from "@/lib/order";
import { buildInstructions, STAFF_CONTACT } from "./instructions";

// ChatGPT가 돌려줄 답의 모양: 손님에게 보여 줄 말(reply)과, 다 모였을 때만 채우는 주문(order)
const ANSWER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "order"],
  properties: {
    reply: { type: "string" },
    order: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          required: ["items", "pickupDate", "pickupTime", "method"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["product", "quantity", "unit", "isDapryeo", "stickerText"],
                properties: {
                  product: { type: "string" },
                  quantity: { type: "integer" },
                  unit: { type: "string" },
                  isDapryeo: { type: "boolean" },
                  stickerText: { type: ["string", "null"] },
                },
              },
            },
            pickupDate: { type: "string" },
            pickupTime: { type: "string" },
            method: { type: "string", enum: ["방문", "배달", "택배"] },
          },
        },
      ],
    },
  },
} as const;

// 검사에 걸렸을 때 AI 답 대신 보여 줄 말
const TOO_SOON_REPLY = `주문은 받으실 날보다 3일 이상 여유를 두고 받고 있어요. 그보다 급한 주문은 직원 확인이 필요합니다. ${STAFF_CONTACT} 로 문의해 주세요.`;
const PAST_DATE_REPLY = "이미 지난 날짜예요. 받으실 날짜를 다시 알려 주시겠어요?";
const MISSING_REPLY =
  "주문 내용 중 빠진 항목이 있어요. 제품과 수량, 받으실 날짜와 시간, 받는 방법(답례떡은 스티커 문구 포함)을 다시 확인해 주시겠어요?";
const MIN_QUANTITY_REPLY =`답례떡은 제품마다 최소 ${DAPRYEO_MIN_QUANTITY}개부터 주문하실 수 있어요. 수량을 다시 알려 주시겠어요?`;

// 사용할 모델. .env에 OPENAI_MODEL을 적으면 그 값으로 바꿀 수 있다.
const MODEL = process.env.OPENAI_MODEL ?? "gpt-6.2-sol";

// 한 번에 받을 수 있는 대화 양 제한 (과도한 요금 방지)
const MAX_MESSAGES = 30;
const MAX_CHARS_PER_MESSAGE = 1000;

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
      // 매 질문마다 오늘 날짜가 들어간 응대 수칙 + 제품 안내서를 함께 보낸다.
      instructions: buildInstructions(),
      input: messages.map((m) => ({ role: m.role, content: m.content })),
      text: {
        format: { type: "json_schema", name: "chat_answer", schema: ANSWER_SCHEMA, strict: true },
      },
    });

    const answer = JSON.parse(response.output_text) as { reply: string; order: Order | null };
    let reply = answer.reply;
    let order = answer.order;

    // AI가 실수해도 틀리면 안 되는 규칙은 여기서 한 번 더 검사한다.
    if (order) {
      const check = checkOrder(order, todayKST());
      if (!check.ok) {
        order = null;
        if (check.reason === "too_soon") reply = TOO_SOON_REPLY;
        if (check.reason === "past_date") reply = PAST_DATE_REPLY;
        if (check.reason === "min_quantity") reply = MIN_QUANTITY_REPLY;
        if (check.reason === "missing") reply = MISSING_REPLY;
      }
    }

    return Response.json({ reply, order });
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
