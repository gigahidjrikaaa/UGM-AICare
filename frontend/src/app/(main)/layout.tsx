import AppLayout from "@/components/layout/AppLayout";
import ToastProvider from "@/components/layout/ToastProvider";
import { ProactiveMessagesProvider } from "@/contexts/ProactiveMessagesContext";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ProactiveMessagesProvider>
        <AppLayout>{children}</AppLayout>
      </ProactiveMessagesProvider>
    </ToastProvider>
  );
}