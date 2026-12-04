# Let's Meet: Vercel

Bestanden:
- `index.html`: de app (geen build nodig)
- `api/store.js`: serverfunctie die afspraken en lijstjes opslaat in Redis

## Deployen
1. Zet deze map in een Git-repo (of gebruik `npx vercel` in deze map).
2. Importeer het project in Vercel. Framework preset: **Other**, geen build command.
3. Project > **Storage** (of Marketplace) > voeg **Upstash Redis** toe en koppel het aan het project.
   Vercel zet dan zelf `KV_REST_API_URL` en `KV_REST_API_TOKEN` (of `UPSTASH_REDIS_REST_URL/TOKEN`).
4. Deploy opnieuw. Klaar: iedereen met de link ziet dezelfde afspraken (ververst elke 4 seconden).

Zonder stap 3 werkt de app ook, maar dan staan de gegevens alleen in de browser van het apparaat zelf.

## Let op
Iedereen met de link kan afspraken toevoegen, afvinken en verwijderen. Er is geen inlog.
