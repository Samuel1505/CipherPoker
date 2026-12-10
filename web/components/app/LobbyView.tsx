"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAccount } from "wagmi";
import { isAddress, type Address } from "viem";
import { RefreshCw, Plus, Search } from "lucide-react";
import { Backdrop } from "./Backdrop";
import { NetworkGate, Notice } from "./NetworkGate";
import { TxNote } from "./TxNote";
import { useTx } from "@/hooks/useTx";
import { useNow } from "@/hooks/useNow";
import { useTables, type TableInfo } from "@/hooks/useTables";
import { tableFactoryAbi } from "@/lib/abi/factory";
import { FACTORY_ADDRESS, OPEN_TABLE_TTL_SECONDS, TableState, explorerAddress } from "@/lib/contracts";
import { ZERO_ADDRESS, formatAge, sameAddr, shortAddr } from "@/lib/format";

const STATE_STYLE: Record<TableState, string> = {
  [TableState.Open]: "border-amber/60 text-amber-soft",
  [TableState.Ready]: "border-felt-2 text-[#7fd1a6]",
  [TableState.Cancelled]: "border-white/15 text-mist",
  [TableState.Expired]: "border-white/15 text-mist",
};

function CreateTable({ onDone }: { onDone: () => void }) {
  const { address } = useAccount();
  const [invitee, setInvitee] = useState("");
  const tx = useTx();
  const trimmed = invitee.trim();
  const invalid = trimmed !== "" && (!isAddress(trimmed) || sameAddr(trimmed, address));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (invalid) return;
    try {
      await tx.send({
        address: FACTORY_ADDRESS,
        abi: tableFactoryAbi,
        functionName: "createTable",
        args: [(trimmed || ZERO_ADDRESS) as Address],
      });
      setInvitee("");
      onDone();
    } catch {
      /* surfaced through tx.error */
    }
  }

  return (
    <form onSubmit={submit} className="rounded-sm border border-white/10 bg-ink/75 p-5 backdrop-blur">
      <h2 className="display text-3xl font-bold">Create a table</h2>
      <label htmlFor="invitee" className="mt-4 block font-mono text-[11px] uppercase tracking-[0.2em] text-mist">
        Invite a specific player (optional)
      </label>
      <input
        id="invitee"
        value={invitee}
        onChange={(e) => setInvitee(e.target.value)}
        placeholder="0x… leave empty to open the table to anyone"
        spellCheck={false}
        aria-invalid={invalid}
        className="mt-2 h-11 w-full rounded-sm border border-white/15 bg-ink px-3 font-mono text-sm text-cream placeholder:text-mist/60 focus:border-amber"
      />
      {invalid ? (
        <p role="alert" className="mt-1 text-xs text-rust">
          {sameAddr(trimmed, address) ? "You cannot invite yourself." : "Not a valid address."}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={invalid || tx.busy}
        className="mt-4 inline-flex h-11 items-center gap-2 rounded-sm bg-amber px-6 font-display text-base font-bold uppercase tracking-wider text-ink transition hover:bg-amber-soft disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {tx.busy ? "Creating…" : "Create table"}
      </button>
      <TxNote tx={tx} />
    </form>
  );
}

function OpenById() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [err, setErr] = useState<string>();
  function go(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (/^\d+$/.test(v) && BigInt(v) > 0n) return router.push(`/table/${v}`);
    if (isAddress(v)) return router.push(`/table/${v}`);
    setErr("Enter a table id (e.g. 3) or a game contract address.");
  }
  return (
    <form onSubmit={go} className="rounded-sm border border-white/10 bg-ink/75 p-5 backdrop-blur">
      <h2 className="display text-3xl font-bold">Open a table</h2>
      <label htmlFor="open-id" className="mt-4 block font-mono text-[11px] uppercase tracking-[0.2em] text-mist">
        Table id or game address
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="open-id"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setErr(undefined);
          }}
          spellCheck={false}
          placeholder="3  or  0x…"
          className="h-11 min-w-0 flex-1 rounded-sm border border-white/15 bg-ink px-3 font-mono text-sm text-cream placeholder:text-mist/60 focus:border-amber"
        />
        <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-sm border border-cream/30 px-4 font-display text-base font-semibold uppercase tracking-wider transition hover:border-amber hover:text-amber-soft">
          <Search className="h-4 w-4" aria-hidden="true" />
          Open
        </button>
      </div>
      {err ? <p role="alert" className="mt-1 text-xs text-rust">{err}</p> : null}
    </form>
  );
}

