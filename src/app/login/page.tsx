import { RansomHeading } from "../ransom-heading";
import { Starburst } from "../starburst";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center overflow-clip">
      <div className="relative">
        <Starburst className="absolute -top-40 -left-48 -z-10 size-[34rem] text-ink" />
        <RansomHeading as="h1" text="Persona" className="-rotate-6 text-9xl" />
        <LoginForm />
      </div>
    </main>
  );
}
