"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getDisplayName } from "@/lib/feedback-avatar";
import { getProductFeedbackErrorMessage } from "@/lib/product-feedback-error-message";
import { cn } from "@/lib/utils";
import {
  COMMENT_MAX_LENGTH,
  commentLength,
  type ProductFeedbackFormValues,
  productFeedbackSchema,
} from "@/lib/validation/product-feedback";
import { useTRPC } from "@/trpc/client";
import { AuthorAvatar } from "./author-avatar";
import { StarRatingInput } from "./star-rating-input";

type ProductFeedbackFormProps = {
  productId: string;
  /** Signed-in person; only public fields (never the email). */
  author: { id: string; firstName: string; lastName: string };
};

const FIELDS = ["score", "comment"] as const;

export function ProductFeedbackForm({
  productId,
  author,
}: ProductFeedbackFormProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const [isRefreshing, startTransition] = useTransition();

  const defaultValues: ProductFeedbackFormValues = {
    productId,
    score: 0,
    comment: "",
  };

  const form = useForm<ProductFeedbackFormValues>({
    resolver: zodResolver(productFeedbackSchema),
    mode: "onTouched",
    defaultValues,
  });

  const publish = useMutation(
    trpc["product-feedbacks"].mutationOptions({
      onSuccess: () => {
        form.reset(defaultValues);
        // Re-render the server components so the new review shows up in the list.
        startTransition(() => router.refresh());
      },
      onError: (error) => {
        const fieldErrors = error.data?.fieldErrors ?? {};
        for (const name of FIELDS) {
          const message = fieldErrors[name]?.[0];
          if (message) form.setError(name, { message });
        }
      },
    }),
  );

  const comment = useWatch({ control: form.control, name: "comment" });
  const length = commentLength(comment ?? "");
  const { errors, isDirty } = form.formState;
  const isSubmitting = publish.isPending || isRefreshing;
  const showSuccess = publish.isSuccess && !isRefreshing && !isDirty;
  const serverError = publish.error
    ? getProductFeedbackErrorMessage(publish.error)
    : null;

  return (
    <section
      aria-labelledby="feedback-form-title"
      className="rounded-2xl border border-border bg-card p-5 sm:p-7"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="feedback-form-title"
          className="font-bold text-xl tracking-[-0.01em]"
        >
          Avaliar este produto
        </h2>
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          <AuthorAvatar author={author} size="sm" />
          Publicando como{" "}
          <span className="font-medium text-foreground">
            {getDisplayName(author.firstName, author.lastName)}
          </span>
        </p>
      </header>

      <form
        noValidate
        className="mt-6"
        onSubmit={form.handleSubmit((values) => {
          publish.reset();
          publish.mutate(values);
        })}
      >
        <FieldGroup className="gap-5">
          {serverError && (
            <Alert variant="destructive" className="border-destructive/30">
              <CircleAlert />
              <AlertTitle>{serverError.title}</AlertTitle>
              <AlertDescription>
                {serverError.description}
                {serverError.requiresSignIn && (
                  <>
                    {" "}
                    <Link href="/auth/sign-in">Entrar</Link>
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          <Controller
            control={form.control}
            name="score"
            render={({ field, fieldState }) => (
              <FieldSet data-invalid={!!fieldState.error} className="gap-1.5">
                <FieldLegend variant="label" className="mb-0 text-foreground">
                  Sua nota
                </FieldLegend>
                <StarRatingInput
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={isSubmitting}
                  invalid={!!fieldState.error}
                  describedBy={fieldState.error ? "score-error" : undefined}
                />
                <FieldError id="score-error" errors={[fieldState.error]} />
              </FieldSet>
            )}
          />

          <Field data-invalid={!!errors.comment} className="gap-1.5">
            <FieldLabel htmlFor="comment" className="text-foreground">
              Comentário
            </FieldLabel>
            <Textarea
              id="comment"
              rows={4}
              placeholder="O que você gostou ou não gostou? Como foi usar o produto?"
              aria-invalid={!!errors.comment}
              aria-describedby="comment-hint"
              disabled={isSubmitting}
              className="max-h-80 min-h-28 border-input bg-field px-3.5 py-2.5 text-[0.9375rem] leading-relaxed placeholder:text-muted-foreground/70 md:text-[0.9375rem] dark:bg-field"
              {...form.register("comment")}
            />
            <div className="flex items-start justify-between gap-3">
              <FieldError errors={[errors.comment]} />
              <p
                id="comment-hint"
                className={cn(
                  "ml-auto shrink-0 text-xs tabular-nums",
                  length > COMMENT_MAX_LENGTH
                    ? "font-medium text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {length}/{COMMENT_MAX_LENGTH}
                <span className="sr-only"> caracteres</span>
              </p>
            </div>
          </Field>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 px-6 font-semibold text-[0.9375rem] shadow-[0_8px_24px_-8px] shadow-primary/50 hover:bg-primary/90 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {isSubmitting && <LoaderCircle className="animate-spin" />}
              {isSubmitting ? "Publicando…" : "Publicar avaliação"}
            </Button>
            <p
              aria-live="polite"
              className="flex items-center gap-1.5 text-primary text-sm"
            >
              {showSuccess && (
                <>
                  <CircleCheck className="size-4" />
                  Avaliação publicada. Ela já aparece na lista.
                </>
              )}
            </p>
          </div>
        </FieldGroup>
      </form>
    </section>
  );
}
