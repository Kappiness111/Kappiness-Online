import { Suspense } from "react";
import BookingGate from "@/components/BookingGate";

export const metadata = { title: "Your booking", robots: { index: false }, referrer: "no-referrer" };

async function Content({ params }) {
  const { id } = await params;
  return <BookingGate key={id} id={id} />;
}

export default function BookingPage({ params }) {
  return (
    <div className="wrap pt-10">
      <Suspense fallback={<div className="skeleton h-96" />}><Content params={params} /></Suspense>
    </div>
  );
}
