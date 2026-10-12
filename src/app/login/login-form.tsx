"use client";

import { useActionState } from "react";
import { login } from "@/auth/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form
      action={action}
      className="mt-12 ml-16 w-fit -skew-x-6 border-4 border-ink bg-paper px-8 py-6 text-ink shadow-[10px_10px_0_var(--color-ink)]"
    >
      <div className="flex skew-x-6 flex-col items-start gap-3">
        <label htmlFor="passphrase" className="font-display text-2xl uppercase">
          Passphrase
        </label>
        <input
          id="passphrase"
          name="passphrase"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          className="w-72 border-4 border-ink bg-paper px-3 py-1 focus-visible:border-crimson focus-visible:outline-none"
        />
        {state?.error && (
          <p role="alert" className="bg-crimson px-3 font-bold text-paper">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="action">
          Log in
        </button>
      </div>
    </form>
  );
}
