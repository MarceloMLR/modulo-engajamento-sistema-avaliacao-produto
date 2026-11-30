import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Session } from "@/server/auth/session";
import { getAvatarUrl, getInitials } from "./account-avatar-data";

/**
 * Signed-in person in the header: name and email next to a DiceBear avatar.
 * On small screens only the avatar shows; the text stays available to screen
 * readers and in the tooltip.
 */
export function AccountBadge({ session }: { session: Session }) {
  const fullName = `${session.firstName} ${session.lastName}`;

  return (
    <div
      className="flex min-w-0 items-center gap-3"
      title={`${fullName}\n${session.email}`}
    >
      <div className="sr-only min-w-0 text-right leading-tight sm:not-sr-only">
        <p className="truncate font-semibold text-sm">{fullName}</p>
        <p className="mt-0.5 max-w-[16rem] truncate text-muted-foreground text-xs">
          {session.email}
        </p>
      </div>
      <Avatar
        size="lg"
        className="ring-2 ring-primary/25 ring-offset-2 ring-offset-background"
      >
        <AvatarImage
          src={getAvatarUrl(session.accountId)}
          alt=""
          width={40}
          height={40}
        />
        <AvatarFallback className="bg-primary/10 font-semibold text-primary">
          {getInitials(session.firstName, session.lastName)}
        </AvatarFallback>
      </Avatar>
    </div>
  );
}
