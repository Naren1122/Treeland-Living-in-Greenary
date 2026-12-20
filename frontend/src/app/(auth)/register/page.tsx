import { PageContainer } from "@/components/layout/PageContainer";
import { RegisterForm } from "@/features/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <PageContainer size="centered">
      <RegisterForm />
    </PageContainer>
  );
}
