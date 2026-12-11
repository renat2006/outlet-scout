export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { runMigrations } = await import("./src/shared/db/migrate");
    const { seedReferenceData } = await import("./src/shared/db/seed");
    await runMigrations();
    await seedReferenceData();
  }
}
