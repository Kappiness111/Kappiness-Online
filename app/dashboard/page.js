import Dashboard from "@/components/Dashboard";

export const metadata = { title: "Your sessions", robots: { index: false } };

export default function Page() {
  return <div className="wrap pt-10"><Dashboard /></div>;
}
