import 'dotenv/config';
import { spawn } from 'node:child_process';

const cliPort = Number(process.argv[2]);
const port = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT) || 4000;
const isAppTunnel = port === 5173;
const staticDomain = (process.env.NGROK_DOMAIN ?? '').trim();

const args = ['http'];
if (staticDomain) {
  args.push(`--url=${staticDomain}`);
}
args.push(String(port));

console.log(`Starting ngrok tunnel -> http://localhost:${port} ...`);

const child = spawn('ngrok', args, {
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: process.platform === 'win32',
});

child.stderr.on('data', (chunk: Buffer) => {
  const msg = chunk.toString().trim();
  if (msg) console.error(`[ngrok] ${msg}`);
});

child.on('error', (err) => {
  console.error('Failed to launch ngrok:', err.message);
  console.error('Make sure ngrok is installed and authenticated (`ngrok config add-authtoken <TOKEN>`).');
  process.exit(1);
});

child.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`ngrok exited with code ${code}`);
  }
  process.exit(code ?? 0);
});

async function pollTunnelUrl(attempts = 20): Promise<void> {
  for (let i = 0; i < attempts; i++) {
    await new Promise((r) => setTimeout(r, 600));
    try {
      const res = await fetch('http://127.0.0.1:4040/api/tunnels');
      if (!res.ok) continue;
      const data = (await res.json()) as {
        tunnels?: Array<{ public_url?: string; proto?: string }>;
      };
      const httpsTunnel =
        data.tunnels?.find((t) => t.public_url?.startsWith('https://')) ??
        data.tunnels?.[0];

      if (httpsTunnel?.public_url) {
        const base = httpsTunnel.public_url.replace(/\/+$/, '');
        console.log('\n==============================================================');
        console.log(
          isAppTunnel
            ? ' TP Barber Frontend + API Proxy Tunnel Ready (ngrok -> :5173)'
            : ` TP Barber Backend Tunnel Ready (ngrok -> :${port})`
        );
        console.log('==============================================================');
        console.log(` Public URL (Supabase Redirect / SasPay)  : ${base}`);
        console.log(` SasPay Webhook URL                       : ${base}/api/webhooks/saspay`);
        console.log(` Health Check                             : ${base}/api/health`);
        console.log(' Ngrok Request Inspector                  : http://127.0.0.1:4040');
        console.log('==============================================================');
        console.log('Keep this terminal open while testing SasPay. Press Ctrl+C to stop.\n');
        return;
      }
    } catch {
      // Wait for ngrok inspector API to boot
    }
  }
  console.warn(
    'ngrok is running, but could not read http://127.0.0.1:4040/api/tunnels. Check if ngrok requires `ngrok config add-authtoken <TOKEN>`.'
  );
}

void pollTunnelUrl();

process.on('SIGINT', () => {
  child.kill('SIGINT');
  process.exit(0);
});
