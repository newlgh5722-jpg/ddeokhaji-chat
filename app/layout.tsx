import type { Metadata } from "next";
import "./globals.css";

// 브라우저 탭 제목과 설명
export const metadata: Metadata = {
  title: "떡하지 상담 챗봇",
  description: "답례떡·케이크·상차림 문의와 주문 정리를 도와드리는 떡하지 상담 챗봇",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
