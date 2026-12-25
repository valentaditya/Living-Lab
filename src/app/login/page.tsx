import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasValidSession } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk Admin",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await hasValidSession()) {
    redirect("/dashboard");
  }

  return <LoginForm />;
}
