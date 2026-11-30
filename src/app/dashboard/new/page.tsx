import { ManualEntryForm } from "./manual-entry-form";

export default function NewCustomerPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Add customer</h1>
        <p className="text-sm text-zinc-600">Enter this when a job is done. The review request is scheduled automatically.</p>
      </div>
      <ManualEntryForm />
    </div>
  );
}
