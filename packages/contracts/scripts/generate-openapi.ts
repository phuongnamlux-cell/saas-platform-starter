#!/usr/bin/env tsx

import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateOpenAPISpec } from '../src/openapi/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const spec = generateOpenAPISpec();
const outputPath = join(__dirname, '..', 'openapi.json');

writeFileSync(outputPath, JSON.stringify(spec, null, 2));

console.log(`OpenAPI spec generated at: ${outputPath}`);
