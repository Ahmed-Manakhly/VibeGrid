# ⚡ VibeGrid Performance Architecture: Enterprise Redis Cache & Locking Engine

> **Standards:** Clean Architecture Port/Adapter Pattern, Single-Flight Promise Deduplication, Distributed Locking, Sliding Window Rate Limiting  
> **Source Component:** `src/shared/infrastructure/cache/RedisCacheService.ts` & `src/shared/application/ports/ICacheService.ts`

---

## 1. Architectural Role: The Multi-Layer Caching Engine

VibeGrid implements a tiered performance strategy. While Next.js 14 provides static page generation and path-based revalidation (`revalidatePath`), high-throughput dynamic surfaces (e.g. user home feeds, dilemma poll state, rate limiting, and real-time chat sessions) demand a dedicated low-latency memory cache.

```mermaid
flowchart TD
    Client["Client / Server Action Ingress"] --> BFF["Next.js BFF Application Layer"]
    BFF -->|ICacheService Port| CacheService["RedisCacheService\n(Adapter)"]
    
    subgraph Engine["RedisCacheService Core Capabilities"]
        SingleFlight["Single-Flight In-Memory Deduplication\n(Stampede / Thundering Herd Guard)"]
        Jitter["±10% Randomized TTL Jitter\n(Eviction Wave Shield)"]
        DistLock["Distributed Mutex Lock\n(Atomic Lua Script NX/PX)"]
        SlidingLimit["Sliding Window Rate Limiter\n(Sorted Set Lua Script)"]
        FailOpen["Graceful Fail-Open Guard\n(Pass-Through on Redis Down)"]
    end
    
    CacheService --> Engine
    Engine -->|Cache Hit| RedisServer[("Redis 7 In-Memory Store")]
    Engine -->|Cache Miss / Fail-Open| Postgres[("PostgreSQL 16 Primary DB")]
```

---

## 2. Cache Stampede & Thundering Herd Defense

When a hot cache key expires under heavy traffic (e.g., thousands of users refreshing the main feed simultaneously), naive implementations trigger thousands of parallel database queries. This is the classic **Thundering Herd / Cache Stampede problem**.

### The Single-Flight Promise Pattern:
`RedisCacheService` implements an in-memory `Map<string, Promise<any>>` to collapse concurrent cache misses for the same key into a single asynchronous database query:

```typescript
// Excerpt from src/shared/infrastructure/cache/RedisCacheService.ts
public async getOrSet<T>(
  key: string,
  loader: () => Promise<T>,
  options?: GetOrSetOptions
): Promise<T> {
  // 1. Check existing Redis value
  const cached = await this.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // 2. Stampede Guard: Join in-flight loader if another request is already fetching
  if (this.inFlightPromises.has(key)) {
    return this.inFlightPromises.get(key)!;
  }

  // 3. Initiate single promise and register in flight
  const promise = (async () => {
    try {
      const fresh = await loader();
      const baseTtl = options?.ttlSeconds || 300;
      const finalTtl = options?.enableJitter !== false ? this.applyJitter(baseTtl) : baseTtl;
      await this.set(key, fresh, finalTtl);
      return fresh;
    } finally {
      // 4. Clean up in-flight tracker upon completion
      this.inFlightPromises.delete(key);
    }
  })();

  this.inFlightPromises.set(key, promise);
  return promise;
}
```

---

## 3. TTL Jitter Algorithm (Eviction Storm Shield)

Bulk cache warmers and simultaneous database seedings often write hundreds of records with identical TTLs (e.g. exactly 300 seconds). Without jitter, all keys expire in the exact same millisecond, creating periodic database load spikes.

### Implementation:
```typescript
private applyJitter(ttlSeconds: number): number {
  const jitter = Math.floor(Math.random() * (ttlSeconds * 0.1)); // 10% jitter window
  return Math.max(1, ttlSeconds + (Math.random() > 0.5 ? jitter : -jitter));
}
```
*Result:* A 300-second TTL smoothly distributes key expirations across 270 to 330 seconds, maintaining steady, flat database CPU utilization.

---

## 4. Distributed Locking with Atomic Lua Scripts

For operations requiring strict mutual exclusion across multiple BFF instances (e.g. accepting an answer on a question, minting rewards, or executing database transactions), `RedisCacheService` provides distributed mutex locks.

### Lock Acquisition:
```typescript
public async acquireLock(
  lockKey: string,
  lockOwnerToken: string,
  options?: LockOptions
): Promise<boolean> {
  if (!this.client) return false;
  const ttlMs = options?.ttlMs || 10000;
  try {
    // PX: Millisecond expiration | NX: Set only if key does NOT exist
    const result = await this.client.set(lockKey, lockOwnerToken, 'PX', ttlMs, 'NX');
    return result === 'OK';
  } catch (err: unknown) {
    this.logger.warn(`[RedisCacheService] Acquire lock failed for [${lockKey}]`, { lockKey, error: err });
    return false;
  }
}
```

### Safe Atomic Release (Lua Script):
To prevent an instance from accidentally deleting a lock that expired and was re-acquired by another worker, the release is executed via an atomic Lua script that compares the owner token:

```lua
-- Atomically verify ownership before deletion
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
```

---

## 5. Distributed Sliding-Window Rate Limiting

To enforce rate limits across clustered BFF instances, VibeGrid executes atomic Lua scripts on Redis Sorted Sets (`ZSET`).

### Algorithm Mechanics:
1. `ZREMRANGEBYSCORE`: Removes requests outside the sliding window (`currentTime - windowMs`).
2. `ZCARD`: Counts remaining requests in the active window.
3. If count $\ge$ `limit`: Rejects request with retry-after header.
4. `ZADD`: Records timestamp of allowed request and sets key expiration (`PEXPIRE`).

```lua
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local clearBefore = now - window

redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
local currentRequests = redis.call('ZCARD', key)

if currentRequests < limit then
    redis.call('ZADD', key, now, now)
    redis.call('PEXPIRE', key, window)
    return {1, limit - currentRequests - 1}
else
    return {0, 0}
end
```

---

## 6. Fail-Open Architecture & Graceful Degradation

If the Redis container crashes, undergoes maintenance, or encounters network partitions:
1. Every method in `RedisCacheService` is wrapped in non-blocking `try/catch` blocks.
2. Redis connection errors are logged as warnings via `PinoLogger`.
3. In `getOrSet`, a Redis failure causes an immediate fallback to execute the underlying `loader()` directly from PostgreSQL.
4. **Zero Downtime:** The web application and Server Actions continue functioning normally without throwing 500 errors to users.
