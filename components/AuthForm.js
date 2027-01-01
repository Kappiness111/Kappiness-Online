"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Field from "@/components/Field";
import { api } from "@/lib/api";
import { serif } from "@/lib/fonts";
import { WHATSAPP_URL } from "@/lib/kappiness";
import { afterLogin, setUser, useUser } from "@/lib/session";

export default function AuthForm({ mode, next }) {
  const router = useRouter();
  const user = useUser();
  const [problem, setProblem] = useState(null);
  const [sending, setSending] = useState(false);
  const form = useRef(null);
  const joining = mode === "signup";
  const fields = problem?.fields ?? {};
  const booking = next?.startsWith("/book/");
  const other = `${joining ? "/login" : "/signup"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  useEffect(() => {
    if (user) router.replace(afterLogin(user, next));
  }, [user, next, router]);
  useEffect(() => {
    if (problem?.fields) form.current?.querySelector("[aria-invalid=true]")?.focus();
  }, [problem]);

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    setProblem(null);
    try {
      setUser((await api(joining ? "/auth/signup" : "/auth/login", { body: values })).user);
    } catch (error) {
      setProblem(error);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid overflow-hidden rounded-2xl bg-white lg:grid-cols-[0.85fr_1fr]">
      <div className="relative min-h-40 sm:min-h-56">
        <Image src="/photos/kappiness-garden-entrance.webp" alt="The garden path into Kappiness" fill preload sizes="(min-width: 64rem) 30rem, 100vw" className="object-cover object-[72%_35%]" />
      </div>
      <div className="p-6 sm:p-10 lg:px-14 lg:py-12">
        <h1 className={`${serif.className} !font-normal text-[clamp(1.875rem,2.9vw,2.625rem)] !leading-[1.15] text-cocoa`}>{joining ? "Create your account" : "Log in"}</h1>
        <p className="mt-2 text-ink-soft">{joining ? "Already have an account?" : "New to Kappiness?"} <Link className="link text-ink" href={other}>{joining ? "Log in" : "Create an account"}</Link></p>
        {booking && <p className="mt-5 rounded-xl bg-mist px-4 py-3">You need an account to book. It keeps your sessions, receipts and meeting links private to you.</p>}
        <form ref={form} key={mode} onSubmit={submit} noValidate className="mt-7 space-y-5">
          {problem && !problem.fields && <p role="alert" className="rounded-xl bg-[#fcf1f0] p-4 font-medium text-alert">{problem.message}</p>}
          {joining && <Field label="Name" error={fields.name}>{(p) => <input {...p} name="name" autoComplete="name" />}</Field>}
          <Field label="Email" error={fields.email}>{(p) => <input {...p} name="email" type="email" autoComplete="email" />}</Field>
          {joining && <Field label="WhatsApp number" hint="We send your session link and reminders here." error={fields.phone}>{(p) => <input {...p} name="phone" type="tel" autoComplete="tel" />}</Field>}
          <Field label="Password" hint={joining ? "At least 8 characters." : undefined} error={fields.password}>{(p) => <input {...p} name="password" type="password" autoComplete={joining ? "new-password" : "current-password"} />}</Field>
          <button className="btn btn-primary w-full" disabled={sending}>{sending ? "One moment" : joining ? "Create account" : "Log in"}</button>
        </form>
        {!joining && <p className="mt-6 text-ink-soft">Forgot your password? <a className="link text-ink" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></p>}
      </div>
    </div>
  );
}
