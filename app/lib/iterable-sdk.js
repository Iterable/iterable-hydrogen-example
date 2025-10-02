/**
 * Iterable Web SDK Integration
 * Handles SDK initialization and cart tracking
 */

import {initializeWithConfig, updateCart} from '@iterable/web-sdk';
import * as jose from 'jose';

let iterableSDK = null;

/**
 * Initialize Iterable Web SDK (client-side only)
 * Should be called once when the app starts in the browser
 * @param {string} apiKey - Iterable API key
 * @param {string} jwtSecret - JWT secret for signing tokens
 */
export async function initializeIterableSDK(apiKey, jwtSecret) {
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
      jwtSecret: `${jwtSecret.substring(0, 8)}...`,
    });

    // Generate JWT token inline using jose
    const generateJWT = async ({email, userID}) => {
      try {
        console.log('🔐 Generating JWT for:', {email, userID});

        const payload = {email};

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
 * Important: Customer email is REQUIRED. We call setEmail to authenticate
 * the SDK as the customer before tracking their cart.
 *
 * @param {Object} cartData - Cart data from Shopify
 * @param {string} customerEmail - Customer email from authenticated session
 * @param {string} campaignId - Iterable campaign ID from URL params
 * @param {string} templateId - Iterable template ID from URL params
 */
export async function trackCartUpdate(
  cartData,
  customerEmail,
  campaignId,
  templateId,
) {
  try {
    const sdk = getIterableSDK();

    // Customer email is REQUIRED - skip if not present
    if (!customerEmail) {
      console.log(
        '⏭️  Skipping cart update - no customer email (user not logged in)',
      );
      return;
    }

    console.log('📦 Tracking cart update with Iterable...', {
      customerEmail,
      lineCount: cartData?.lines?.nodes?.length || 0,
      campaignId: campaignId || 'none',
      templateId: templateId || 'none',
    });

    // Set customer email in SDK (this generates JWT and authenticates)
    console.log('🔄 Setting customer email in SDK:', customerEmail);
    await sdk.setEmail(customerEmail);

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

    // Prepare payload with user data fields for campaign/template attribution
    // SDK automatically adds user context from setEmail above
    const payload = {
      items: cartItems,
    };
    
    // Add campaign/template IDs to user dataFields if present
    if (campaignId || templateId) {
      payload.user = {
        dataFields: {},
      };
      
      if (campaignId) {
        payload.user.dataFields.campaignId = parseInt(campaignId, 10);
      }
      
      if (templateId) {
        payload.user.dataFields.templateId = parseInt(templateId, 10);
      }
      
      console.log('📊 Adding attribution to user profile:', {
        campaignId: payload.user.dataFields.campaignId || 'none',
        templateId: payload.user.dataFields.templateId || 'none',
      });
    }

    console.log('🚀 Sending cart update to Iterable:', {
      itemCount: cartItems.length,
      customerEmail,
      userDataFields: payload.user?.dataFields || 'none',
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
