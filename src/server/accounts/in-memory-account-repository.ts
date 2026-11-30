import {
  type Account,
  type AccountRepository,
  EmailAlreadyInUseError,
  type NewAccount,
} from "./account-repository";

/** Test double that mimics the unique email constraint of the database. */
export function createInMemoryAccountRepository(
  initialAccounts: Account[] = [],
): AccountRepository & {
  accounts: NewAccount[];
} {
  const accounts: NewAccount[] = [...initialAccounts];
  return {
    accounts,
    async create(account) {
      if (accounts.some((existing) => existing.email === account.email)) {
        throw new EmailAlreadyInUseError();
      }
      accounts.push(account);
    },
    async findByEmail(email) {
      const account = accounts.find((existing) => existing.email === email);
      return account ? { ...account } : null;
    },
  };
}
