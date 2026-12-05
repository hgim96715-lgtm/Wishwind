import { RootDocument, rootMetadata, rootViewport } from "@/components/common/RootDocument";

export const metadata = rootMetadata;
export const viewport = rootViewport;

/** 관리실은 한국어만 씀. 사이트(app/[locale])와 따로 둔 문서 틀 */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <RootDocument lang="ko">{children}</RootDocument>;
}
