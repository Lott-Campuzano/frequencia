#!/usr/bin/env node
/** Borra el store local y los audios subidos en modo demo. */
import { rm } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");

for (const target of [".data", "public/uploads", "public/voice"]) {
  await rm(path.join(root, target), { recursive: true, force: true });
  console.log(`- ${target}`);
}

console.log("Store local reiniciado. El siguiente arranque vuelve a sembrar los datos demo.");
