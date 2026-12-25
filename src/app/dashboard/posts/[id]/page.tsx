import type { Metadata } from "next";
import { PostEditor } from "../PostEditor";

export const metadata: Metadata = { title: "Ubah tulisan | Panel Admin Living Lab" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
};

export default async function EditPostPage({ params, searchParams }: Props) {
  const [{ id }, { view }] = await Promise.all([params, searchParams]);
  return <PostEditor key={id} postId={id} initialView={view === "preview" ? "preview" : "write"} />;
}
