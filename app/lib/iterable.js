import { initialize, updateCart } from '@iterable/web-sdk';

// Initialize Iterable SDK
let iterableSDK = null;

/**
 * Initialize the Iterable SDK with your API key and JWT generator
 * @param {string} apiKey - Your Iterable API key
 * @param {Function} jwtGenerator - Function to generate JWT tokens
 */
export function initializeIterable(apiKey, jwtGenerator) {
  if (!iterableSDK) {
    iterableSDK = initialize(apiKey, jwtGenerator);
  }
  return iterableSDK;
}

/**
 * Set user email for Iterable tracking
 * @param {string} email - User's email address
 */
export async function setIterableUser(email) {
  if (!iterableSDK) {
    console.warn('Iterable SDK not initialized');
    return;
  }
  
  try {
    await iterableSDK.setEmail(email);
  } catch (error) {
    console.error('Failed to set Iterable user:', error);
  }
}

/**
 * Track cart updates to Iterable
 * @param {Array} cartItems - Array of cart items
 */
export async function trackCartUpdate(cartItems) {
  if (!iterableSDK) {
    console.warn('Iterable SDK not initialized');
    return;
  }

  try {
    // Transform Shopify cart items to Iterable format
    const iterableItems = cartItems.map(item => ({
      id: item.merchandise?.product?.id || item.id,
      sku: item.merchandise?.sku || '',
      name: item.merchandise?.product?.title || item.title,
      description: item.merchandise?.product?.description || '',
      categories: item.merchandise?.product?.productType ? [item.merchandise.product.productType] : [],
      price: parseFloat(item.cost?.totalAmount?.amount || item.price || 0),
      quantity: item.quantity || 1,
      imageUrl: item.merchandise?.image?.url || '',
      url: item.merchandise?.product?.handle ? `/products/${item.merchandise.product.handle}` : '',
      dataFields: {
        variantId: item.merchandise?.id,
        variantTitle: item.merchandise?.title,
        vendor: item.merchandise?.product?.vendor,
      }
    }));

    console.log('🚀 Attempting to send cart update to Iterable API...');
    
    const response = await updateCart({
      items: iterableItems
    });

    console.log('✅ Cart update successfully sent to Iterable:', iterableItems);
    console.log('📡 Iterable API response:', response);
  } catch (error) {
    console.error('❌ Failed to track cart update to Iterable:', error);
    console.error('🔍 Error details:', error.response?.data || error.message);
    
    // In development, show what would happen
    if (error.response?.status === 401 || error.response?.status === 403) {
      console.warn('🚧 Development mode: JWT authentication failed (expected in dev)');
      console.log('📝 Cart data that would be sent in production:', iterableItems);
    }
  }
}

/**
 * Track purchase to Iterable
 * @param {Object} order - Order/purchase data
 */
export async function trackPurchase(order) {
  if (!iterableSDK) {
    console.warn('Iterable SDK not initialized');
    return;
  }

  try {
    const { trackPurchase } = await import('@iterable/web-sdk');
    
    const iterableItems = order.items.map(item => ({
      id: item.merchandise?.product?.id || item.id,
      sku: item.merchandise?.sku || '',
      name: item.merchandise?.product?.title || item.title,
      description: item.merchandise?.product?.description || '',
      categories: item.merchandise?.product?.productType ? [item.merchandise.product.productType] : [],
      price: parseFloat(item.cost?.totalAmount?.amount || item.price || 0),
      quantity: item.quantity || 1,
      imageUrl: item.merchandise?.image?.url || '',
      url: item.merchandise?.product?.handle ? `/products/${item.merchandise.product.handle}` : '',
    }));

    await trackPurchase({
      items: iterableItems,
      total: parseFloat(order.total || 0),
      id: order.id,
      dataFields: {
        orderNumber: order.orderNumber,
        currency: order.currencyCode,
      }
    });

    console.log('Purchase tracked to Iterable:', order);
  } catch (error) {
    console.error('Failed to track purchase to Iterable:', error);
  }
}
