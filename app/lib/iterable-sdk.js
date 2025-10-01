/**
 * Iterable Web SDK Integration
 * Handles SDK initialization and cart tracking
 */

import {
  initializeWithConfig,
  updateCart,
  trackPurchase as iterableTrackPurchase,
} from '@iterable/web-sdk';
import * as jose from 'jose';

let iterableSDK = null;

/**
 * Initialize Iterable Web SDK (client-side only)
 * Should be called once when the app starts in the browser
 * @param {string} apiKey - Iterable API key
 * @param {string} defaultEmail - Default email for the user
 * @param {string} jwtSecret - JWT secret for signing tokens
 */
export async function initializeIterableSDK(
  apiKey,
  defaultEmail = 'illia.syniuhin@iterable.com',
  jwtSecret,
) {
  if (iterableSDK) {
    return iterableSDK;
  }

  try {
    if (!apiKey) {
      throw new Error('Iterable API key is required');
    }

    if (!jwtSecret) {
      throw new Error('JWT secret is required');
    }

    console.log('🔧 Iterable SDK initializing with:', {
      apiKey: `${apiKey.substring(0, 8)}...`,
      defaultEmail,
      jwtSecret: `${jwtSecret.substring(0, 8)}...`,
    });

    // Generate JWT token inline using jose
    const generateJWT = async ({email, userID}) => {
      try {
        console.log('🔐 Generating JWT for:', {email, userID, defaultEmail});

        const payload = {
          email: email || defaultEmail,
        };

        // Only add userID if it exists
        if (userID) {
          payload.userID = userID;
        }

        console.log('JWT payload:', payload);
        console.log('JWT secret length:', jwtSecret?.length);

        const secret = new TextEncoder().encode(jwtSecret);
        const token = await new jose.SignJWT(payload)
          .setProtectedHeader({alg: 'HS256'})
          .setIssuedAt()
          .setExpirationTime('1h')
          .sign(secret);

        console.log(
          '✅ JWT generated successfully, token length:',
          token?.length,
        );
        return token;
      } catch (error) {
        console.error('❌ JWT generation failed:', error);
        throw error;
      }
    };

    // Initialize SDK with configuration
    iterableSDK = initializeWithConfig({
      authToken: apiKey,
      configOptions: {
        logLevel: 'verbose',
        enableUnknownActivation: true,
        identityResolution: {
          mergeOnUnknownToKnown: true,
          replayOnVisitorToKnown: true,
        },
      },
      generateJWT,
    });

    // Set the default email
    console.log('👤 Setting default email:', defaultEmail);
    await iterableSDK.setEmail(defaultEmail);

    console.log('✅ Iterable Web SDK initialized successfully');
    return iterableSDK;
  } catch (error) {
    console.error('❌ Failed to initialize Iterable Web SDK:', error);
    throw error;
  }
}

/**
 * Get the initialized SDK instance
 */
export function getIterableSDK() {
  if (!iterableSDK) {
    throw new Error(
      'Iterable SDK not initialized. Call initializeIterableSDK() first.',
    );
  }
  return iterableSDK;
}

/**
 * Track cart update to Iterable
 * Based on cart_event.go and update_user_request.go patterns
 * 
 * Important: The SDK must be authenticated as the customer (not merchant)
 * before calling updateCart. We handle this by calling setEmail for the customer.
 */
export async function trackCartUpdate(cartData) {
  try {
    const sdk = getIterableSDK();
    
    // Get customer email from cart buyer identity
    const customerEmail = cartData?.buyerIdentity?.customer?.email;
    const customerId = cartData?.buyerIdentity?.customer?.id;

    console.log('📦 Tracking cart update with Iterable...', {
      lineCount: cartData?.lines?.nodes?.length || 0,
      customerEmail: customerEmail || 'guest',
      customerId: customerId || 'none',
    });
    
    // If customer is logged in, switch SDK to that customer's context
    // This will generate a JWT for the customer
    if (customerEmail) {
      console.log('🔄 Switching SDK context to customer:', customerEmail);
      await sdk.setEmail(customerEmail);
    } else {
      console.warn('⚠️ No customer email - cart update will use merchant context or fail');
      // For guest carts, we'd need a different approach (maybe API key only or skip tracking)
      return;
    }

    // Transform cart data to Iterable commerce items format
    const cartItems = (cartData?.lines?.nodes || []).map((line) => {
      const merchandise = line.merchandise;
      const product = merchandise.product;

      return {
        id: merchandise.id,
        sku: merchandise.sku || merchandise.id,
        name: product?.title || 'Unknown Product',
        description: product?.description || '',
        price: parseFloat(line.cost.amountPerQuantity.amount),
        quantity: line.quantity,
        imageUrl: merchandise.image?.url || '',
        url: product?.onlineStoreUrl || '',
        categories: product?.productType ? [product.productType] : [],
        dataFields: {
          grams: merchandise.weight,
          vendor: product?.vendor,
          product_id: product?.id,
          variant_id: merchandise.id,
          shopify_store_domain: window.location.hostname,
          original_price: parseFloat(
            line.cost.compareAtAmountPerQuantity?.amount ||
              line.cost.amountPerQuantity.amount,
          ),
          line_price: parseFloat(line.cost.totalAmount.amount),
          total_discount:
            line.discountAllocations?.reduce(
              (sum, d) => sum + parseFloat(d.discountedAmount.amount),
              0,
            ) || 0,
        },
      };
    });

    // Prepare payload - SDK will automatically add user context from setEmail
    const payload = {
      items: cartItems,
    };

    console.log('🚀 Sending cart update to Iterable:', {
      itemCount: cartItems.length,
      customerEmail: customerEmail || 'guest',
      items: cartItems.map((i) => ({
        id: i.id,
        name: i.name,
        quantity: i.quantity,
        price: i.price,
      })),
    });

    // Call Iterable updateCart API directly
    const result = await updateCart(payload);

    console.log('✅ Cart update sent to Iterable successfully');
    return result;
  } catch (error) {
    console.error('❌ Failed to track cart update to Iterable:', error);
    throw error;
  }
}

/**
 * Track purchase event to Iterable
 */
export async function trackPurchase(orderData) {
  try {
    console.log('💳 Tracking purchase with Iterable...');

    // Transform order data to Iterable format
    const purchaseItems = (orderData.lineItems?.edges || []).map((edge) => {
      const line = edge.node;
      const variant = line.variant;

      return {
        id: variant?.id || line.id,
        sku: variant?.sku || variant?.id,
        name: variant?.product?.title || 'Unknown Product',
        description: variant?.product?.description || '',
        price: parseFloat(line.originalUnitPrice?.amount || 0),
        quantity: line.quantity,
        imageUrl: variant?.image?.url || '',
        url: variant?.product?.onlineStoreUrl || '',
        categories: variant?.product?.productType
          ? [variant.product.productType]
          : [],
      };
    });

    const total = parseFloat(orderData.totalPrice?.amount || 0);

    // Prepare payload
    const payload = {
      items: purchaseItems,
      total,
    };

    console.log('🚀 Sending purchase to Iterable:', {
      itemCount: purchaseItems.length,
      total,
    });

    // Call Iterable trackPurchase API directly
    const result = await iterableTrackPurchase(payload);

    console.log('✅ Purchase sent to Iterable successfully');
    return result;
  } catch (error) {
    console.error('❌ Failed to track purchase to Iterable:', error);
    throw error;
  }
}
