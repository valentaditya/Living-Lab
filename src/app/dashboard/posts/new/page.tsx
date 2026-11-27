import type { Metadata } from "next";
import { PostEditor } from "../PostEditor";

export const metadata: Metadata = { title: "Tulisan baru | Panel Admin Living Lab" };

export default function NewPostPage() {
  return <PostEditor postId={null} />;
}
