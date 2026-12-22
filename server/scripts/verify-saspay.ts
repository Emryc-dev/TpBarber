import 'dotenv/config';
import { env } from '../config/env';
import { checkSasPayConfiguration } from '../services/saspay';

async function main() {
  console.log(`Checking SasPay configuration against ${env.saspayBaseUrl} ...`);
  const result = await checkSasPayConfiguration();
  console.log(JSON.stringify(result, null, 2));

  if (!result.configured) {
    console.error('SASPAY_API_KEY is missing in .env');
    process.exit(1);
  }
  if (!result.countriesReachable || !result.ratesAuthenticated) {
    console.error('SasPay verification failed:', result.error);
    process.exit(1);
  }
  console.log(`SasPay (${result.mode}) is configured and reachable.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
