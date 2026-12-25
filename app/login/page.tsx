import { ArrowRight } from "lucide-react";
import { SiteMark } from "@/app/components/ui/site-mark";
import { loginAction } from "@/app/lib/auth/auth-actions";

const ERROR_ID = "login-error";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center gap-7">
      <SiteMark className="size-14" />
      <h1 className="sr-only">Login</h1>
      <form action={loginAction} className="w-full max-w-xs">
        <div
          className={`flex items-center h-12 pl-5 pr-1.5 bg-white border rounded-full transition-[color,border-color,box-shadow] focus-within:ring-4 ${
            error
              ? "border-red-600 focus-within:ring-red-600/10"
              : "border-gray-200 hover:border-gray-300 focus-within:border-sky-300 focus-within:ring-sky-500/10"
          }`}
        >
          <input
            type="password"
            name="password"
            aria-label="Password"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? ERROR_ID : undefined}
            required
            placeholder="Password"
            autoComplete="current-password"
            className="flex-1 min-w-0 bg-transparent text-base focus:outline-none placeholder:text-gray-400"
          />
          <button
            type="submit"
            aria-label="Login"
            className="flex items-center justify-center size-9 shrink-0 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <ArrowRight className="size-4.5" aria-hidden="true" />
          </button>
        </div>
        {/* Keeps its height when empty, so that an error moves nothing. */}
        <p
          id={ERROR_ID}
          role="alert"
          className="mt-2 min-h-10 text-center text-sm text-red-600"
        >
          {error &&
            (error === "locked"
              ? "Too many failed attempts. Please try again later."
              : "Invalid password. Please try again.")}
        </p>
      </form>
    </main>
  );
}
