import {
  type AccountRepository,
  EmailAlreadyInUseError,
  type NewAccount,
} from "./account-repository";

/** Test double that mimics the unique email constraint of the database. */
export function createInMemoryAccountRepository(): AccountRepository & {
  accounts: NewAccount[];
} {
  const accounts: NewAccount[] = [];
  return {
    accounts,
    async create(account) {
      if (accounts.some((existing) => existing.email === account.email)) {
        throw new EmailAlreadyInUseError();
      }
      accounts.push(account);
    },
  };
}
