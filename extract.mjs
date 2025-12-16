import fetch from "node-fetch";
import fs from "fs/promises";

const SPARQL_ENDPOINT = "https://slimme-lokale-bron-testgemeente.s.redhost.be/sparql"; // your endpoint
const PAGE_SIZE = 10000;
const OUTPUT_FILE = "out.ttl";

async function fetchTriples(offset) {
    const query = `SELECT ?s ?p ?o
    WHERE {
      {
        SELECT ?s ?p ?o
        WHERE {
          ?s ?p ?o.
        }
        ORDER BY ?s ?p ?o
      }
    }
    LIMIT ${PAGE_SIZE}
    OFFSET ${offset}
  `;
    console.log(query)

    const response = await fetch(SPARQL_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/sparql-results+json"
        },
        body: "query=" + encodeURIComponent(query.trim())
    });

    if (!response.ok) {
        let t = await response.text();
        console.log("resp", t);
        throw new Error(`SPARQL query failed: ${response.status} ${response.statusText}`);
    }

    const json = await response.json();
    return json.results.bindings;
}

function bindingToTriple(binding) {
    const s = binding.s.value;
    const p = binding.p.value;
    const o = binding.o.value;
    return `<${s}> <${p}> <${o}> .`;
}

async function main() {
    await fs.writeFile(OUTPUT_FILE, "");

    let offset = 0;
    let total = 0;

    while (true) {
        console.log(`Fetching ${offset} → ${offset + PAGE_SIZE - 1} ...`);
        const bindings = await fetchTriples(offset);
        if (bindings.length === 0) break;

        const lines = bindings.map(bindingToTriple).join("\n") + "\n";
        await fs.appendFile(OUTPUT_FILE, lines);

        total += bindings.length;
        offset += PAGE_SIZE;
    }

    console.log(`Done. Total triples saved: ${total}`);
}

main().catch(console.error);
