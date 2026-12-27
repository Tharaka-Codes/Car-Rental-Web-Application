"use client";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema } from "@/lib/model";
import { api, Field, issue } from "../forms";
import { Card } from "../ui/card";
import { Button } from "../ui/button";

export function PasswordSettings() {
  const form = useForm({ resolver: zodResolver(changePasswordSchema) });
  return (
    <Card className="max-w-lg gap-5 p-6">
      <h2 className="text-2xl">Change password</h2>
      <p className="text-base text-muted-foreground">
        Use a unique password with at least 15 characters. Changing it signs you
        out on every device.
      </p>
      <FormProvider {...form}>
        <form
          method="post"
          noValidate
          className="grid gap-5"
          onSubmit={form.handleSubmit(async (values) => {
            try {
              await api("change-password", values);
              location.replace("/admin?changed=1");
            } catch (error) {
              form.setError("root", { message: issue(error) });
            }
          })}
        >
          <Field
            name="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
          />
          <Field
            name="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
          />
          <Field
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
          />
          {form.formState.errors.root && (
            <p role="alert" className="text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Change password
          </Button>
        </form>
      </FormProvider>
    </Card>
  );
}
