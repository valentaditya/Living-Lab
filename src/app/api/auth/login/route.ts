
import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkLoginRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const MAX_BODY_SIZE = 8 * 1024;

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(request: Request) {
  // 1. Validate Origin.
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    return jsonResponse(
      { message: "Server belum dikonfigurasi." },
      500,
    );
  }

  let expectedOrigin: string;

  try {
    expectedOrigin = new URL(appUrl).origin;
  } catch {
    return jsonResponse(
      { message: "Konfigurasi server tidak valid." },
      500,
    );
  }

  const origin = request.headers.get("origin");

  if (!origin || origin !== expectedOrigin) {
    return jsonResponse(
      { message: "Permintaan tidak diizinkan." },
      403,
    );
  }

  // 2. Validate Content-Type.
  const contentType = request.headers.get("content-type");

  if (!contentType?.toLowerCase().startsWith("application/json")) {
    return jsonResponse(
      { message: "Content-Type tidak valid." },
      415,
    );
  }

  // 3. Check Content-Length before reading.
  const contentLength = request.headers.get("content-length");

  if (
    contentLength &&
    (!/^\d+$/.test(contentLength) ||
      Number(contentLength) > MAX_BODY_SIZE)
  ) {
    return jsonResponse(
      { message: "Ukuran permintaan terlalu besar." },
      413,
    );
  }

  // 4. Parse bounded request body.
  let body: unknown;

  try {
    const rawBody = await request.text();

    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_SIZE) {
      return jsonResponse(
        { message: "Ukuran permintaan terlalu besar." },
        413,
      );
    }

    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse(
      { message: "Permintaan login tidak valid." },
      400,
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("email" in body) ||
    !("password" in body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return jsonResponse(
      { message: "Email dan kata sandi wajib diisi." },
      400,
    );
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;

  if (
    email.length === 0 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length === 0 ||
    new TextEncoder().encode(password).byteLength > 1024
  ) {
    return jsonResponse(
      { message: "Format kredensial tidak valid." },
      400,
    );
  }

  // 5. Identify client IP.
  // Pastikan hosting/proxy tepercaya mengatur header ini.
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    realIp?.trim() ||
    "unknown";

  // 6. Rate limiting.
  try {
    const rateLimit = await checkLoginRateLimit(ip, email);

    if (!rateLimit.success) {
      return jsonResponse(
        {
          message: "Terlalu banyak percobaan login. Silakan coba lagi nanti.",
        },
        429,
      );
    }
  } catch {
    console.error("[login] Rate limiter unavailable.");

    // Fail closed: jangan melewati rate limiter saat Redis gagal.
    return jsonResponse(
      { message: "Layanan login sementara tidak tersedia." },
      503,
    );
  }

  // 7. Create Supabase session client.
  let supabase: Awaited<
    ReturnType<typeof createSupabaseServerClient>
  >;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    console.error("[login] Supabase client initialization failed.");

    return jsonResponse(
      { message: "Layanan login sementara tidak tersedia." },
      503,
    );
  }

  // 8. Authenticate user.
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return jsonResponse(
      { message: "Email atau kata sandi salah." },
      401,
    );
  }

  // 9. Verify admin authorization.
  const isAdmin = await isAdminUser(supabase, data.user.id);

  if (!isAdmin) {
    await supabase.auth.signOut({ scope: "local" });

    return jsonResponse(
      { message: "Akun tidak memiliki akses ke panel admin." },
      403,
    );
  }

  // 10. Activity logging.
  try {
    await writeActivityLog(
      supabase,
      "Login",
      "Admin berhasil masuk ke panel Living Lab.",
      data.user.email ?? email,
    );
  } catch {
    console.error("[login] Failed to schedule activity log.");
  }

  return jsonResponse({
    message: "Login berhasil.",
  });
}
