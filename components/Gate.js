"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Notice from "@/components/Notice";
import { HOME, useUser } from "@/lib/session";

/** Shows a page only to the right kind of account, and sends guests to log in. The API checks again. */
export default function Gate({ role, children }) {
  const user = useUser();
  const router = useRouter();
  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [user, router]);
  if (!user) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading</span></div>;
  if (user.role !== role)
    return (
      <Notice title="This page is for a different account">
        <p>You&rsquo;re logged in as {user.name}.</p>
        <Link className="btn btn-primary" href={HOME[user.role]}>Go to your page</Link>
      </Notice>
    );
  return children(user);
}
