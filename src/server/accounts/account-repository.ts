export type NewAccount = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  active: boolean;
};

export interface AccountRepository {
  /** Persists a new account. Throws `EmailAlreadyInUseError` when the email is taken. */
  create(account: NewAccount): Promise<void>;
}

export class EmailAlreadyInUseError extends Error {
  constructor() {
    super("Email is already in use");
    this.name = "EmailAlreadyInUseError";
  }
}
