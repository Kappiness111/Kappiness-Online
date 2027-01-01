"use client";
import BookingForm from "@/components/BookingForm";
import BookingStatus from "@/components/BookingStatus";
import Gate from "@/components/Gate";

export default function BookingGate({ slug, startsAt, id }) {
  return <Gate role="client">{(user) => (id ? <BookingStatus id={id} /> : <BookingForm slug={slug} initialTime={startsAt} user={user} />)}</Gate>;
}
