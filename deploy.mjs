#!/usr/bin/env node
/**
 * Posimos Plugin Deploy Script
 *
 * Signs and uploads dist/bundle.js to the Posimos backend.
 *
 * Usage:
 *   npm run deploy [-- "What changed in this version"]
 */

import { createHash, createHmac } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// First positional arg (after `--`) is optional release notes
const releaseNotes = process.argv.slice(2).find(a => !a.startsWith('--')) ?? null;

// Load and validate posimos.app.json
const configPath = resolve(__dirname, 'posimos.app.json');
if (!existsSync(configPath)) {
    console.error('Error: posimos.app.json not found. Copy posimos.app.json.example and fill in your credentials.');
    process.exit(1);
}

let config;
try {
    config = JSON.parse(readFileSync(configPath, 'utf8'));
} catch {
    console.error('Error: posimos.app.json is not valid JSON.');
    process.exit(1);
}

const { applicationId, applicationSecret, deployUrl = 'https://posimos.com/api/v1/applications/deploy' } = config;

if (!Number.isInteger(applicationId) || applicationId <= 0) {
    console.error('Error: posimos.app.json "applicationId" must be a positive integer.');
    process.exit(1);
}

if (!applicationSecret || applicationSecret === 'REPLACE_WITH_YOUR_APP_SECRET') {
    console.error('Error: posimos.app.json "applicationSecret" must be set to your real app secret.');
    process.exit(1);
}

console.log(`\nBuilding plugin...`);
execSync('npm run build', { stdio: 'inherit' });

// Read built bundle
const bundlePath = resolve(__dirname, 'dist', 'bundle.js');
if (!existsSync(bundlePath)) {
    console.error('Error: dist/bundle.js not found after build.');
    process.exit(1);
}

const bundleBuffer = readFileSync(bundlePath);

// Sign
const bundleHash = createHash('sha256').update(bundleBuffer).digest('hex');
const signature = createHmac('sha256', applicationSecret)
    .update(`${applicationId}:${bundleHash}`)
    .digest('hex');

// Build form data
const formData = new FormData();
formData.append('application_id', String(applicationId));
formData.append('hash', bundleHash);
formData.append('signature', signature);
formData.append('bundle', new Blob([bundleBuffer], { type: 'application/javascript' }), 'bundle.js');
if (releaseNotes) {
    formData.append('release_notes', releaseNotes);
}

console.log(`\nDeploying to ${deployUrl}...`);

let response;
try {
    response = await fetch(deployUrl, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' },
    });
} catch (err) {
    console.error(`Error: Network request failed — ${err.message}`);
    process.exit(1);
}

let body;
try {
    body = await response.json();
} catch {
    console.error(`Error: Server returned non-JSON response (status ${response.status}).`);
    process.exit(1);
}

if (!response.ok) {
    console.error(`\nDeploy failed (HTTP ${response.status}):`);
    const reason = body.error_description ?? body.message ?? body.error;
    if (reason) console.error(` ${reason}`);
    if (body.errors) {
        for (const [field, messages] of Object.entries(body.errors)) {
            console.error(` ${field}: ${[messages].flat().join(', ')}`);
        }
    }
    process.exit(1);
}

const app = body.data?.application;
console.log(`\nDeploy successful!`);
console.log(` Status     : ${app.status}`);
console.log(` Bundle hash: ${app.bundle_hash}`);
