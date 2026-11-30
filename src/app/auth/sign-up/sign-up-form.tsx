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
import { getSignUpErrorMessage } from "@/lib/sign-up-error-message";
import { type SignUpFormValues, signUpSchema } from "@/lib/validation/sign-up";
import { useTRPC } from "@/trpc/client";

type TextField = {
  name: FieldPath<SignUpFormValues>;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  placeholder: string;
};

const nameFields: TextField[] = [
  {
    name: "firstName",
    label: "Primeiro nome",
    type: "text",
    autoComplete: "given-name",
    placeholder: "João",
  },
  {
    name: "lastName",
    label: "Sobrenome",
    type: "text",
    autoComplete: "family-name",
    placeholder: "Silva",
  },
];

const credentialFields: TextField[] = [
  {
    name: "email",
    label: "E-mail de trabalho",
    type: "email",
    autoComplete: "email",
    placeholder: "joao@suaempresa.com.br",
  },
  {
    name: "password",
    label: "Senha",
    type: "password",
    autoComplete: "new-password",
    placeholder: "Mínimo 8 caracteres",
  },
  {
    name: "confirmPassword",
    label: "Confirmar senha",
    type: "password",
    autoComplete: "new-password",
    placeholder: "Repita a senha",
  },
];

const defaultValues: SignUpFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const inputClassName =
  "h-11 border-input bg-field px-3.5 text-[0.9375rem] placeholder:text-muted-foreground/70 md:text-[0.9375rem] dark:bg-field";

export function SignUpForm() {
  const router = useRouter();
  const trpc = useTRPC();

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues,
  });

  const signUp = useMutation(
    trpc["sign-up"].mutationOptions({
      onSuccess: () => router.push("/auth/sign-up/success"),
      onError: (error) => {
        const fieldErrors = error.data?.fieldErrors ?? {};
        for (const [name, messages] of Object.entries(fieldErrors)) {
          if (messages?.[0]) {
            form.setError(name as FieldPath<SignUpFormValues>, {
              message: messages[0],
            });
          }
        }
      },
    }),
  );

  const isSubmitting = signUp.isPending || signUp.isSuccess;
  const { errors } = form.formState;

  const renderField = (field: TextField) => {
    const error = errors[field.name];
    const inputProps = {
      id: field.name,
      autoComplete: field.autoComplete,
      placeholder: field.placeholder,
      "aria-invalid": !!error,
      disabled: isSubmitting,
      className: inputClassName,
      ...form.register(field.name),
    };

    return (
      <Field key={field.name} data-invalid={!!error} className="gap-1.5">
        <FieldLabel htmlFor={field.name} className="text-foreground">
          {field.label}
        </FieldLabel>
        {field.type === "password" ? (
          <PasswordInput {...inputProps} />
        ) : (
          <Input type={field.type} {...inputProps} />
        )}
        <FieldError errors={[error]} />
      </Field>
    );
  };

  return (
    <>
      <header className="mb-7">
        <h1 className="font-bold text-2xl tracking-[-0.02em]">
          Criar sua conta
        </h1>
        <p className="mt-1.5 text-muted-foreground text-sm">
          Comece a acompanhar as avaliações dos seus produtos.
        </p>
      </header>

      <form
        noValidate
        onSubmit={form.handleSubmit((formValues) => signUp.mutate(formValues))}
      >
        <FieldGroup className="gap-4">
          {signUp.error && (
            <Alert variant="destructive" className="border-destructive/30">
              <CircleAlert />
              <AlertTitle>Conta não criada</AlertTitle>
              <AlertDescription>
                {getSignUpErrorMessage(signUp.error)}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {nameFields.map(renderField)}
          </div>
          {credentialFields.map(renderField)}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-11 w-full font-semibold text-[0.9375rem] shadow-[0_8px_24px_-8px] shadow-primary/50 hover:bg-primary/90 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {isSubmitting && <LoaderCircle className="animate-spin" />}
            {isSubmitting ? "Criando conta…" : "Criar conta"}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-center text-muted-foreground text-sm">
        Já tem conta?{" "}
        <Link
          href="/auth/sign-in"
          className="rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Entrar
        </Link>
      </p>
    </>
  );
}
