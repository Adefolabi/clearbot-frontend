import type { Metadata } from "next";
import { AdminDashboard } from "@/components/screens/AdminDashboard";

export const metadata: Metadata = {
  title: "CLEARBOT — Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
