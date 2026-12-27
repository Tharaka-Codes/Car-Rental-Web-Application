"use client";
import { useId } from "react";
import { useFormContext } from "react-hook-form";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { NativeSelect, NativeSelectOption } from "./ui/native-select";
import { toast } from "./ui/toast";
import type { LucideIcon } from "lucide-react";
export async function api<T = unknown>(
  action: string,
  data: unknown,
): Promise<T> {
  const file = data instanceof File;
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: file ? {} : { "Content-Type": "application/json" },
    body: file ? data : JSON.stringify(data),
  });
  if (response.status === 401 && action !== "login") location.reload();
  const json = await response.json();
  if (!response.ok) throw Error(json.error || "Please try again.");
  return json;
}
export function notify(title: string, type = "success") {
  toast.add({ title, type });
}
export function issue(e: unknown) {
  const message = e instanceof Error ? e.message : "Please try again.";
  notify(message, "error");
  return message;
}
export type FieldProps = {
  name: string;
  label: string;
  choices?: readonly string[] | Record<string, string>;
  type?: string;
  icon?: LucideIcon;
  min?: string;
  autoComplete?: string;
};
export function Field({
  name,
  label,
  choices,
  type = "text",
  icon: Icon,
  min,
  autoComplete,
}: FieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const uid = useId();
  const error = errors[name]?.message;
  const props = {
    ...register(name, { valueAsNumber: type === "number" }),
    id: uid,
    "aria-describedby": error ? uid + "-error" : undefined,
    "aria-invalid": !!error,
  };
  return (
    <div className={"min-w-0 " + (Icon ? "flex gap-3 items-start" : "")}>
      {Icon && <Icon className="text-deep size-6 mt-1" strokeWidth={1.7} />}
      <div className="min-w-0 flex-1">
        <Label htmlFor={uid}>{label}</Label>
        {choices ? (
          <NativeSelect {...props}>
            {(Array.isArray(choices)
              ? choices.map((v) => [v, v])
              : Object.entries(choices)
            ).map(([v, l]) => (
              <NativeSelectOption key={v} value={v}>
                {l}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : type === "textarea" ? (
          <Textarea {...props} />
        ) : (
          <Input {...props} autoComplete={autoComplete} min={min} type={type} />
        )}
        {error && (
          <p
            className="text-destructive text-sm"
            id={uid + "-error"}
            role="alert"
          >
            {String(error)}
          </p>
        )}
      </div>
    </div>
  );
}
export function CustomerFields() {
  return (
    <>
      <Field name="name" label="Full name" />
      <Field name="phone" label="Phone number" type="tel" />
      <Field name="email" label="Email" type="email" />
      <Field name="pickup" label="Pick-up location" />
    </>
  );
}
