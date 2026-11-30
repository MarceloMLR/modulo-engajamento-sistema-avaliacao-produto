"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FieldPath, useForm } from "react-hook-form";
import { PasswordInput } from "@/components/form/password-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getSignInErrorMessage } from "@/lib/sign-in-error-message";
import { type SignInFormValues, signInSchema } from "@/lib/validation/sign-in";
import { useTRPC } from "@/trpc/client";

const defaultValues: SignInFormValues = {
  email: "",
  password: "",
};

const inputClassName =
  "h-11 border-input bg-field px-3.5 text-[0.9375rem] placeholder:text-muted-foreground/70 md:text-[0.9375rem] dark:bg-field";

export function SignInForm() {
  const router = useRouter();
  const trpc = useTRPC();

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues,
  });

  const signIn = useMutation(
    trpc["sign-in"].mutationOptions({
      onSuccess: () => {
        router.push("/");
        // Re-render Server Components so the header picks up the new session.
        router.refresh();
      },
      onError: (error) => {
        const fieldErrors = error.data?.fieldErrors ?? {};
        for (const [name, messages] of Object.entries(fieldErrors)) {
          if (messages?.[0]) {
            form.setError(name as FieldPath<SignInFormValues>, {
              message: messages[0],
            });
          }
        }
      },
    }),
  );

  const isSubmitting = signIn.isPending || signIn.isSuccess;
  const { errors } = form.formState;

  return (
    <>
      <header className="mb-7">
        <h1 className="font-bold text-2xl tracking-[-0.02em]">
          Entrar na sua conta
        </h1>
        <p className="mt-1.5 text-muted-foreground text-sm">
          Acompanhe o que os clientes dizem sobre seus produtos.
        </p>
      </header>

      <form
        noValidate
        onSubmit={form.handleSubmit((formValues) => signIn.mutate(formValues))}
      >
        <FieldGroup className="gap-4">
          {signIn.error && (
            <Alert variant="destructive" className="border-destructive/30">
              <CircleAlert />
              <AlertTitle>Não foi possível entrar</AlertTitle>
              <AlertDescription>
                {getSignInErrorMessage(signIn.error)}
              </AlertDescription>
            </Alert>
          )}

          <Field data-invalid={!!errors.email} className="gap-1.5">
            <FieldLabel htmlFor="email" className="text-foreground">
              E-mail
            </FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="joao@suaempresa.com.br"
              aria-invalid={!!errors.email}
              disabled={isSubmitting}
              className={inputClassName}
              {...form.register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>

          <Field data-invalid={!!errors.password} className="gap-1.5">
            <FieldLabel htmlFor="password" className="text-foreground">
              Senha
            </FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              aria-invalid={!!errors.password}
              disabled={isSubmitting}
              className={inputClassName}
              {...form.register("password")}
            />
            <FieldError errors={[errors.password]} />
          </Field>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-11 w-full font-semibold text-[0.9375rem] shadow-[0_8px_24px_-8px] shadow-primary/50 hover:bg-primary/90 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {isSubmitting && <LoaderCircle className="animate-spin" />}
            {isSubmitting ? "Entrando…" : "Entrar"}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-center text-muted-foreground text-sm">
        Ainda não tem conta?{" "}
        <Link
          href="/auth/sign-up"
          className="rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Criar conta
        </Link>
      </p>
    </>
  );
}
