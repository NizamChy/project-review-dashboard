"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, enter, homeOf, messageOf, wakeServer } from "@/lib/api";
import { useInBrowser } from "@/lib/useUser";
import { Button, Field, Problem } from "./ui";
import { Waiting } from "./Waiting";

/** Public on purpose, so that visitors can see the mentor's side. */
const DEMO_MENTOR = { email: "admin@example.com", password: "ChangeMe123!" };

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const ended = useInBrowser() && window.location.search === "?ended";
  const signup = mode === "signup";
  const fields = error instanceof ApiError ? error.fields : {};

  useEffect(wakeServer, []);

  const send = async (answers: object) => {
    setBusy(true);
    setError(null);
    try {
      router.push(homeOf(await enter(`/auth/${mode}`, answers)));
    } catch (reason) {
      setError(reason);
      setBusy(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-6 md:py-12">
      <Link href="/" className="font-slab text-2xl font-semibold">
        Project Review
      </Link>
      <div className="sheet mt-5">
        <h1 className="text-3xl">{signup ? "Create a student account" : "Log in"}</h1>
        <form onSubmit={submit} className="mt-6 space-y-5">
          {error ? (
            <Problem>{messageOf(error)}</Problem>
          ) : (
            ended && <Problem>Your session has ended. Log in again.</Problem>
          )}
          {signup && (
            <Field
              label="Your name"
              name="name"
              hint="Your mentor sees this name."
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              errors={fields.name}
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            errors={fields.email}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            hint={signup ? "At least 10 characters, with a letter and a number." : undefined}
            required
            minLength={signup ? 10 : undefined}
            maxLength={72}
            errors={fields.password}
          />
          <Button type="submit" disabled={busy} className="w-full">
            {signup ? "Create account" : "Log in"}
          </Button>
          {busy && <Waiting>One moment…</Waiting>}
        </form>
        <p className="mt-6">
          {signup ? "Already have an account? " : "New here? "}
          <Link href={signup ? "/login" : "/signup"} className="font-semibold underline underline-offset-4">
            {signup ? "Log in" : "Create a student account"}
          </Link>
        </p>
      </div>
      {!signup && (
        <section className="mt-6 px-1">
          <h2 className="text-xl">Only want to look around?</h2>
          <p className="mt-1">Open the demo mentor’s desk. Everyone shares it, so your reviews are real.</p>
          <Button look="plain" disabled={busy} onClick={() => void send(DEMO_MENTOR)} className="mt-3">
            Open the mentor’s desk
          </Button>
        </section>
      )}
    </main>
  );
}
