// 주문 정보의 모양과, 틀리면 안 되는 검사 규칙(3일 전 주문, 필수 항목, 답례떡 최소 수량)을 모아 둔 곳.
// AI가 실수해도 여기서 한 번 더 걸러서, 조건이 맞을 때만 주문 요약 카드를 보여 준다.

export type PickupMethod = "방문" | "배달" | "택배";

export type OrderItem = {
  product: string; // 제품 이름 (안내서에 적힌 이름 그대로)
  quantity: number; // 수량
  unit: string; // 수량 단위 (개, 말, kg, 세트 등)
  isDapryeo: boolean; // 답례떡이면 true (스티커 문구·최소 10개 규칙 적용)
  stickerText: string | null; // 답례떡 스티커 문구 (답례떡이 아니면 null)
};

export type Order = {
  items: OrderItem[];
  pickupDate: string; // 수령 날짜 "YYYY-MM-DD"
  pickupTime: string; // 수령 시간 "HH:MM"
  method: PickupMethod;
};

// 주문 기한: 수령일까지 최소 며칠 남아야 하는지 (PRD Must 2 규칙 3)
export const MIN_DAYS_BEFORE_PICKUP = 3;
// 답례떡 최소 주문 수량 (제품 안내서)
export const DAPRYEO_MIN_QUANTITY = 10;

// 한국 시간 기준 오늘 날짜를 "YYYY-MM-DD"로 돌려준다.
export function todayKST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

// "YYYY-MM-DD"가 실제 있는 날짜인지 확인한다.
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// 오늘부터 수령일까지 남은 날 수 (달력 기준). 예: 월요일 → 목요일 = 3
export function daysUntil(pickupDate: string, today: string): number {
  const toUtc = (v: string) => {
    const [y, m, d] = v.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(pickupDate) - toUtc(today)) / 86_400_000);
}

export type OrderCheck =
  | { ok: true }
  | { ok: false; reason: "too_soon" | "past_date" | "missing" | "min_quantity" };

// 주문 요약 카드를 보여 줘도 되는지 검사한다.
export function checkOrder(order: Order, today: string): OrderCheck {
  if (
    order.items.length === 0 ||
    !isRealDate(order.pickupDate) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(order.pickupTime) ||
    !["방문", "배달", "택배"].includes(order.method)
  ) {
    return { ok: false, reason: "missing" };
  }

  for (const item of order.items) {
    if (
      !item.product.trim() ||
      !item.unit.trim() ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      return { ok: false, reason: "missing" };
    }
    if (item.isDapryeo && !item.stickerText?.trim()) {
      return { ok: false, reason: "missing" };
    }
    if (item.isDapryeo && item.quantity < DAPRYEO_MIN_QUANTITY) {
      return { ok: false, reason: "min_quantity" };
    }
  }

  const days = daysUntil(order.pickupDate, today);
  if (days < 0) return { ok: false, reason: "past_date" };
  if (days < MIN_DAYS_BEFORE_PICKUP) return { ok: false, reason: "too_soon" };

  return { ok: true };
}

// "2026-12-26" → "12월 26일 (토)"
export function formatKoreanDate(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  const weekday = ["일", "월", "화", "수", "목", "금", "토"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${weekday})`;
}

// 배달 주문 안내 (PRD Must 2 규칙 7)
export const DELIVERY_TIME_NOTICE =
  "9시에 매장에서 출발해서 거리에 따라 도착 시간이 달라져요. 정확한 시간은 직원이 확인해 드려요.";
export const DELIVERY_CLOSED_NOTICE =
  "배달 일정이 마감되면 배달이 어려울 수 있어요. 직원 확인 후 확정됩니다.";

// 택배 주문 시 함께 안내하는 인터넷 구매 링크 (PRD Must 2 규칙 8)
export const ONLINE_STORE_URL =
  "https://search.shopping.naver.com/search/all?where=all&frm=NVSCTAB&query=%EB%96%A1%ED%95%98%EC%A7%80";

// 연락처·주소 칸 근처에 붙는 안내 (PRD 7장)
export const NO_PERSONAL_INFO_IN_CHAT = "대화창에는 연락처·주소를 쓰지 마세요.";

// 주문 요약 카드 끝에 항상 붙는 안내 (PRD Must 2 규칙 4, 6)
export const CONFIRM_NOTICE = "주문은 매장 직원 확인 후 확정됩니다.";
export const STORAGE_NOTICE =
  "보존료가 없어 받으신 날 드시길 권해요. 떡이 굳을 수 있으니 냉장고나 차가운 곳에 두지 마시고, 당일 드실 떡은 상온에 두세요. 당일 드시지 않는 떡은 바로 냉동하셨다가 해동해 드세요.";
