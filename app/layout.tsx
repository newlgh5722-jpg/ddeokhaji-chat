import type { Metadata } from "next";
import { Gowun_Batang } from "next/font/google";
import "./globals.css";

// 매장 이름·카드 제목에만 쓰는 한글 명조 글꼴 (본문은 읽기 쉬운 기본 고딕)
// 한글 글꼴은 크기가 커서 미리 내려받기(preload)는 끈다.
const brandFont = Gowun_Batang({
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
  variable: "--font-gowun",
});

// 브라우저 탭 제목과 설명
export const metadata: Metadata = {
  title: "떡하지 상담 챗봇",
  description: "답례떡·케이크·상차림 문의와 주문 정리를 도와드리는 떡하지 상담 챗봇",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${brandFont.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
