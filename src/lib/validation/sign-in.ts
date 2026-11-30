import { z } from "zod";
import { PASSWORD_MAX_BYTES } from "./sign-up";

const byteLength = (value: string) => new TextEncoder().encode(value).length;

/**
 * Shared between the sign-in form and the API, so both layers enforce the
 * same rules. The password only has to be present (and fit bcrypt's 72-byte
 * limit): minimum-length rules belong to sign-up, and repeating them here
 * would hint at which passwords cannot exist.
 */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe seu e-mail")
    .pipe(z.email("Informe um e-mail válido"))
    .transform((email) => email.toLowerCase()),
  password: z
    .string()
    .min(1, "Informe sua senha")
    .refine(
      (value) => byteLength(value) <= PASSWORD_MAX_BYTES,
      "A senha está muito longa",
    ),
});

export type SignInFormValues = z.input<typeof signInSchema>;
export type SignInInput = z.output<typeof signInSchema>;
