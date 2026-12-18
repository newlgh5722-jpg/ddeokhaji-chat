// 주문 요약 카드: 주문 항목이 모두 모이면 대화 맨 아래에 종이 주문서처럼 보여 준다.
// 확정 안내와 보관 안내는 AI가 아니라 여기서 항상 같은 문구로 붙인다.
import { CONFIRM_NOTICE, formatKoreanDate, STORAGE_NOTICE, type Order } from "@/lib/order";

export default function OrderCard({ order }: { order: Order }) {
  return (
    <section
      aria-label="주문 요약"
      className="mx-1 rounded-2xl border-2 border-[#3b3029] bg-white p-4 text-[15px] text-[#2b2622] shadow-sm"
    >
      <h2 className="mb-3 border-b border-black/10 pb-2 text-base font-bold">주문 요약</h2>

      <dl className="space-y-2">
        <div>
          <dt className="text-xs text-black/50">제품</dt>
          <dd>
            <ul className="space-y-1">
              {order.items.map((item, i) => (
                <li key={i}>
                  <span className="font-semibold">{item.product}</span> {item.quantity}개
                  {item.isDapryeo && item.stickerText && (
                    <span className="block text-sm text-black/60">
                      스티커 문구: “{item.stickerText}”
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="flex gap-6">
          <div>
            <dt className="text-xs text-black/50">받는 날</dt>
            <dd className="font-semibold">
              {formatKoreanDate(order.pickupDate)} {order.pickupTime}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-black/50">받는 방법</dt>
            <dd className="font-semibold">{order.method}</dd>
          </div>
        </div>
      </dl>

      <div className="mt-4 space-y-2 border-t border-black/10 pt-3 text-sm">
        <p className="font-semibold text-[#8a4b1f]">※ {CONFIRM_NOTICE}</p>
        <p className="text-black/70">※ {STORAGE_NOTICE}</p>
      </div>
    </section>
  );
}
