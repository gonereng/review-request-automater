import Link from "next/link";
import { Icon } from "@/app/dashboard/_components/icon";

/** Same mark as the dashboard sidebar. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`} aria-label="Review Requests home">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-white shadow-[0_0_24px_-4px_rgb(230_98_57/0.8)]">
        <Icon name="star" className="size-[18px]" />
      </span>
      <span className="text-[17px] font-semibold tracking-tight text-white">Review Requests</span>
    </Link>
  );
}
