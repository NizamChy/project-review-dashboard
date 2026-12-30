import Link from "next/link";
import { logOut } from "@/lib/api";

export function Header({ name }: { name: string }) {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 py-4">
      <Link href="/" className="mr-auto font-slab text-2xl font-semibold">
        Project Review
      </Link>
      <span className="hidden max-w-80 truncate sm:block">{name}</span>
      <button type="button" onClick={logOut} className="min-h-11 font-semibold underline underline-offset-4">
        Log out
      </button>
    </header>
  );
}
