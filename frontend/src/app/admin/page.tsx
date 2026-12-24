import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { AdminGuard } from "@/features/admin/AdminGuard";

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboard />
    </AdminGuard>
  );
}
