import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Log in", robots: { index: false } };

async function Content({ searchParams }) {
  const { next } = await searchParams;
  return <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />;
}

export default function Page(props) {
  return (
    <div className="wrap max-w-5xl pt-8 sm:pt-12">
      <Suspense fallback={<div className="skeleton h-[40rem]" />}><Content {...props} /></Suspense>
    </div>
  );
}
