import { Suspense } from "react";
import { TableView } from "@/components/table/TableView";

export const metadata = { title: "Table — CipherPoker" };

async function Resolved({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return <TableView gameRef={ref} />;
}

export default function TablePage({ params }: PageProps<"/table/[ref]">) {
  return (
    <Suspense fallback={<main className="grid flex-1 place-items-center font-mono text-xs uppercase tracking-widest text-mist">Shuffling…</main>}>
      <Resolved params={params} />
    </Suspense>
  );
}
