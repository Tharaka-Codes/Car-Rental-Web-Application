"use client";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CarFront,
  Fuel,
  Search,
  Settings2,
  Users,
} from "lucide-react";
import {
  type Catalog,
  local,
  money,
  options,
  requestSchema,
  searchSchema,
  when,
} from "@/lib/model";
import { Field, CustomerFields, api, issue, notify } from "./forms";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
type SearchInput = z.infer<typeof searchSchema>;
type Car = ReturnType<typeof options>[number];
const categories = searchSchema.shape.category.options;
// A slow mobile connection can show the server HTML before tap handlers attach.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function Fleet({
  catalog,
  home = false,
}: {
  catalog: Catalog;
  home?: boolean;
}) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [results, setResults] = useState<{
    query: SearchInput;
    busy: string[];
  }>();
  const [category, setCategory] = useState<SearchInput["category"]>("All");
  const [selected, select] = useState<Car>();
  const form = useForm<SearchInput>({
    resolver: zodResolver(searchSchema),
    defaultValues: { category: "All", date: "", time: "" },
  });
  const cars = options(catalog, results?.query, results?.busy)
    .map((v) => ({
      ...v,
      offers: v.offers.filter(
        (p) => category === "All" || category === p.category,
      ),
    }))
    .filter((v) => v.offers.length);
  async function search(query: SearchInput) {
    try {
      const data = await api<{ busy: string[]; revision: number }>(
        "availability",
        query,
      );
      if (data.revision !== catalog.revision)
        throw Error(
          "Packages changed. Refresh the page to see current prices.",
        );
      setCategory("All");
      setResults({ query, busy: data.busy });
      requestAnimationFrame(() =>
        document
          .getElementById("fleet")
          ?.scrollIntoView({ behavior: "smooth" }),
      );
    } catch (e) {
      form.setError("root", { message: issue(e) });
    }
  }
  return (
    <div className="wrap relative">
      <FormProvider {...form}>
        <form
          id="search"
          noValidate
          onSubmit={form.handleSubmit(search)}
          className={
            "lift scroll-mt-8 bg-background grid gap-5 p-6 md:grid-cols-4 md:items-center md:gap-0 lg:p-8 " +
            (home ? "-mt-5 md:-mt-[3.4vw]" : "mt-8")
          }
        >
          <Field
            icon={CarFront}
            label="Service type"
            name="category"
            choices={{
              All: "All services",
              Hire: "Hire · Weddings & events",
              Tour: "Tour · Trips",
            }}
          />
          <Field
            icon={CalendarDays}
            label="Pick-up date"
            name="date"
            type="date"
          />
          <Field icon={Clock3} label="Pick-up time" name="time" type="time" />
          <Button
            type="submit"
            disabled={!ready || form.formState.isSubmitting}
            className="h-14 gap-3 px-2 text-lg!"
          >
            <Search />
            {form.formState.isSubmitting ? "Checking…" : "Find vehicles"}
          </Button>
          {form.formState.errors.root && (
            <p className="col-span-full text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
        </form>
      </FormProvider>
      <section id="fleet" className="pt-14 md:pt-18">
        <div className="flex flex-wrap items-end justify-between gap-5 mb-8">
          <div>
            <p className="eyebrow mb-3">
              {results ? "Search results" : "Our fleet"}
            </p>
            <h2>{results ? "Available vehicles" : "Explore our vehicles"}</h2>
            {results && (
              <p className="mt-3">
                {results.query.category} · {results.query.date} at{" "}
                {results.query.time} (Sri Lanka)
              </p>
            )}
          </div>
          {results ? (
            <Button
              variant="outline"
              onClick={() => {
                setResults(undefined);
                form.reset();
              }}
            >
              Clear search
            </Button>
          ) : (
            <div className="flex gap-2">
              {categories.map((c) => (
                <Button
                  key={c}
                  disabled={!ready}
                  aria-pressed={category === c}
                  variant={category === c ? "default" : "outline"}
                  className="px-6"
                  onClick={() => setCategory(c)}
                >
                  {c}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((v, index) => (
            <Card key={v.id} className="gap-0 py-0 shadow-none ring-border">
              <button
                disabled={!ready}
                onClick={() => select(v)}
                className="relative aspect-[1.9] overflow-hidden"
                aria-label={"View " + v.name}
              >
                <Image
                  loading={!home && index === 0 ? "eager" : "lazy"}
                  src={v.image}
                  alt={v.name}
                  fill
                  sizes="(min-width:1024px) 32vw,(min-width:640px) 45vw,90vw"
                  className="object-cover motion-safe:transition-transform duration-500 hover:scale-105"
                />
                <span className="absolute left-4 top-4 bg-background px-3 py-1 font-bold">
                  {[...new Set(v.offers.map((p) => p.category))]
                    .sort()
                    .join(" & ")}
                </span>
              </button>
              <div className="p-5">
                <h3 className="text-2xl">{v.name}</h3>
                <div className="flex gap-4 text-muted-foreground my-4 flex-wrap [&_span]:flex [&_span]:gap-1.5 [&_svg]:size-4 [&_span]:items-center">
                  <span>
                    <Users />
                    {v.seats} seats
                  </span>
                  <span>
                    <Settings2 />
                    {v.transmission}
                  </span>
                  <span>
                    <Fuel />
                    {v.fuel}
                  </span>
                </div>
                <div className="border-t pt-4 flex items-center justify-between gap-2">
                  <p>
                    From
                    <br />
                    <strong className="text-lg">
                      {money(v.offers[0].price)}
                    </strong>
                  </p>
                  <Button
                    disabled={!ready}
                    onClick={() => select(v)}
                    variant="secondary"
                    className="px-4"
                  >
                    {ready ? "View packages" : "Loading packages…"}{" "}
                    <ArrowRight />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        {!cars.length && (
          <p className="bg-cream p-8">
            No vehicles match. Try another service or time.
          </p>
        )}
      </section>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) select(undefined);
        }}
      >
        {selected && (
          <DialogContent className="sm:max-w-xl">
            <Reservation
              car={selected}
              revision={catalog.revision}
              query={results?.query}
              done={() => {
                select(undefined);
                if (results) void search(results.query);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
function Reservation({
  car,
  revision,
  query,
  done,
}: {
  car: Car;
  revision: number;
  query?: SearchInput;
  done: () => void;
}) {
  const [ref, setRef] = useState("");
  const form = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      packageId: car.offers[0].id,
      revision,
      date: query?.date ?? "",
      time: query?.time ?? "",
    },
  });
  const [packageId, date, time] = useWatch({
    control: form.control,
    name: ["packageId", "date", "time"],
  });
  const p = car.offers.find((o) => o.id === packageId) ?? car.offers[0];
  const end = when(date, time) + p.hours * 3600000;
  return (
    <>
      <DialogTitle className="text-2xl! pr-6">
        {ref ? "Request received" : car.name}
      </DialogTitle>
      <DialogDescription>
        {ref
          ? "Your time is held while we review your request. We will contact you to confirm. Save this reference."
          : "All times are in Sri Lanka. No online payment needed."}
      </DialogDescription>
      {ref ? (
        <>
          <CheckCircle2 />
          <p className="font-bold break-all">{ref}</p>
          <Button onClick={done}>Done</Button>
        </>
      ) : (
        <FormProvider {...form}>
          <form
            noValidate
            className="grid gap-5"
            onSubmit={form.handleSubmit(async (data) => {
              try {
                const result = await api<{ id: string }>("reserve", data);
                setRef(result.id);
                notify("Reservation requested");
              } catch (e) {
                form.setError("root", { message: issue(e) });
              }
            })}
          >
            <Field
              name="packageId"
              label="Package"
              choices={Object.fromEntries(
                car.offers.map((o) => [
                  o.id,
                  o.name + " · " + o.hours + "h · " + money(o.price),
                ]),
              )}
            />
            <div className="bg-muted p-4">
              <strong className="text-lg">
                {money(p.price)} · {p.hours} hours
              </strong>
              <p>{p.details}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field name="date" label="Pick-up date" type="date" />
              <Field name="time" label="Pick-up time" type="time" />
            </div>
            {Number.isFinite(end) && (
              <p>Return by {local(end).replace("T", " at ")}</p>
            )}
            <div className="grid sm:grid-cols-2 gap-5">
              <CustomerFields />
            </div>
            <p role="alert" className="text-destructive">
              {form.formState.errors.root?.message}
            </p>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Request reservation <ArrowRight />
            </Button>
          </form>
        </FormProvider>
      )}
    </>
  );
}
