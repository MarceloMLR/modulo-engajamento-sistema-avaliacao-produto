export type NewAccount = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  active: boolean;
};

/** A stored account, including the fields needed to check credentials. */
export type Account = NewAccount;

export interface AccountRepository {
  /** Persists a new account. Throws `EmailAlreadyInUseError` when the email is taken. */
  create(account: NewAccount): Promise<void>;
  /** Finds an account by its (already lowercased) email, or `null` when there is none. */
  findByEmail(email: string): Promise<Account | null>;
}

export class EmailAlreadyInUseError extends Error {
  constructor() {
    super("Email is already in use");
    this.name = "EmailAlreadyInUseError";
  }
}
