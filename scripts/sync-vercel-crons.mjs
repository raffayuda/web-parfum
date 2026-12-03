import fs from 'node:fs';
import path from 'node:path';

const vercelJsonPath = path.resolve('vercel.json');
const outputConfigPath = path.resolve('.vercel/output/config.json');

if (fs.existsSync(vercelJsonPath) && fs.existsSync(outputConfigPath)) {
  try {
    const vercelConfig = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf-8'));
    const outputConfig = JSON.parse(fs.readFileSync(outputConfigPath, 'utf-8'));

    if (Array.isArray(vercelConfig.crons) && vercelConfig.crons.length > 0) {
      outputConfig.crons = vercelConfig.crons;
      fs.writeFileSync(outputConfigPath, JSON.stringify(outputConfig, null, '\t'));
      console.log(`Synced ${vercelConfig.crons.length} cron(s) into .vercel/output/config.json`);
    }
  } catch (err) {
    console.warn('Failed to sync Vercel crons into .vercel/output/config.json:', err);
  }
}
