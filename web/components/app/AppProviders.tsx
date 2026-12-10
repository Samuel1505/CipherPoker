"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import { createConfig as createZamaConfig } from "@zama-fhe/react-sdk/wagmi";
import { web } from "@zama-fhe/sdk/web";
import { sepolia as sepoliaFhe, type FheChain } from "@zama-fhe/sdk/chains";
import { wagmiConfig } from "@/lib/wagmi";
import { SEPOLIA_RPC_URL } from "@/lib/contracts";

const fheChain = { ...sepoliaFhe, network: SEPOLIA_RPC_URL } as const satisfies FheChain;

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }));
  const [zamaConfig] = useState(() =>
    createZamaConfig({
      chains: [fheChain],
      wagmiConfig,
      relayers: { [fheChain.id]: web({ timeout: 5 * 60_000 }) },
    }),
  );
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ZamaProvider config={zamaConfig}>{children}</ZamaProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
