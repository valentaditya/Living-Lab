import type { Metadata } from "next";
import { postMetadata, PostReadPage } from "@/app/PostReadPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).id, "berita");
}

export default async function BeritaReadPage({ params }: Props) {
  return <PostReadPage id={(await params).id} kind="berita" />;
}
