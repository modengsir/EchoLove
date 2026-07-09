import { Suspense } from "react";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-6 py-12 text-coffee">
      <Suspense fallback={<div className="h-80 w-full max-w-lg animate-pulse rounded-2xl bg-white" />}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}
