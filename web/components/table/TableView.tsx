"use client";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import type { Address, Hex } from "viem";
import { ArrowLeft } from "lucide-react";
import { Backdrop } from "@/components/app/Backdrop";
import { NetworkGate, Notice } from "@/components/app/NetworkGate";
import { TxNote } from "@/components/app/TxNote";
import { useTx } from "@/hooks/useTx";
import { tableFactoryAbi } from "@/lib/abi/factory";
import { useNow } from "@/hooks/useNow";
import { useGame } from "@/hooks/useGame";
import { useResolvedGame } from "@/hooks/useResolvedGame";
import type { TableInfo } from "@/hooks/useTables";
import { useDeal } from "@/hooks/useDeal";
import { useMyCards } from "@/hooks/useMyCards";
import { useShowdown } from "@/hooks/useShowdown";
import { useGameWrite } from "@/hooks/useGameWrite";
import { describeError } from "@/lib/errors";
import { FACTORY_ADDRESS, Phase, TableState, explorerAddress, explorerTx } from "@/lib/contracts";
import { ZERO_ADDRESS, sameAddr, shortAddr } from "@/lib/format";
import { FeltTable } from "./FeltTable";
import { PhaseBar } from "./PhaseBar";
import { Seat, type SeatResult } from "./Seat";
import { ActionPanel } from "./ActionPanel";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex-1">
      <Backdrop position="50% 70%" dim={0.62} />
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <Link href="/lobby" className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-mist hover:text-amber-soft">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Lobby
        </Link>
        {children}
      </div>
    </main>
  );
}

export function TableView({ gameRef }: { gameRef: string }) {
  const resolved = useResolvedGame(gameRef);

  if (resolved.kind === "loading") return <Shell><Notice>Looking up table…</Notice></Shell>;
  if (resolved.kind === "invalid") return <Shell><Notice tone="error">“{gameRef}” is not a table id or game address.</Notice></Shell>;
  if (resolved.kind === "error") return <Shell><Notice tone="error">Could not load table: {resolved.message}</Notice></Shell>;
  if (resolved.kind === "table-not-ready") {
    const t = resolved.table;
    return (
      <Shell>
        <h1 className="display text-5xl font-bold">Table #{t.id.toString()}</h1>
        <Notice>
          {t.state === TableState.Open ? "Waiting for an opponent to join. The game contract is created when they do." : `This table is ${TableState[t.state].toLowerCase()}; no game was created.`}
        </Notice>
        {t.state === TableState.Open ? <JoinPanel table={t} /> : null}
      </Shell>
    );
  }
  return <Shell><GameScreen gameAddress={resolved.gameAddress} tableId={resolved.table?.id} /></Shell>;
}

function JoinPanel({ table }: { table: TableInfo }) {
  const { address } = useAccount();
  const tx = useTx();
  const isCreator = sameAddr(address, table.creator);
  const invited = sameAddr(table.invitedPlayer, ZERO_ADDRESS) || sameAddr(table.invitedPlayer, address);
  if (isCreator) return <Notice>You created this table. Share this page&apos;s link with your opponent.</Notice>;
  return (
    <NetworkGate>
      {invited ? (
        <div>
          <button
            type="button"
            disabled={tx.busy}
            onClick={() => void tx.send({ address: FACTORY_ADDRESS, abi: tableFactoryAbi, functionName: "joinTable", args: [table.id] }).catch(() => undefined)}
            className="inline-flex h-12 items-center rounded-sm bg-amber px-7 font-display text-lg font-bold uppercase tracking-wider text-ink transition hover:bg-amber-soft disabled:opacity-60"
          >
            {tx.busy ? "Joining…" : "Join this table"}
          </button>
          <TxNote tx={tx} />
          {tx.status === "confirmed" ? <p className="mt-2 text-sm text-mist">Joined. The table opens in a few seconds.</p> : null}
        </div>
      ) : (
        <Notice tone="error">This table is invite-only for {shortAddr(table.invitedPlayer)}.</Notice>
      )}
    </NetworkGate>
  );
}

