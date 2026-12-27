"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Check, Pencil } from "lucide-react";
import {
  type Catalog,
  type Booking,
  editSchema,
  money,
  local,
} from "@/lib/model";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
  TableHead,
  TableCell,
} from "../ui/table";
import { api, CustomerFields, Field, notify, issue } from "../forms";
import { Pager } from "./console";
const statuses = editSchema.shape.status.options;
type Result = {
  rows: Booking[];
  total: number;
  pending: number;
  confirmed: number;
};
export function Reservations({ c }: { c: Catalog }) {
  const [page, set] = useState(1),
    [status, filter] = useState("All"),
    [editing, edit] = useState<Booking | null>();
  const client = useQueryClient();
  const { data, error, isFetching } = useQuery({
    queryKey: ["list", page, status],
    queryFn: () => api<Result>("list", { page, status }),
    refetchInterval: 30000,
  });
  async function refresh() {
    edit(undefined);
    set(1);
    await client.invalidateQueries({ queryKey: ["list"] });
    notify("Reservations updated");
  }
  return (
    <>
      <div className="grid grid-cols-3 gap-3 mb-8">
        {[
          ["Pending", data?.pending],
          ["Confirmed", data?.confirmed],
          ["Vehicles", c.vehicles.length],
        ].map(([label, n]) => (
          <Card
            key={label}
            className="gap-2 p-3 sm:p-6 text-base font-semibold border-t-4 border-ocean first:border-peach last:border-sky"
          >
            {label}
            <strong className="text-3xl">{n ?? "–"}</strong>
          </Card>
        ))}
      </div>
      <div className="flex justify-between gap-4 flex-wrap mb-5">
        <div className="flex flex-wrap gap-1">
          {["All", ...statuses].map((s) => (
            <Button
              key={s}
              size="sm"
              className="px-2 sm:px-3"
              variant={s === status ? "default" : "ghost"}
              onClick={() => {
                set(1);
                filter(s);
              }}
            >
              {s}
            </Button>
          ))}
        </div>
        <Button
          variant="secondary"
          disabled={!c.packages.length}
          onClick={() => edit(null)}
        >
          <Plus />
          New reservation
        </Button>
      </div>
      {error && <p role="alert">{error.message}</p>}
      <Table className="bg-background text-base">
        <TableHeader>
          <TableRow>
            {[
              "Guest",
              "Vehicle & package",
              "Pick-up (SL)",
              "Status",
              "Actions",
            ].map((t) => (
              <TableHead key={t}>{t}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data?.rows.map((b) => (
            <TableRow key={b.id}>
              <TableCell>
                {b.name}
                <br />
                <a href={"tel:" + b.phone}>{b.phone}</a>
              </TableCell>
              <TableCell>
                {b.car}
                <br />
                {b.offer.name} · {money(b.offer.price)}
              </TableCell>
              <TableCell>
                {b.date}
                <br />
                {b.time}
              </TableCell>
              <TableCell>
                <span
                  className={
                    b.status === "Pending"
                      ? "bg-cream px-2 py-1"
                      : "bg-muted px-2 py-1"
                  }
                >
                  {b.status}
                </span>
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="sm" onClick={() => edit(b)}>
                  <Pencil />
                  View
                </Button>
                {b.status === "Pending" && (
                  <Button
                    size="sm"
                    onClick={async () => {
                      try {
                        await api("edit", {
                          ...b,
                          status: "Confirmed",
                          revision: c.revision,
                        });
                        await refresh();
                      } catch (e) {
                        issue(e);
                      }
                    }}
                  >
                    <Check />
                    Approve
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!data?.rows.length && (
        <p className="p-8 bg-background text-center">
          {isFetching ? "Loading…" : "No reservations here yet."}
        </p>
      )}
      <Pager set={set} page={page} total={data?.total ?? 0} />
      <Dialog
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open) edit(undefined);
        }}
      >
        {editing !== undefined && (
          <DialogContent className="sm:max-w-xl">
            <BookingForm c={c} b={editing} refresh={refresh} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
function BookingForm({
  c,
  b,
  refresh,
}: {
  c: Catalog;
  b: Booking | null;
  refresh: () => Promise<void>;
}) {
  const [deleting, confirm] = useState(false);
  const f = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      ...b,
      revision: c.revision,
      version: b?.version ?? 0,
      status: b?.status ?? "Pending",
      packageId: b?.packageId ?? c.packages[0]?.id,
    },
  });
  const choices = Object.fromEntries(
    c.packages.map((p) => [
      p.id,
      c.vehicles.find((v) => v.id === p.vehicle)?.name +
        " · " +
        p.name +
        " · " +
        money(p.price),
    ]),
  );
  if (b)
    choices[b.packageId] =
      b.car + " · " + b.offer.name + " · " + money(b.offer.price) + " (booked)";
  return (
    <>
      <DialogTitle>{b ? "Reservation details" : "New reservation"}</DialogTitle>
      <DialogDescription className="break-all">
        {b
          ? b.id + " · Return " + local(b.end).replace("T", " ")
          : "Times are in Sri Lanka."}
      </DialogDescription>
      <FormProvider {...f}>
        <form
          className="grid gap-5"
          noValidate
          onSubmit={f.handleSubmit(async (data) => {
            try {
              await api("edit", data);
              await refresh();
            } catch (e) {
              f.setError("root", { message: issue(e) });
            }
          })}
        >
          <Field label="Status" name="status" choices={statuses} />
          <Field label="Package" name="packageId" choices={choices} />
          <div className="grid grid-cols-2 gap-5">
            <Field name="date" label="Date" type="date" />
            <Field name="time" label="Time" type="time" />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <CustomerFields />
          </div>
          <p role="alert" className="text-destructive">
            {f.formState.errors.root?.message}
          </p>
          <Button type="submit" disabled={f.formState.isSubmitting}>
            Save reservation
          </Button>
          {b && (
            <Button
              variant="destructive"
              type="button"
              onClick={async () => {
                if (!deleting) return confirm(true);
                try {
                  await api("delete", { id: b.id, version: b.version });
                  await refresh();
                } catch (e) {
                  issue(e);
                }
              }}
            >
              {deleting ? "Confirm permanent deletion" : "Delete reservation"}
            </Button>
          )}
        </form>
      </FormProvider>
    </>
  );
}
