type ApiError = {
  data?: { code?: string } | null;
};

/** Maps an API error to a user-facing message (pt-BR) that says what to do next. */
export function getSignUpErrorMessage(error: ApiError): string {
  switch (error.data?.code) {
    case "BAD_REQUEST":
      return "Alguns campos estão inválidos. Corrija os campos marcados e tente de novo.";
    case "CONFLICT":
      return "Este e-mail já tem uma conta. Use outro e-mail.";
    default:
      return "A conta não foi criada por uma falha no servidor. Tente de novo em alguns minutos.";
  }
}
