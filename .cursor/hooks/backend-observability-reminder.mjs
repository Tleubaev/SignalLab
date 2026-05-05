#!/usr/bin/env node

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  input += chunk;
});

process.stdin.on("end", () => {
  const raw = String(input || "");
  const normalized = raw.replace(/\\/g, "/").toLowerCase();

  const touchedBackendEndpointCode =
    /apps\/backend\/src\/.*(controller|service|module|dto)\.ts/.test(normalized) ||
    normalized.includes("/api/") ||
    normalized.includes("controller(");

  if (!touchedBackendEndpointCode) {
    process.stdout.write("{}");
    return;
  }

  const additionalContext = [
    "Backend endpoint-related files were edited.",
    "Verify observability: structured logs, metrics naming (*_total, *_duration_ms, *_errors_total),",
    "and Sentry capture only for unexpected 5xx errors.",
    "Also ensure Swagger contract and frontend API caller are still aligned."
  ].join(" ");

  process.stdout.write(
    JSON.stringify({
      additional_context: additionalContext
    })
  );
});
