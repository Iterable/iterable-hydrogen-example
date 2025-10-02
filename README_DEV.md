# Hydrogen template: Skeleton

Hydrogen is Shopify’s stack for headless commerce. Hydrogen is designed to dovetail with [Remix](https://remix.run/), Shopify’s full stack web framework. This template contains a **minimal setup** of components, queries and tooling to get started with Hydrogen.

[Check out Hydrogen docs](https://shopify.dev/custom-storefronts/hydrogen)
[Get familiar with Remix](https://remix.run/docs/en/v1)

## What's included

- Remix
- Hydrogen
- Oxygen
- Vite
- Shopify CLI
- ESLint
- Prettier
- GraphQL generator
- TypeScript and JavaScript flavors
- Minimal setup of components and routes

## Getting started

**Requirements:**

- Node.js version 18.0.0 or higher

```bash
npm create @shopify/hydrogen@latest
```

## Building for production

```bash
npm run build
```

## Local development

```bash
npm run dev
```

### ngrok

You will need to run ngrok (public address proxy) in order for the Customer Account API to function properly. In order to access auth token, refer to "Integrations Team Vault" in 1password, note name is `ngrok auth token`

```bash
ngrok config add-authtoken $auth_token
```

Then, after running a local server, in parallel run

```bash
ngrok http --domain=ketogenetic-archaeological-jaylah.ngrok-free.dev 3000
```

You can access the store at <https://ketogenetic-archaeological-jaylah.ngrok-free.dev> now.

## Setup for using Customer Account API (`/account` section)

Follow step 1 and 2 of <https://shopify.dev/docs/custom-storefronts/building-with-the-customer-account-api/hydrogen#step-1-set-up-a-public-domain-for-local-development>

Client ID should be set by

```bash
npx shopify hydrogen env pull
```

Read more at <https://shopify.dev/docs/storefronts/headless/hydrogen/getting-started>

**Authorization endpoint**

```
https://shopify.com/authentication/86249668965/oauth/authorize
```

**Token endpoint**

```
https://shopify.com/authentication/86249668965/oauth/token
```

**Logout endpoint**

```
https://shopify.com/authentication/86249668965/logout
```
