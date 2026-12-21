# YourStudios Cloudflare Worker
No VPS required. Deploy from the worker directory using Node.js and Wrangler, or use Cloudflare's Git integration with the worker directory as root. Requires a Cloudflare account with Durable Objects enabled.

```sh
cd worker
npx wrangler login
npx wrangler deploy
npx wrangler secret put DEVICE_TOKENS
```

Enter a JSON object at the secret prompt, e.g. {"phone1":"YOUR_RANDOM_TOKEN"}; use a unique random token of at least 32 characters for each device. Do not commit tokens. The token is a bearer credential, not OAuth. To rotate, update the secret. Default allowed origin is https://zeroodevelopercode.github.io; override ALLOWED_ORIGINS as a Worker variable with comma-separated exact origins if needed.

The deployment prints a workers.dev URL. Use that base URL in YourStudios AI / MCP, with the matching token. The MCP endpoint is /mcp. Durable Objects store scene data separately per device ID. Multiple custom domains can point to the same Worker via Cloudflare Workers > Settings > Domains & Routes > Add Custom Domain, if the zone is on your Cloudflare account. Domain names are routing, not authentication.

The AI client must support bearer authentication for remote MCP. Some Claude/ChatGPT custom connector interfaces require OAuth or cannot send a custom header; compatibility is not guaranteed. Do not put tokens in URLs. The worker is not deployed merely by committing these files. Check Cloudflare usage and billing limits for Workers and Durable Objects.
