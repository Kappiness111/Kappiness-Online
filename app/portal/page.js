import Portal from "@/components/Portal";

export const metadata = { title: "Your day", robots: { index: false } };

export default function Page() {
  return <div className="wrap pt-10"><Portal /></div>;
}
