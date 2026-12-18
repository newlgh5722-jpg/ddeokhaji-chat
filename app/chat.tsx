"use client";

// 채팅 화면: 손님 질문을 서버 창구(/api/chat)로 보내고 답을 말풍선으로 보여 준다.
// 대화는 이 화면에만 있고 어디에도 저장하지 않는다. 창을 닫으면 사라진다.
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Order } from "@/lib/order";
import OrderCard from "./order-card";

// order는 화면에 요약 카드를 그릴 때만 쓰고, AI에게는 보내지 않는다.
type ChatMessage = { role: "user" | "assistant"; content: string; order?: Order | null };

// 서버로 보내는 최근 대화 수와 한 번에 쓸 수 있는 글자 수 (서버 제한과 맞춤)
const MAX_HISTORY = 30;
const MAX_CHARS = 1000;

// 첫 인사말 (화면에만 보이고 AI에게는 보내지 않는다)
const GREETING =
  "안녕하세요, 떡하지입니다 😊\n답례떡·케이크·상차림 등 궁금한 점이나 주문하실 내용을 편하게 적어 주세요.";

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  // 새 말풍선이 생기면 맨 아래로 스크롤한다.
  // 방금 주문 요약 카드가 나왔다면 카드 윗부분부터 보이도록 카드 위치로 스크롤한다.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const last = messages[messages.length - 1];
    if (last?.order && !loading && !error) {
      const cards = main.querySelectorAll<HTMLElement>('section[aria-label="주문 요약"]');
      cards[cards.length - 1]?.scrollIntoView({ block: "start" });
      return;
    }
    main.scrollTop = main.scrollHeight;
  }, [messages, loading, error]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data: { reply?: string; order?: Order | null; error?: string } = await res.json();
      if (!res.ok || !data.reply) {
        throw new Error(data.error ?? "답변을 받지 못했습니다.");
      }
      setMessages([...next, { role: "assistant", content: data.reply, order: data.order ?? null }]);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "지금은 답변을 만들 수 없습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col bg-background">
      {/* 위: 가게 이름과 한 줄 안내 */}
      <header className="border-b border-black/10 bg-[#3b3029] px-4 py-3 text-white">
        <h1 className="text-lg font-bold">떡하지 상담 챗봇</h1>
        <p className="text-xs text-white/80">궁금한 점을 물어보시면 바로 답해 드려요</p>
      </header>

      {/* 가운데: 대화 */}
      <main
        ref={mainRef}
        className="flex-1 space-y-3 overflow-y-auto px-3 py-4"
        aria-live="polite"
      >
        <Bubble role="assistant" content={GREETING} />
        {messages.map((m, i) => (
          <div key={i} className="space-y-3">
            <Bubble role={m.role} content={m.content} />
            {m.order && <OrderCard order={m.order} />}
          </div>
        ))}
        {loading && <Bubble role="assistant" content="답변을 준비하고 있어요…" muted />}
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </main>

      {/* 아래: 질문 입력칸과 보내기 버튼 */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t border-black/10 bg-white px-3 py-3"
      >
        <label htmlFor="question" className="sr-only">
          질문 입력
        </label>
        <input
          id="question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={MAX_CHARS}
          placeholder="질문을 입력하세요"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-full border border-black/15 px-4 py-2 text-base outline-none focus:border-[#3b3029]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="shrink-0 rounded-full bg-[#3b3029] px-4 py-2 text-base font-semibold text-white disabled:opacity-40"
        >
          보내기
        </button>
      </form>
    </div>
  );
}

// 말풍선: 손님 말은 오른쪽, 챗봇 답은 왼쪽
function Bubble({ role, content, muted = false }: ChatMessage & { muted?: boolean }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <p
        className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[15px] leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-[#f2d98a] text-[#2b2622]"
            : "rounded-bl-sm bg-white text-[#2b2622] shadow-sm"
        } ${muted ? "text-black/50" : ""}`}
      >
        {isUser ? content : <Linkified text={content} />}
      </p>
    </div>
  );
}

// 챗봇 답 속의 https 주소를 눌러서 열 수 있는 링크로 바꾼다.
// 자주 나오는 긴 주소는 손님이 알아보기 쉬운 이름으로 보여 준다.
const URL_PATTERN = /(https:\/\/[^\s<>"'()]+)/g;

function linkLabel(url: string): string {
  if (url.startsWith("https://pf.kakao.com/")) return "카카오톡 채널 열기";
  if (url.startsWith("https://search.shopping.naver.com/")) return "인터넷 구매 (네이버쇼핑)";
  if (url.startsWith("https://www.ddeokhaji.com/15")) return "답례떡 페이지 (스티커 시안)";
  return url;
}

function Linkified({ text }: { text: string }) {
  return text.split(URL_PATTERN).map((part, i) => {
    if (i % 2 === 0) return part; // 링크가 아닌 일반 글자
    // 문장 끝 마침표·쉼표가 주소에 붙어 들어온 경우 떼어 낸다
    const url = part.replace(/[.,!?。]+$/, "");
    const rest = part.slice(url.length);
    return (
      <span key={i}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#8a4b1f] underline underline-offset-2"
        >
          {linkLabel(url)}
        </a>
        {rest}
      </span>
    );
  });
}
