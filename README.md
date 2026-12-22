# Tonolith Visualizer

Two read-only views of Tonolith on TON testnet.

**V2** at `/` opens on the carry receipt. Press Play to start with the first
activation, or jump to the original, duplicate, carry and final receipts.
Select **Duplicate** and expand **Receipt details** to compare the state hashes.
Both core accounts are included in the displayed fees. Wallet fees are excluded.

**V1** at `/v1` preserves the Fibonacci testnet replay and local emulator.

The V1 testnet view replays the earlier Tonolith Fibonacci deployment on TON
testnet, one accepted transaction at a time. The machine state is rebuilt in
the browser from the pinned TypeScript reference emulator and checked against
the state hashes and CPU events recorded by the contract. A separate local
emulator mode is available for experimenting with the same program without
chain data.

Project guides live in the docs/ directory: scope, architecture, trust boundary,
local development, validation, deployment, accessibility, security, visual QA,
release, and the testnet read model.

## Local development

```sh
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

```sh
pnpm typecheck
pnpm build
pnpm preview
```

## Refreshing V2

Use the [verified evidence checkout](https://github.com/EF-Code/Tonolith/tree/91f3fa1e57654fa78e0f4660dd9bf849f795f85e)
with its dependencies installed and TypeScript compiled (`npm ci && npm run build`
in that checkout). From the visualizer directory run

```sh
node scripts/generate-v2.mjs ../Tonolith
node scripts/check-v2.mjs
```

The generator replays the two archived histories offline, checks the linked
messages, matches fees to the finality archive and exports the state after
each receipt. The browser displays the resulting snapshot. For independent
provider checks follow the [testnet report](https://github.com/EF-Code/Tonolith/blob/91f3fa1e57654fa78e0f4660dd9bf849f795f85e/docs/v2/CARRY_TESTNET.md).

## V1 architecture boundary

- `tonolith` is pinned to the Tonolith reference repository commit used by the
  visualizer. The UI does not reimplement ISA execution.
- Browser code imports the package's `tonolith/browser` entrypoint, which keeps
  the Node-only file assembler out of the client bundle. A small Buffer
  compatibility shim is used because the canonical TON cell hash implementation
  exposes Node's Buffer API.
- The testnet view is a checked-in, read-only snapshot of the historical
  Fibonacci run. It does not query a wallet, submit transactions, or pretend to
  be a live RPC dashboard.
- The local emulator remains available as a separate mode and is never labeled
  as chain execution.
- Private keys, mnemonics, and wallet files are not part of this project.

## Refreshing the V1 historical snapshot

The snapshot is generated from the public TON testnet account history. To
refresh it deliberately, run:

```sh
pnpm snapshot:testnet
```

The generator validates the 97 accepted advances, the seven output events, and
the final emulator hash before writing `data/fibonacci-testnet.json`. A refresh
should be reviewed as new chain evidence and committed separately from UI work.
