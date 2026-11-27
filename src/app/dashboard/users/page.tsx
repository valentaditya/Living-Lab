import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { UsersClient } from "./UsersClient";

export const metadata: Metadata = { title: "Kelola Pengguna | Panel Admin Living Lab" };

export default async function UsersPage() {
  if (!(await getOwnerSession())) notFound();
  return <UsersClient />;
}
