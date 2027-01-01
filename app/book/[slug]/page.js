import { Suspense } from "react";
import BookingGate from "@/components/BookingGate";

export const metadata = { title: "Book a session" };

async function Content({ params, searchParams }) {
  const { slug } = await params;
  const { at } = await searchParams;
  const startsAt = typeof at === "string" && !Number.isNaN(Date.parse(at)) ? new Date(at).toISOString() : null;
  return <BookingGate key={`${slug}|${startsAt}`} slug={slug} startsAt={startsAt} />;
}

export default function BookPage(props) {
  return (
    <div className="wrap pt-10">
      <Suspense fallback={<div className="skeleton h-96" />}><Content {...props} /></Suspense>
    </div>
  );
}
