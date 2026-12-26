import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const command = process.argv[2];
if (command !== "build" && command !== "start") {
  throw new Error(
    "Use build or start for the local public-experience preview."
  );
}
const env = {
  ...process.env,
  PAYLOAD_DB_PUSH: "false",
  NEXT_TEST_MODE: "1",
  BLOB_READ_WRITE_TOKEN: "",
  OPENAI_API_KEY: "",
  RESEND_API_KEY: "",
};
if (!(env.POSTGRES_URL && env.PAYLOAD_SECRET)) {
  throw new Error("Export the development POSTGRES_URL and PAYLOAD_SECRET.");
}
const database = new URL(env.POSTGRES_URL);
database.hostname = database.hostname.replace("-pooler.", ".");
database.searchParams.set("options", "-c default_transaction_read_only=on");
env.POSTGRES_URL = database.toString();
const options = { env, stdio: "inherit" };
const child = spawn("sh", ["scripts/serve.sh", command], options);
child.on("exit", (code) => process.exit(code ?? 1));
process.on("SIGTERM", () => child.kill("SIGTERM"));
process.on("SIGINT", () => child.kill("SIGINT"));
