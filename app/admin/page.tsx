import { authenticated } from "@/lib/security";
import { read } from "@/lib/store";
import { Admin, Login } from "@/components/admin/console";
import { version } from "@/package.json";
export const metadata = {
  title: "Rental admin",
  robots: { index: false, follow: false },
};
export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (await authenticated()) ? (
    <Admin initial={await read()} version={version} />
  ) : (
    <Login
      changed={(await searchParams).changed === "1"}
      name={(await read()).settings.name}
    />
  );
}
