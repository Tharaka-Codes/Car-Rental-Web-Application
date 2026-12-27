"use client";
import { useState } from "react";
import {
  useQuery,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  CarFront,
  Images,
  LogOut,
  Settings,
  Tags,
  MessageCircleQuestion,
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";
import { type Catalog, login } from "@/lib/model";
import { Brand } from "../brand";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { api, issue, Field } from "../forms";
import { PasswordSettings } from "./password-settings";
import { Reservations } from "./reservations";
import { CatalogPanel } from "./editor";
const sections = {
  reservations: ["Reservations", CalendarDays],
  vehicles: ["Vehicles", CarFront],
  packages: ["Packages", Tags],
  gallery: ["Gallery", Images],
  faq: ["FAQ", MessageCircleQuestion],
  settings: ["Site settings", Settings],
  security: ["Security", LockKeyhole],
} as const;
export function Login({ name, changed }: { name: string; changed: boolean }) {
  const form = useForm({ resolver: zodResolver(login) });
  return (
    <main className="min-h-dvh bg-muted grid place-items-center p-5">
      <Card className="w-full max-w-sm p-8">
        <Brand name={name} />
        <h1 className="text-3xl">Admin sign in</h1>
        {changed && (
          <p role="status">Password changed. Sign in with your new password.</p>
        )}
        <FormProvider {...form}>
          <form
            method="post"
            noValidate
            className="grid gap-6"
            onSubmit={form.handleSubmit(async (values) => {
              try {
                await api("login", values);
                location.replace("/admin");
              } catch (e) {
                form.setError("password", { message: issue(e) });
              }
            })}
          >
            <Field
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
            />
            <Button disabled={form.formState.isSubmitting} type="submit">
              <LockKeyhole />
              Sign in
            </Button>
          </form>
        </FormProvider>
      </Card>
    </main>
  );
}
type Props = { initial: Catalog; version: string };
export function Admin(props: Props) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Console {...props} />
    </QueryClientProvider>
  );
}
function Console({ initial, version }: Props) {
  const [tab, setTab] = useState<keyof typeof sections>("reservations");
  const { data } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api<Catalog>("catalog", {}),
    initialData: initial,
  });
  return (
    <div className="min-h-dvh bg-muted lg:grid lg:grid-cols-[245px_minmax(0,1fr)]">
      <aside className="bg-background border-r p-5">
        <Brand name={data.settings.name} />
        <nav className="flex gap-2 overflow-auto lg:flex-col mt-5 lg:mt-12">
          {(Object.keys(sections) as (keyof typeof sections)[]).map((k) => {
            const [title, Icon] = sections[k];
            return (
              <Button
                key={k}
                variant={tab === k ? "default" : "ghost"}
                className="justify-start gap-3 px-4 h-12"
                onClick={() => setTab(k)}
              >
                <Icon />
                {title}
              </Button>
            );
          })}
        </nav>
      </aside>
      <div className="flex flex-col min-w-0">
        <header className="flex items-center justify-between gap-2 bg-background px-4 sm:px-8 py-5 border-b">
          <h1 className="text-xl sm:text-3xl">{sections[tab][0]}</h1>
          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              className="hidden sm:flex gap-2 items-center"
            >
              View site <ArrowUpRight size={18} />
            </a>
            <Button
              variant="outline"
              className="px-3"
              onClick={async () => {
                try {
                  await api("logout", {});
                  location.replace("/admin");
                } catch (e) {
                  issue(e);
                }
              }}
            >
              <LogOut />
              Sign out
            </Button>
          </div>
        </header>
        <main className="p-4 sm:p-8 flex-1">
          {tab === "security" ? (
            <PasswordSettings />
          ) : tab === "reservations" ? (
            <Reservations c={data} />
          ) : (
            <CatalogPanel key={tab} c={data} section={tab} />
          )}
        </main>
        <footer className="px-8 py-6 text-muted-foreground text-sm">
          {data.settings.name} · Admin v{version}
        </footer>
      </div>
    </div>
  );
}
