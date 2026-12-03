// Vercel automatically reads `vercel.json` crons even when Build Output API
// (`.vercel/output/config.json`) is present. Injecting `crons` into both causes:
// "A duplicated cron job with the same schedule ... was found".
// Ensure `.vercel/output/config.json` does NOT duplicate `vercel.json` crons.
import fs from 'node:fs';
import path from 'node:path';

const outputConfigPath = path.resolve('.vercel/output/config.json');

if (fs.existsSync(outputConfigPath)) {
  try {
    const outputConfig = JSON.parse(fs.readFileSync(outputConfigPath, 'utf-8'));
    if ('crons' in outputConfig) {
      delete outputConfig.crons;
      fs.writeFileSync(outputConfigPath, JSON.stringify(outputConfig, null, '\t'));
    }
  } catch (err) {
    console.warn('Failed to clean crons in .vercel/output/config.json:', err);
  }
}
