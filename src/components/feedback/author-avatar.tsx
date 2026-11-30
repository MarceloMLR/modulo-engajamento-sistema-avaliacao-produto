import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarUrl, getInitials } from "@/lib/feedback-avatar";

type AuthorAvatarProps = {
  author: { id: string; firstName: string; lastName: string };
  size?: "default" | "sm" | "lg";
  className?: string;
};

/** DiceBear avatar seeded by the account id, with the initials as fallback. */
export function AuthorAvatar({
  author,
  size = "lg",
  className,
}: AuthorAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      {/* Decorative: the author's name is always rendered next to it. */}
      <AvatarImage src={getAvatarUrl(author.id)} alt="" />
      <AvatarFallback className="bg-primary/10 font-semibold text-primary text-xs">
        {getInitials(author.firstName, author.lastName)}
      </AvatarFallback>
    </Avatar>
  );
}