function GameScreen({ gameAddress, tableId }: { gameAddress: Address; tableId?: bigint }) {
  const { address } = useAccount();
  const now = useNow();
  const { game: g, isLoading, error, refetch } = useGame(gameAddress);
  const [log, setLog] = useState<{ label: string; hash: Hex }[]>([]);
  const onTx = useCallback((label: string, hash: Hex) => setLog((l) => [...l, { label, hash }]), []);
  const onProgress = useCallback(() => void refetch(), [refetch]);

  const isOne = sameAddr(address, g?.playerOne);
  const isTwo = sameAddr(address, g?.playerTwo);
  const isPlayer = isOne || isTwo;
  const cardsAvailable = !!g && [Phase.Dealt, Phase.AwaitingShowdown, Phase.Settled].includes(g.phase);

  const deal = useDeal(gameAddress, onProgress, onTx);
  const showdown = useShowdown(gameAddress, onProgress, onTx);
  const mine = useMyCards(gameAddress, cardsAvailable, isPlayer);

  const write = useGameWrite(gameAddress, onTx);
  const [expire, setExpire] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const runExpire = useCallback(async () => {
    setExpire({ busy: true });
    try {
      await write("expirePhase");
      setExpire({ busy: false });
    } catch (e) {
      setExpire({ busy: false, error: describeError(e) });
    } finally {
      onProgress();
    }
  }, [write, onProgress]);

  const view = useMemo(() => {
    if (!g) return null;
    const dealtOne = cardsAvailable ? 5 : Math.min(5, g.drawnCardCount);
    const dealtTwo = cardsAvailable ? 5 : Math.max(0, Math.min(5, g.drawnCardCount - 5));
    const settled = g.phase === Phase.Settled;
    const resultFor = (a: Address): SeatResult => (!settled ? null : g.isDraw ? "draw" : sameAddr(g.winner, a) ? "winner" : "loser");
    const outcomeText = !settled ? undefined : g.isDraw ? "Draw. The hands scored equally." : `${sameAddr(g.winner, g.playerOne) ? "Player one" : "Player two"} wins${sameAddr(g.winner, address) ? " (that's you)" : ""}.`;
    return { dealtOne, dealtTwo, resultFor, outcomeText, settled };
  }, [g, cardsAvailable, address]);

  if (isLoading) return <Notice>Reading game contract…</Notice>;
  if (error || !g || !view) return <Notice tone="error">Could not read game {shortAddr(gameAddress)}: {error ? error.message.split("\n")[0] : "no data"}. Is this a CipherPoker v8 game contract on Sepolia?</Notice>;

  const expired = g.phaseDeadline > 0 && now > 0 && now > g.phaseDeadline;

  // The viewer's own seat is at the bottom; everyone else sees player one on top.
  const meAtBottom = isTwo ? "two" : "one";
  const seat = (which: "one" | "two") => {
    const addr = which === "one" ? g.playerOne : g.playerTwo;
    const youHere = which === "one" ? isOne : isTwo;
    return (
      <Seat
        key={which}
        title={which === "one" ? "Player one" : "Player two"}
        address={addr}
        isYou={youHere}
        dealtCount={which === "one" ? view.dealtOne : view.dealtTwo}
        cards={youHere ? mine.cards : null}
        evaluated={which === "one" ? g.evaluated.one : g.evaluated.two}
        result={view.resultFor(addr)}
        seatSeed={which === "one" ? 1 : 2}
        handCategory={youHere ? mine.handCategory : undefined}
      />
    );
  };
  const topSeat = seat(meAtBottom === "one" ? "two" : "one");
  const bottomSeat = seat(meAtBottom);

  const center =
    g.phase === Phase.Settled ? (
      <p className="banner-in font-display text-3xl font-extrabold uppercase tracking-wider text-amber-soft drop-shadow-[0_4px_20px_rgb(0_0_0/0.7)] sm:text-5xl">
        {g.isDraw ? "Draw" : sameAddr(g.winner, g.playerOne) ? "Player one wins" : "Player two wins"}
      </p>
    ) : g.phase === Phase.Aborted ? (
      <p className="font-display text-2xl font-bold uppercase tracking-wider text-rust">Round aborted · no winner</p>
    ) : g.phase === Phase.RetryRequired || deal.rejected > 0 && deal.running ? (
      <p className="shuffle font-mono text-xs uppercase tracking-[0.3em] text-cream/70">re-shuffling…</p>
    ) : (
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">
        {g.drawnCardCount < 10 ? "the deck is sealed" : "hands sealed · only you can look"}
      </p>
    );

  return (
    <>
      <div>
        <h1 className="display text-5xl font-bold sm:text-6xl">
          {tableId ? <>Table <span className="text-amber">#{tableId.toString()}</span></> : "Game table"}
        </h1>
        <p className="mt-1 font-mono text-xs text-mist">
          game{" "}
          <a href={explorerAddress(gameAddress)} target="_blank" rel="noreferrer" className="text-amber underline-offset-2 hover:underline">{shortAddr(gameAddress)}</a>
          {isPlayer ? " · you are seated" : " · spectating"}
        </p>
      </div>

      <PhaseBar phase={g.phase} drawn={g.drawnCardCount} deadline={g.phaseDeadline} now={now} title={`Attempt ${g.dealAttempt}`} />

      <FeltTable top={topSeat} center={center} bottom={bottomSeat} />

      <ActionPanel
        phase={g.phase}
        drawn={g.drawnCardCount}
        isPlayer={isPlayer}
        expired={expired}
        evaluatedMine={isOne ? g.evaluated.one : isTwo ? g.evaluated.two : false}
        deal={deal}
        showdown={{ ...showdown, run: () => void showdown.run(g, isPlayer) }}
        cards={{ revealed: !!mine.cards, step: mine.step, error: mine.error, decrypt: () => void mine.decrypt(), handCategory: mine.handCategory, decryptScore: () => void mine.decryptScore(), scoreBusy: mine.scoreBusy }}
        expire={{ ...expire, run: () => void runExpire() }}
        outcomeText={view.outcomeText}
      />

      {log.length > 0 ? (
        <details className="rounded-sm border border-white/10 bg-ink/70 px-4 py-3 text-sm backdrop-blur">
          <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-mist">Transactions this session ({log.length})</summary>
          <ul className="mt-2 space-y-1 font-mono text-xs">
            {log.map((l, i) => (
              <li key={i}>
                {l.label}{" "}
                <a href={explorerTx(l.hash)} target="_blank" rel="noreferrer" className="text-amber underline-offset-2 hover:underline">{l.hash.slice(0, 10)}…{l.hash.slice(-6)}</a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
