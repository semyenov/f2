/**
 * @fileoverview Unit Tests for Type-Safe Entity Builder Methods
 *
 * Tests for the new type-safe methods added to FederationEntityBuilder:
 * - withTypeSafeReferenceResolver
 * - withTypeSafeFieldResolver
 */

import { createEntityBuilder } from '@runtime/core'
import * as Effect from 'effect/Effect'
import * as Schema from 'effect/Schema'
import { describe, expect, it } from 'vitest'
import type { InferType } from '../../../src/runtime/schema/types/index.js'

describe('Type-Safe Entity Builder Methods', () => {
  const UserSchema = Schema.Struct({
    id: Schema.String,
    email: Schema.String,
    name: Schema.String,
  })

  type User = InferType<typeof UserSchema>

  describe('withTypeSafeReferenceResolver', () => {
    it('should create entity with type-safe reference resolver', async () => {
      const mockUser: User = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
      }

      const builder = createEntityBuilder('User', UserSchema, ['id'])
        .withTypeSafeReferenceResolver((ref, _context) => {
          // ref is automatically typed as { id: string }
          expect(typeof ref.id).toBe('string')
          
          // Return type is validated against UserSchema
          return Effect.succeed(mockUser)
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
      expect(entity.keys).toBeDefined()
    })

    it('should provide type-safe reference with correct key fields', async () => {
      const builder = createEntityBuilder('User', UserSchema, ['id'])
        .withTypeSafeReferenceResolver((ref, _context) => {
          // TypeScript should infer ref as { id: string }
          const referenceId: string = ref.id
          expect(typeof referenceId).toBe('string')

          return Effect.succeed({
            id: ref.id,
            email: `user-${ref.id}@example.com`,
            name: 'Test User',
          })
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
    })

    it('should validate return type matches schema', async () => {
      const builder = createEntityBuilder('User', UserSchema, ['id'])
        .withTypeSafeReferenceResolver((ref, _context) => {
          // Return type must match UserSchema structure
          return Effect.succeed({
            id: ref.id,
            email: 'test@example.com',
            name: 'Test User',
            // TypeScript will error if we add extra fields or miss required fields
          })
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
    })

    it('should work with composite keys', async () => {
      const OrderSchema = Schema.Struct({
        id: Schema.String,
        userId: Schema.String,
        productId: Schema.String,
        quantity: Schema.Number,
      })

      const builder = createEntityBuilder('Order', OrderSchema, ['id', 'userId'])
        .withTypeSafeReferenceResolver((ref, _context) => {
          // ref should be typed as { id: string; userId: string }
          expect(typeof ref.id).toBe('string')
          expect(typeof ref.userId).toBe('string')

          return Effect.succeed({
            id: ref.id,
            userId: ref.userId,
            productId: 'product-123',
            quantity: 5,
          })
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('Order')
    })
  })

  describe('withTypeSafeFieldResolver', () => {
    it('should create entity with type-safe field resolver', async () => {
      const builder = createEntityBuilder('User', UserSchema, ['id'])
        .withTypeSafeFieldResolver('email', (user, _args, _context) => {
          // user is typed as User
          // Return type must be string (matching Schema.String)
          return Effect.succeed(user.email.toUpperCase())
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
    })

    it('should validate field resolver return types', async () => {
      const builder = createEntityBuilder('User', UserSchema, ['id'])
        .withTypeSafeFieldResolver('name', (user, _args, _context) => {
          // Return type must match the field type (string)
          return Effect.succeed(`Name: ${user.name}`)
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
    })

    it('should work with optional fields', async () => {
      const ProductSchema = Schema.Struct({
        id: Schema.String,
        name: Schema.String,
        description: Schema.optional(Schema.String),
      })

      const builder = createEntityBuilder('Product', ProductSchema, ['id'])
        .withTypeSafeFieldResolver('description', (product, _args, _context) => {
          // Return type must be string | undefined (matching optional Schema.String)
          return Effect.succeed(product.description ?? 'No description')
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('Product')
    })
  })

  describe('Backward Compatibility', () => {
    it('should maintain backward compatibility with existing methods', async () => {
      const builder = createEntityBuilder('User', UserSchema, ['id'])
        // Old method still works
        .withReferenceResolver((ref: any) => Effect.succeed({
          id: ref.id,
          email: 'test@example.com',
          name: 'Test User',
        }))
        // New type-safe method works alongside
        .withTypeSafeFieldResolver('email', (user, _args, _context) => {
          return Effect.succeed(user.email)
        })

      const entityEffect = builder.build()
      const entity = await Effect.runPromise(entityEffect)

      expect(entity.typename).toBe('User')
    })
  })
})