function TableRow({ t, now, me, onChanged }: { t: TableInfo; now: number; me?: Address; onChanged: () => void }) {
  const tx = useTx();
  const age = now ? now - t.createdAt : 0;
  const isCreator = sameAddr(me, t.creator);
  const canJoin = t.state === TableState.Open && !isCreator && (sameAddr(t.invitedPlayer, ZERO_ADDRESS) || sameAddr(t.invitedPlayer, me));
  const expirable = t.state === TableState.Open && now > 0 && age >= OPEN_TABLE_TTL_SECONDS;
  const isPlayer = t.state === TableState.Ready && (isCreator || sameAddr(me, t.opponent));

  async function act(fn: "joinTable" | "cancelTable" | "expireTable") {
    try {
      await tx.send({ address: FACTORY_ADDRESS, abi: tableFactoryAbi, functionName: fn, args: [t.id] });
      onChanged();
    } catch {
      /* shown via TxNote */
    }
  }

  const btn = "h-9 rounded-sm px-4 font-display text-sm font-bold uppercase tracking-wider transition disabled:opacity-50";
  return (
    <li className="grid gap-3 rounded-sm border border-white/10 bg-ink/75 p-4 backdrop-blur sm:grid-cols-[auto_1fr_auto] sm:items-center">
      <div className="flex items-center gap-3">
        <span className="font-display text-3xl font-bold text-amber">#{t.id.toString()}</span>
        <span className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${STATE_STYLE[t.state]}`}>{TableState[t.state]}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-xs text-mist sm:grid-cols-4">
        <div><dt className="text-[10px] uppercase tracking-widest text-brass">Creator</dt><dd className="text-cream">{shortAddr(t.creator)}{isCreator ? " (you)" : ""}</dd></div>
        <div><dt className="text-[10px] uppercase tracking-widest text-brass">Invitee</dt><dd className="text-cream">{sameAddr(t.invitedPlayer, ZERO_ADDRESS) ? "anyone" : shortAddr(t.invitedPlayer)}</dd></div>
        <div><dt className="text-[10px] uppercase tracking-widest text-brass">Opponent</dt><dd className="text-cream">{sameAddr(t.opponent, ZERO_ADDRESS) ? "—" : shortAddr(t.opponent)}</dd></div>
        <div><dt className="text-[10px] uppercase tracking-widest text-brass">Age</dt><dd className="text-cream">{now ? formatAge(age) : "…"}</dd></div>
      </dl>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {canJoin ? <button className={`${btn} bg-amber text-ink hover:bg-amber-soft`} disabled={tx.busy} onClick={() => act("joinTable")}>{tx.busy ? "Joining…" : "Join"}</button> : null}
        {t.state === TableState.Open && isCreator ? <button className={`${btn} border border-cream/30 hover:border-rust hover:text-rust`} disabled={tx.busy} onClick={() => act("cancelTable")}>Cancel</button> : null}
        {expirable ? <button className={`${btn} border border-cream/30 hover:border-amber`} disabled={tx.busy} onClick={() => act("expireTable")}>Expire</button> : null}
        {t.state === TableState.Ready ? (
          <Link href={`/table/${t.id.toString()}`} className={`${btn} inline-flex items-center ${isPlayer ? "bg-amber text-ink hover:bg-amber-soft" : "border border-cream/30 hover:border-amber"}`}>
            {isPlayer ? "Go to table" : "Watch"}
          </Link>
        ) : null}
      </div>
      {tx.status !== "idle" ? <div className="sm:col-span-3"><TxNote tx={tx} /></div> : null}
    </li>
  );
}

export function LobbyView() {
  const { address } = useAccount();
  const now = useNow(5000);
  const { tables, isLoading, error, refetch } = useTables();

  return (
    <main className="relative isolate flex-1">
      <Backdrop position="50% 55%" dim={0.7} />
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-brass">Sepolia · factory v5</p>
        <h1 className="display mt-3 text-5xl font-bold sm:text-6xl">The <span className="text-amber">lobby</span></h1>
        <p className="mt-3 max-w-xl text-sm text-cream/70">
          Open a table, or take a seat at one. Contract:{" "}
          <a className="font-mono text-amber underline-offset-2 hover:underline" href={explorerAddress(FACTORY_ADDRESS)} target="_blank" rel="noreferrer">{shortAddr(FACTORY_ADDRESS)}</a>. Test tokens only, no wagering.
        </p>

        <div className="mt-8"><NetworkGate>
          <div className="grid gap-4 md:grid-cols-2">
            <CreateTable onDone={refetch} />
            <OpenById />
          </div>
        </NetworkGate></div>

        <div className="mt-12 flex items-center justify-between">
          <h2 className="display text-3xl font-bold">Tables</h2>
          <button type="button" onClick={refetch} className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-mist hover:text-amber-soft">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {error ? <Notice tone="error">Could not load tables: {error.message.split("\n")[0]}</Notice> : null}
          {isLoading ? <Notice>Reading the factory…</Notice> : null}
          {!isLoading && !error && tables.length === 0 ? <Notice>No tables yet. Create the first one.</Notice> : null}
          <ul className="space-y-3">
            {tables.map((t) => <TableRow key={t.id.toString()} t={t} now={now} me={address} onChanged={refetch} />)}
          </ul>
        </div>
      </div>
    </main>
  );
}
