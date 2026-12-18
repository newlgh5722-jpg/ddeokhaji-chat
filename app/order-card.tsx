"use client";

// 주문 요약 카드: 주문 항목이 모두 모이면 대화 맨 아래에 종이 주문서처럼 보여 준다.
// 확정·보관·배달·택배 안내는 AI가 아니라 여기서 항상 같은 문구로 붙인다.
// 배달·택배일 때만 연락처·주소 칸을 보여 주며, 입력값은 이 화면에만 있고 AI로 보내거나 저장하지 않는다.
import { useState } from "react";
import {
  CONFIRM_NOTICE,
  DELIVERY_CLOSED_NOTICE,
  DELIVERY_TIME_NOTICE,
  formatKoreanDate,
  NO_PERSONAL_INFO_IN_CHAT,
  ONLINE_STORE_URL,
  STORAGE_NOTICE,
  type Order,
} from "@/lib/order";

export default function OrderCard({ order }: { order: Order }) {
  // 연락처·주소는 이 카드 안에서만 기억한다 (서버·AI로 보내지 않음, 창을 닫으면 사라짐)
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const needsContact = order.method === "배달" || order.method === "택배";

  return (
    <section
      aria-label="주문 요약"
      className="mx-1 rounded-2xl border-2 border-[#3b3029] bg-white p-4 text-[17px] leading-relaxed text-[#2b2622] shadow-sm"
    >
      <h2 className="mb-3 border-b border-black/10 pb-2 text-lg font-bold">주문 요약</h2>

      <dl className="space-y-3">
        <div>
          <dt className="text-sm text-black/65">제품</dt>
          <dd>
            <ul className="space-y-1">
              {order.items.map((item, i) => (
                <li key={i}>
                  <span className="font-semibold">{item.product}</span> {item.quantity}
                  {item.unit}
                  {item.isDapryeo && item.stickerText && (
                    <span className="block text-[15px] text-black/75">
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
            <dt className="text-sm text-black/65">받는 날</dt>
            <dd className="font-semibold">
              {formatKoreanDate(order.pickupDate)} {order.pickupTime}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-black/65">받는 방법</dt>
            <dd className="font-semibold">{order.method}</dd>
          </div>
        </div>
      </dl>

      {needsContact && (
        <div className="mt-4 space-y-2 rounded-xl bg-[#f5f1ea] p-3">
          <label className="block text-sm">
            <span className="text-sm text-black/70">연락처</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010-0000-0000"
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-base outline-none focus:border-[#3b3029]"
            />
          </label>
          <label className="block text-sm">
            <span className="text-sm text-black/70">{order.method === "배달" ? "배달 주소" : "택배 받을 주소"}</span>
            <input
              type="text"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="주소를 입력하세요"
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-base outline-none focus:border-[#3b3029]"
            />
          </label>
          <p className="text-sm font-semibold leading-relaxed text-[#8a4b1f]">
            ⚠ {NO_PERSONAL_INFO_IN_CHAT} 이 칸에 적은 내용은 저장되지 않으니, 이 화면을 직원에게 보여 주거나 캡처해 보내 주세요.
          </p>
        </div>
      )}

      <div className="mt-4 space-y-2.5 border-t border-black/10 pt-3 text-[15px] leading-relaxed">
        {order.method === "배달" && (
          <>
            <p className="text-black/85">※ {DELIVERY_TIME_NOTICE}</p>
            <p className="font-semibold text-[#8a4b1f]">※ {DELIVERY_CLOSED_NOTICE}</p>
          </>
        )}
        {order.method === "택배" && (
          <p className="text-black/85">
            ※ 택배 가능한 떡은 인터넷으로도 구매하실 수 있어요.{" "}
            <a
              href={ONLINE_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#3b3029] underline"
            >
              인터넷 구매 바로가기
            </a>
          </p>
        )}
        <p className="font-semibold text-[#8a4b1f]">※ {CONFIRM_NOTICE}</p>
        <p className="text-black/80">※ {STORAGE_NOTICE}</p>
      </div>
    </section>
  );
}
