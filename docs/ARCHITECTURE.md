# Architecture

The default route `/` displays the [V2 two-core carry](../README.md#refreshing-v2).
Its 28 transactions are ordered by logical time. The replay reads
`data/carry-testnet.json` and shows the low result and received carry on
the chips. Receipt details show the selected core's actual accumulator and
state hash. Verification runs during snapshot generation.

## V1 architecture at `/v1`

The visualizer is a static Vite application with four layers:

1. `data/` stores the reviewed historical TON testnet snapshot.
2. `lib/` selects the canonical program, rebuilds replay states, and contains
   display-only formatting.
3. `components/` owns React state, replay controls, and presentation.
4. `tonolith/browser` supplies the ISA, emulator, ROM, and commitment functions.

The browser entrypoint is deliberately separate from the Node package entrypoint.
It excludes the filesystem-backed assembler loader while preserving the same
in-memory assembler and emulator implementation.

The testnet mode is static and read-only: it does not use an application server,
database, wallet session, live RPC query, or transaction relay. The generator
script is a deliberate maintenance operation outside the browser bundle.
