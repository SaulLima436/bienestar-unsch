import { applyLocalMigrations } from "./lib/cf-d1";

applyLocalMigrations();
console.log("Migraciones locales aplicadas a la misma D1 persistida que usa cf dev.");
