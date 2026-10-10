"use client";

import { useActionState } from "react";
import { login } from "@/auth/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="mt-6 flex flex-col items-start gap-2">
      <label htmlFor="passphrase">Passphrase</label>
      <input
        id="passphrase"
        name="passphrase"
        type="password"
        autoComplete="current-password"
        autoFocus
        required
        className="border px-2 py-1"
      />
      {state?.error && <p role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="underline">
        Log in
      </button>
    </form>
  );
}
