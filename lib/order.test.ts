// 자동 점검: 틀리면 안 되는 주문 규칙(3일 기한, 필수 항목, 답례떡 최소 수량)을 매번 검사한다.
// 실행: npm test
import { describe, expect, it } from "vitest";
import { checkOrder, daysUntil, formatKoreanDate, todayKST, type Order } from "./order";

// 기준 날짜: 2026-12-21 (월)
const TODAY = "2026-12-21";

// 통과해야 하는 기본 주문 (방문, 답례떡 + 케이크)
function baseOrder(overrides: Partial<Order> = {}): Order {
  return {
    items: [
      { product: "까망(찰떡)", quantity: 50, unit: "개", isDapryeo: true, stickerText: "감사합니다" },
      { product: "찰떡케이크(소)", quantity: 1, unit: "개", isDapryeo: false, stickerText: null },
    ],
    pickupDate: "2026-12-26",
    pickupTime: "10:00",
    method: "방문",
    ...overrides,
  };
}

describe("수령일 3일 계산", () => {
  it("월요일 → 목요일은 3일", () => {
    expect(daysUntil("2026-12-24", TODAY)).toBe(3);
  });

  it("달·해가 바뀌어도 맞게 센다", () => {
    expect(daysUntil("2027-01-02", "2026-12-30")).toBe(3);
  });

  it("오늘·내일·모레(0~2일)는 너무 급한 주문이다", () => {
    for (const date of ["2026-12-21", "2026-12-22", "2026-12-23"]) {
      expect(checkOrder(baseOrder({ pickupDate: date }), TODAY)).toEqual({ ok: false, reason: "too_soon" });
    }
  });

  it("딱 3일 뒤는 주문할 수 있다", () => {
    expect(checkOrder(baseOrder({ pickupDate: "2026-12-24" }), TODAY)).toEqual({ ok: true });
  });

  it("지난 날짜는 받지 않는다", () => {
    expect(checkOrder(baseOrder({ pickupDate: "2026-12-20" }), TODAY)).toEqual({ ok: false, reason: "past_date" });
  });
});

describe("필수 항목이 빠지면 요약을 만들지 않는다", () => {
  it("모든 항목이 있으면 통과", () => {
    expect(checkOrder(baseOrder(), TODAY)).toEqual({ ok: true });
  });

  it("제품이 하나도 없으면 실패", () => {
    expect(checkOrder(baseOrder({ items: [] }), TODAY).ok).toBe(false);
  });

  it("답례떡인데 스티커 문구가 없으면 실패", () => {
    const order = baseOrder({
      items: [{ product: "까망(찰떡)", quantity: 50, unit: "개", isDapryeo: true, stickerText: "  " }],
    });
    expect(checkOrder(order, TODAY)).toEqual({ ok: false, reason: "missing" });
  });

  it("답례떡이 아니면 스티커 문구가 없어도 통과", () => {
    const order = baseOrder({
      items: [{ product: "찰떡케이크(소)", quantity: 1, unit: "개", isDapryeo: false, stickerText: null }],
    });
    expect(checkOrder(order, TODAY)).toEqual({ ok: true });
  });

  it("없는 날짜(2월 30일)나 잘못된 시간이면 실패", () => {
    expect(checkOrder(baseOrder({ pickupDate: "2027-02-30" }), TODAY).ok).toBe(false);
    expect(checkOrder(baseOrder({ pickupTime: "25:00" }), TODAY).ok).toBe(false);
  });

  it("수량이 0이거나 단위가 비어 있으면 실패", () => {
    const zero = baseOrder({
      items: [{ product: "찰떡케이크(소)", quantity: 0, unit: "개", isDapryeo: false, stickerText: null }],
    });
    const noUnit = baseOrder({
      items: [{ product: "흑임자인절미", quantity: 1, unit: "", isDapryeo: false, stickerText: null }],
    });
    expect(checkOrder(zero, TODAY).ok).toBe(false);
    expect(checkOrder(noUnit, TODAY).ok).toBe(false);
  });
});

describe("답례떡 최소 10개", () => {
  it("9개는 실패, 10개는 통과", () => {
    const item = { product: "까망(찰떡)", unit: "개", isDapryeo: true, stickerText: "감사합니다" };
    expect(checkOrder(baseOrder({ items: [{ ...item, quantity: 9 }] }), TODAY)).toEqual({
      ok: false,
      reason: "min_quantity",
    });
    expect(checkOrder(baseOrder({ items: [{ ...item, quantity: 10 }] }), TODAY)).toEqual({ ok: true });
  });
});

describe("날짜 표시", () => {
  it("한국 시간으로 오늘을 계산한다 (한국 0시 직후)", () => {
    // 2026-12-20 15:30 UTC = 2026-12-21 00:30 한국 시간
    expect(todayKST(new Date("2026-12-20T15:30:00Z"))).toBe("2026-12-21");
  });

  it("요약 카드 날짜는 요일과 함께 보여 준다", () => {
    expect(formatKoreanDate("2026-12-26")).toBe("12월 26일 (토)");
  });
});
