import type { Metadata } from "next";
import { InboxClient } from "./InboxClient";

export const metadata: Metadata = { title: "Kotak Masuk | Panel Admin Living Lab" };

export default function InboxPage() {
  return <InboxClient />;
}
