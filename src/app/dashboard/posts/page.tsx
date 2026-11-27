import type { Metadata } from "next";
import { PostList } from "./PostList";

export const metadata: Metadata = { title: "Pustaka Jurnal / Berita | Panel Admin Living Lab" };

export default function PostsPage() {
  return <PostList />;
}
