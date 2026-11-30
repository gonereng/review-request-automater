import { CsvImporter } from "./csv-importer";

export default function ImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Import CSV</h1>
        <p className="text-sm text-zinc-600">
          Upload an export from your booking, POS or invoicing software. Needed: a <b>name</b> column and a <b>phone</b> and/or{" "}
          <b>email</b> column. Optional: <b>date</b>, <b>sms consent</b>, <b>id / invoice</b> (prevents double imports), <b>staff</b>,{" "}
          <b>service</b>.
        </p>
      </div>
      <CsvImporter />
    </div>
  );
}
