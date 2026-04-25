import { mkdir, writeFile } from 'node:fs/promises';

const services = [
  ['core', 'http://localhost:8081/v3/api-docs'],
  ['quote', 'http://localhost:8082/v3/api-docs'],
  ['production', 'http://localhost:8083/v3/api-docs'],
  ['delivery-finance', 'http://localhost:8084/v3/api-docs'],
  ['platform', 'http://localhost:8085/v3/api-docs']
];

await mkdir(new URL('../src/generated/', import.meta.url), { recursive: true });

let fetched = 0;
for (const [name, url] of services) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    const body = await response.text();
    await writeFile(new URL(`../src/generated/${name}.openapi.json`, import.meta.url), body);
    fetched += 1;
  } catch (error) {
    console.warn(`[api-client] skipped ${name}: ${error.message}`);
  }
}

console.log(`[api-client] fetched ${fetched}/${services.length} OpenAPI specs`);
