export const instant = false;

import { LoginForm } from "@/components/auth/login-form";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <LoginForm />
    </main>
  );
}
