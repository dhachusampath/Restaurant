import { redisClient } from '../config/redis.js';

interface MenuItem {
  id: string;
  name: string;
  price: string;
}

// Simulated Primary Database Query
async function fetchMenuFromDatabase(category: string): Promise<MenuItem[]> {
  console.log(`[Database query] Fetching category "${category}" from primary DB...`);
  
  if (category.toLowerCase() === 'beverages') {
    return [
      { id: '1', name: 'Cold Coffee', price: '120' },
      { id: '2', name: 'Lemon Ice Tea', price: '90' }
    ];
  } else if (category.toLowerCase() === 'pizzas') {
    return [
      { id: '3', name: 'Margherita Pizza', price: '349' },
      { id: '4', name: 'Farmhouse Pizza', price: '429' }
    ];
  }
  else if(category.toLowerCase() === 'desserts'){
    return[{
      id:'5',name:'Cake',price:'788'
    },{
      id:'6',name:'Black Dessert',price:'900'
    }]
  }
  return [];
}

// Cache-Aside Pattern Implementation
export async function getMenuByCategory(category: string): Promise<MenuItem[]> {
  const cacheKey = `cache:menu:category:${category.toLowerCase()}`;

  // Step 1: Check Redis Cache
  console.log(`[Redis Cache] Checking cache for key: ${cacheKey}`);
  const cachedData = await redisClient.get(cacheKey);
  
  if (cachedData) {
    console.log(`[Cache HIT] Returning menu for "${category}" directly from Redis.`);
    return JSON.parse(cachedData);
  }

  // Step 2: Cache Miss - Query Database
  console.log(`[Cache Miss] Data not found in Redis. Querying database...`);
  const dbItems = await fetchMenuFromDatabase(category);
  
  if (dbItems.length === 0) {
    return [];
  }

  // Step 3: Populate Cache with TTL (Time To Live of 60 seconds)
  await redisClient.setEx(cacheKey, 60, JSON.stringify(dbItems));
  console.log(`[Redis Cache] Saved category "${category}" to cache with 60s TTL.`);
  
  return dbItems;
}