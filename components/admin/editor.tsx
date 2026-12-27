"use client";
import { useState } from "react";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil } from "lucide-react";
import { type Catalog, schemas, money } from "@/lib/model";
import { api, Field, type FieldProps, issue, notify } from "../forms";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card } from "../ui/card";
import { Dialog, DialogTitle, DialogContent } from "../ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Pager } from "./pager";
type Section = keyof typeof schemas;
type RecordData = Record<string, string | number>;
const names = {
  vehicles: "vehicle",
  packages: "package",
  gallery: "photo",
  faq: "question",
  settings: "site settings",
};
function fields(c: Catalog): Record<Section, FieldProps[]> {
  return {
    settings: [
      { name: "name", label: "Business name" },
      { name: "area", label: "Service area" },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "email", label: "Email", type: "email" },
      { name: "headline", label: "Home headline" },
      { name: "intro", label: "Introduction", type: "textarea" },
      { name: "about", label: "About us", type: "textarea" },
    ],
    vehicles: [
      { name: "name", label: "Vehicle name" },
      { name: "seats", label: "Seats", type: "number" },
      {
        name: "transmission",
        label: "Transmission",
        choices: schemas.vehicles.shape.transmission.options,
      },
      {
        name: "fuel",
        label: "Fuel",
        choices: schemas.vehicles.shape.fuel.options,
      },
      {
        name: "visibility",
        label: "Visibility",
        choices: ["Listed", "Hidden"],
      },
    ],
    packages: [
      {
        name: "vehicle",
        label: "Vehicle",
        choices: Object.fromEntries(c.vehicles.map((v) => [v.id, v.name])),
      },
      { name: "name", label: "Package name" },
      { name: "category", label: "Service", choices: ["Hire", "Tour"] },
      { name: "price", label: "Price (LKR)", type: "number" },
      { name: "hours", label: "Duration (hours)", type: "number" },
      { name: "details", label: "What is included?", type: "textarea" },
    ],
    gallery: [
      { name: "caption", label: "Image description for screen readers" },
    ],
    faq: [
      { name: "question", label: "Question" },
      { name: "answer", label: "Answer", type: "textarea" },
    ],
  };
}
type Props = { c: Catalog; section: Section };
export function CatalogPanel({ c, section }: Props) {
  const [page, set] = useState(1),
    [item, select] = useState<RecordData>();
  if (section === "settings")
    return (
      <Card className="p-6 max-w-2xl">
        <Editor
          key={c.revision}
          section={section}
          c={c}
          item={c.settings}
          close={() => {}}
        />
      </Card>
    );
  const list = c[section];
  return (
    <>
      <div className="flex flex-wrap justify-between gap-3 items-center mb-4">
        <p>
          {section === "vehicles"
            ? "Add a package to make a listed vehicle bookable."
            : section === "packages"
              ? "Each package sets a fixed price and duration."
              : "Published on your website"}
        </p>
        <Button
          variant="secondary"
          disabled={section === "packages" && !c.vehicles.length}
          onClick={() => select({ id: crypto.randomUUID() })}
        >
          <Plus />
          Add {names[section]}
        </Button>
      </div>
      <Table className="bg-background text-base">
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Details</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.slice((page - 1) * 8, page * 8).map((v) => (
            <TableRow key={v.id}>
              <TableCell className="whitespace-normal max-w-sm">
                <div className="flex gap-3 items-center">
                  {"image" in v && (
                    <Image
                      src={v.image}
                      width={100}
                      height={55}
                      className="object-cover h-14"
                      alt=""
                    />
                  )}
                  {"name" in v
                    ? v.name
                    : "question" in v
                      ? v.question
                      : v.caption}
                </div>
              </TableCell>
              <TableCell className="max-w-xs truncate">
                {"price" in v
                  ? [
                      c.vehicles.find((car) => car.id === v.vehicle)?.name,
                      v.category,
                      v.hours + "h",
                      money(v.price),
                    ].join(" · ")
                  : "seats" in v
                    ? v.seats + " seats · " + v.visibility
                    : "answer" in v
                      ? v.answer
                      : "Published"}
              </TableCell>
              <TableCell>
                <Button size="sm" variant="outline" onClick={() => select(v)}>
                  <Pencil />
                  Edit
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} set={set} total={list.length} />
      <Dialog
        open={!!item}
        onOpenChange={(open) => {
          if (!open) select(undefined);
        }}
      >
        {item && (
          <DialogContent>
            <DialogTitle>
              {list.some((v) => v.id === item.id) ? "Edit" : "Add"}{" "}
              {names[section]}
            </DialogTitle>
            <Editor
              c={c}
              section={section}
              item={item}
              close={() => {
                select(undefined);
                set(1);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
const photoSchema = z
  .file()
  .max(5000000)
  .mime(["image/jpeg", "image/png", "image/webp"]);
function Editor({
  c,
  section,
  item,
  close,
}: Props & { item: RecordData; close: () => void }) {
  const [deleting, confirm] = useState(false),
    [uploading, setUploading] = useState(false);
  const client = useQueryClient();
  const schema: z.ZodType<RecordData, RecordData> = schemas[section];
  const f = useForm<RecordData>({
    resolver: zodResolver(schema),
    defaultValues: item,
  });
  const photo = section === "settings" ? "hero" : "image";
  const src = useWatch({ control: f.control, name: photo });
  const list = section === "settings" ? [] : c[section];
  const exists = list.some((v) => v.id === item.id);
  async function save(data?: RecordData) {
    const next =
      section === "settings"
        ? data
        : !data
          ? list.filter((v) => v.id !== item.id)
          : exists
            ? list.map((v) => (v.id === item.id ? data : v))
            : section === "gallery"
              ? [data, ...list]
              : [...list, data];
    try {
      await api("save", { ...c, [section]: next });
      await client.invalidateQueries({ queryKey: ["catalog"] });
      notify(data ? "Changes saved" : "Deleted");
      close();
    } catch (e) {
      f.setError("root", { message: issue(e) });
    }
  }
  return (
    <FormProvider {...f}>
      <form noValidate className="grid gap-5" onSubmit={f.handleSubmit(save)}>
        {fields(c)[section].map((field) => (
          <Field key={field.name} {...field} />
        ))}
        {["settings", "vehicles", "gallery"].includes(section) && (
          <div className="grid gap-2">
            <Label htmlFor="photo">
              {photo === "hero" ? "Home banner (wide)" : "Photo"} · JPG, PNG or
              WebP up to 5 MB
            </Label>
            {src && (
              <Image alt="Preview" src={String(src)} width={320} height={180} />
            )}
            <Input
              type="file"
              {...f.register("upload")}
              id="photo"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (!photoSchema.safeParse(file).success) {
                  event.target.value = "";
                  f.setError(photo, {
                    message: "Select a supported image under 5 MB.",
                  });
                  return;
                }
                setUploading(true);
                try {
                  const result = await api<{ image: string }>("upload", file);
                  f.setValue(photo, result.image, { shouldValidate: true });
                } catch (e) {
                  f.setError(photo, { message: issue(e) });
                } finally {
                  setUploading(false);
                }
              }}
            />
            <p className="text-destructive">
              {f.formState.errors[photo]?.message}
            </p>
          </div>
        )}
        <p role="alert" className="text-destructive">
          {f.formState.errors.root?.message}
        </p>
        <Button type="submit" disabled={uploading || f.formState.isSubmitting}>
          {uploading ? "Uploading…" : "Save changes"}
        </Button>
        {exists && (
          <Button
            type="button"
            variant="destructive"
            onClick={() => (deleting ? save() : confirm(true))}
          >
            {deleting
              ? "Confirm permanent deletion"
              : "Delete " + names[section]}
          </Button>
        )}
      </form>
    </FormProvider>
  );
}
