import { AppBar } from "@/components/app-bar";

export default function AppsLayout({ children }: LayoutProps<"/apps">) {
  return (
    <>
      <AppBar />
      {children}
    </>
  );
}
