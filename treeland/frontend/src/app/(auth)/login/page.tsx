import { PageContainer } from "@/components/layout/PageContainer";
import { LoginForm } from "@/features/auth/LoginForm";

export default function LoginPage() {
  return (
    <PageContainer size="centered">
      <LoginForm />
    </PageContainer>
  );
}
