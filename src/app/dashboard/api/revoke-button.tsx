"use client";

export function RevokeButton({ name }: { name: string }) {
  return (
    <button
      onClick={(e) => {
        if (!window.confirm(`Revoke “${name}”? Anything using this key stops working right away.`)) e.preventDefault();
      }}
      className="rounded-md border border-neutral-300 px-3 py-1 text-xs text-red-700 hover:bg-red-50"
    >
      Revoke
    </button>
  );
}
