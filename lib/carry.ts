import snapshot from "../data/carry-testnet.json";

export const { rows, addresses } = snapshot;
export type Receipt = typeof rows[number];
export const carry = rows.findIndex(r => r.event === "receive" && r.port === 1);
export const duplicate = rows.findIndex(r => r.event === "receive" && r.duplicate);
export const original = rows.findIndex(r => r.event === "receive" && !r.duplicate);
export const ton = (nano: number) => (nano / 1e9).toFixed(9);
export const number = (n: number) => n.toLocaleString("en-US");
export const explorer = "https://testnet.tonviewer.com/";
export const evidence = "https://github.com/EF-Code/Tonolith/blob/91f3fa1e57654fa78e0f4660dd9bf849f795f85e/docs/v2/CARRY_TESTNET.md";

export function describe(row: Receipt): [string, string] {
  const core = row.core ? "High core" : "Low core";
  const message = row.duplicate ? "duplicate" : row.port ? "carry" : "low result";
  switch (row.event) {
    case "activate": return [core + " activated", "The contract loaded its program and bound its peer address."];
    case "dispatch": return [row.duplicate ? "Duplicate sent" : row.port ? "Carry sent" : "Low result sent",
      `Low core sent ${row.value} on port ${row.port}${row.duplicate ? " again" : ""}.`];
    case "receive": return row.duplicate
      ? ["Duplicate acknowledged", "High core returned the same state hash without adding a second input."]
      : row.port ? ["Carry received", "High core received carry 1 from low core on port 1."]
        : ["Low result received", "High core accepted 0 on port 0 and sent an acknowledgement."];
    case "ack": return ["Acknowledgement received", `Low core received confirmation of the ${message}.`];
  }
  const descriptions: Record<string, string> = {
    "LDI 15": "Load 15 into the accumulator.",
    "STR R0": `Save ${row.acc} in register R0.`,
    "LDI 1": row.pc === 3 ? "Load the second operand, 1." : "Load the carry bit for port 1.",
    "ADD R0": "15 + 1 gives 16. The low four bits are 0000 and the carry is 1.",
    "OUTP 0": "Queue the low four bits on port 0.",
    "JC SEND_CARRY": "The carry flag is set. Jump to the carry routine.",
    "OUTP 1": "Queue the carry bit on port 1.",
    "IN 0": "Read the low result from the inbox.",
    "IN 1": "Read the carry bit from the inbox.",
    OUT: "Emit the carry bit as the program output.",
    YIELD: row.core && row.pc === 1 ? "Advance to the epoch that receives the inputs." : "End the current execution epoch.",
    HALT: row.core ? "Both programs have halted. The final output is 1." : "The program has halted. Both outputs await dispatch.",
  };
  return [`${core} · ${row.instruction}`, descriptions[row.instruction!]];
}

// These are result latches in the diagram, not the constantly changing accumulators.
export function diagram(index: number) {
  const seen = rows.slice(0, index + 1);
  const sum = seen.find(r => r.instruction === "ADD R0");
  const row = rows[index];
  const message = row.event === "ack" ? row : seen.filter(r => r.event === "dispatch").at(-1);
  const ack = seen.filter(r => r.event === "receive").at(-1);
  return {
    low: sum ? sum.acc.toString(2).padStart(4, "0") : "----",
    high: index >= carry ? rows[carry].value!.toString(2).padStart(4, "0") : "----",
    label: message?.duplicate ? "DUPLICATE" : message?.port ? "CARRY 1" : message ? "DATA 0" : "DATA",
    sending: !!message,
    returning: row.event === "ack" || (!!ack && ack.port === message?.port && ack.duplicate === message.duplicate),
    moving: row.event === "dispatch" || row.event === "receive" || row.event === "ack",
  };
}
