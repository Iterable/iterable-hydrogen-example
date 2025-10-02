# Iterable Integration for Shopify Hydrogen

This repository demonstrates how to integrate a Shopify Hydrogen storefront with Iterable.

## Overview

This is a reference implementation for **non-traditional storefront** integrations where cart updates are tracked client-side using the [Iterable Web SDK](https://github.com/Iterable/iterable-web-sdk). For custom storefronts, cart updates are **not processed on the backend**, hence we are required to process them with the SDK. This also enables a more advanced integration with nuanced tracking.

## Key Integration Points

### 1. Campaign Attribution Tracking

Parse attribution parameters from the URL on initial page load.

#### Supported URL Parameter Formats

| Query Parameter     | Example                         |
| ------------------- | ------------------------------- |
| `iterable_campaign` | `?iterable_campaign=123456`     |
| `utm_campaign`      | `?utm_campaign=campaign_123456` |
| `iterable_template` | `?iterable_template=789012`     |

#### Cart Attributes

Update cart attributes so they can be read in `orders/*` and `checkouts/*` webhooks for subsequent attribution:

```javascript
// Required attribute format
[
  {
    key: '_iterable_campaign_id',
    value: '123456', // Campaign ID as string
  },
  {
    key: '_iterable_template_id',
    value: '789012', // Template ID as string
  },
];
```

### 2. SDK Initialization

It is advisable to initialize the Iterable Web SDK with JWT authentication. Call `sdk.setEmail(customerEmail)` when a customer logs in to authenticate the SDK for that user. Read more on [how to use the SDK](https://github.com/Iterable/iterable-web-sdk?tab=readme-ov-file#using-the-sdk).

### 3. Cart Update Tracking

Implement `updateCart` to send cart data to Iterable whenever the cart changes. This is required to receive cart updates in Iterable's user profiles.

For advanced tracking beyond cart updates (product views, purchases, etc.), explore additional SDK methods in the [Iterable Web SDK documentation](https://github.com/Iterable/iterable-web-sdk).

**Resources:**

- [updateCart API Reference](https://github.com/Iterable/iterable-web-sdk#updatecart)

## Resources

- [Iterable Web SDK Documentation](https://github.com/Iterable/iterable-web-sdk)
- [Shopify Hydrogen Documentation](https://shopify.dev/docs/custom-storefronts/hydrogen)
- [React Router v7 Documentation](https://reactrouter.com/)
