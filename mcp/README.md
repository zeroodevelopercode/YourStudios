# YourStudios MCP
Requires Node.js 18+. This is a separate server; GitHub Pages only hosts the frontend.

## Run
Set YOURSTUDIOS_DEVICES to a JSON object mapping device IDs to unique random bearer tokens (at least 32 characters). Generate each token with `openssl rand -hex 32`. Keep tokens private. Set YOURSTUDIOS_ORIGINS to the allowed frontend origins, comma-separated, e.g. https://zeroodevelopercode.github.io. PORT defaults to 3030.

```sh
export YOURSTUDIOS_DEVICES='{"phone1":"REPLACE_WITH_RANDOM_TOKEN"}'
export YOURSTUDIOS_ORIGINS='https://zeroodevelopercode.github.io'
node mcp/server.mjs
```

Use a reverse proxy with HTTPS in front of port 3030. Point your own domain or subdomain at the proxy. One server can serve multiple devices with separate tokens; a domain per device can be configured at the proxy. No OAuth is implemented. Do not expose the plain HTTP port publicly. The client must support custom Authorization: Bearer headers for this mode. Some Claude or ChatGPT connector interfaces require OAuth or do not support custom headers; check the actual client before deployment. Never put tokens in a URL or commit them to GitHub.

## Connect
Open a project, open AI / MCP, enter the HTTPS server base URL and device token, then Connect. The browser publishes the current project to that device's server state and polls for changes while the editor is open. Use /mcp as the MCP endpoint, with the same bearer token. The bridge uses /bridge. One active editor per device is recommended. Connecting replaces the device's current server scene with the local project. Scene state on the server is in memory and resets on restart; browser project data remains local.

## Tools
get_scene, add_shape, update_shape, delete_shape. Shapes: cube, sphere, cylinder, plane. This is a minimal JSON-RPC MCP HTTP endpoint, not a full hosted deployment. Client compatibility and end-to-end operation must be tested.
