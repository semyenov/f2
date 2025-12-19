/**
 * @fileoverview Unit Tests for Type Inference
 *
 * Tests for type inference utilities that derive TypeScript types from Effect Schema.
 * These tests validate that type inference works correctly for common schema patterns.
 */

import * as Schema from 'effect/Schema'
import { describe, expect, it } from 'vitest'
import type { InferType, InferInput, InferReference, InferResolverArgs, InferResolverReturn } from '../../../../../src/runtime/schema/types/index.js'

describe('Type Inference', () => {
  describe('InferType', () => {
    it('should infer types from Struct schema', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
        name: Schema.String,
      })

      type User = InferType<typeof UserSchema>
      
      // Type-level test - if this compiles, the type is correct
      const user: User = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
      }

      expect(user.id).toBe('123')
      expect(user.email).toBe('test@example.com')
      expect(user.name).toBe('Test User')
    })

    it('should infer types with optional fields', () => {
      const ProductSchema = Schema.Struct({
        id: Schema.String,
        name: Schema.String,
        description: Schema.optional(Schema.String),
      })

      type Product = InferType<typeof ProductSchema>
      
      const product: Product = {
        id: '123',
        name: 'Test Product',
        // description is optional
      }

      expect(product.id).toBe('123')
      expect(product.name).toBe('Test Product')
      expect(product.description).toBeUndefined()
    })

    it('should infer types with Date fields', () => {
      const EventSchema = Schema.Struct({
        id: Schema.String,
        name: Schema.String,
        createdAt: Schema.Date,
      })

      type Event = InferType<typeof EventSchema>
      
      const event: Event = {
        id: '123',
        name: 'Test Event',
        createdAt: new Date('2024-01-01'),
      }

      expect(event.createdAt).toBeInstanceOf(Date)
    })

    it('should infer types with Number fields', () => {
      const OrderSchema = Schema.Struct({
        id: Schema.String,
        total: Schema.Number,
        quantity: Schema.Number,
      })

      type Order = InferType<typeof OrderSchema>
      
      const order: Order = {
        id: '123',
        total: 99.99,
        quantity: 5,
      }

      expect(typeof order.total).toBe('number')
      expect(typeof order.quantity).toBe('number')
    })

    it('should infer types with Boolean fields', () => {
      const FeatureSchema = Schema.Struct({
        id: Schema.String,
        enabled: Schema.Boolean,
      })

      type Feature = InferType<typeof FeatureSchema>
      
      const feature: Feature = {
        id: '123',
        enabled: true,
      }

      expect(typeof feature.enabled).toBe('boolean')
    })

    it('should infer types with nested Structs', () => {
      const AddressSchema = Schema.Struct({
        street: Schema.String,
        city: Schema.String,
        zipCode: Schema.String,
      })

      const UserSchema = Schema.Struct({
        id: Schema.String,
        name: Schema.String,
        address: AddressSchema,
      })

      type User = InferType<typeof UserSchema>
      
      const user: User = {
        id: '123',
        name: 'Test User',
        address: {
          street: '123 Main St',
          city: 'Anytown',
          zipCode: '12345',
        },
      }

      expect(user.address.street).toBe('123 Main St')
      expect(user.address.city).toBe('Anytown')
    })
  })

  describe('InferInput', () => {
    it('should infer input types from Struct schema', () => {
      const CreateUserSchema = Schema.Struct({
        email: Schema.String,
        name: Schema.String,
      })

      type CreateUserInput = InferInput<typeof CreateUserSchema>
      
      const input: CreateUserInput = {
        email: 'test@example.com',
        name: 'Test User',
      }

      expect(input.email).toBe('test@example.com')
      expect(input.name).toBe('Test User')
    })

    it('should handle optional input fields', () => {
      const UpdateUserSchema = Schema.Struct({
        email: Schema.optional(Schema.String),
        name: Schema.optional(Schema.String),
      })

      type UpdateUserInput = InferInput<typeof UpdateUserSchema>
      
      const input: UpdateUserInput = {
        email: 'test@example.com',
        // name is optional
      }

      expect(input.email).toBe('test@example.com')
      expect(input.name).toBeUndefined()
    })
  })

  describe('InferResolverArgs', () => {
    it('should infer resolver argument types', () => {
      const GetUserArgsSchema = Schema.Struct({
        id: Schema.String,
      })

      type GetUserArgs = InferResolverArgs<typeof GetUserArgsSchema>
      
      const args: GetUserArgs = {
        id: '123',
      }

      expect(args.id).toBe('123')
    })

    it('should infer complex resolver argument types', () => {
      const SearchArgsSchema = Schema.Struct({
        query: Schema.String,
        limit: Schema.optional(Schema.Number),
        offset: Schema.optional(Schema.Number),
      })

      type SearchArgs = InferResolverArgs<typeof SearchArgsSchema>
      
      const args: SearchArgs = {
        query: 'test',
        limit: 10,
        // offset is optional
      }

      expect(args.query).toBe('test')
      expect(args.limit).toBe(10)
    })
  })

  describe('InferResolverReturn', () => {
    it('should infer resolver return types for String', () => {
      const EmailSchema = Schema.String

      type EmailReturn = InferResolverReturn<typeof EmailSchema>
      
      const result: EmailReturn = 'test@example.com'

      expect(typeof result).toBe('string')
      expect(result).toBe('test@example.com')
    })

    it('should infer resolver return types for Struct', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
      })

      type UserReturn = InferResolverReturn<typeof UserSchema>
      
      const result: UserReturn = {
        id: '123',
        email: 'test@example.com',
      }

      expect(result.id).toBe('123')
      expect(result.email).toBe('test@example.com')
    })
  })

  describe('InferReference', () => {
    it('should infer reference type from key fields', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
        name: Schema.String,
      })

      type UserReference = InferReference<typeof UserSchema, ['id']>
      
      const ref: UserReference = {
        id: '123',
        // Only id is required for reference
      }

      expect(ref.id).toBe('123')
    })

    it('should infer composite reference type', () => {
      const OrderSchema = Schema.Struct({
        id: Schema.String,
        userId: Schema.String,
        productId: Schema.String,
        quantity: Schema.Number,
      })

      type OrderReference = InferReference<typeof OrderSchema, ['id', 'userId']>
      
      const ref: OrderReference = {
        id: '123',
        userId: '456',
        // Only id and userId are required for reference
      }

      expect(ref.id).toBe('123')
      expect(ref.userId).toBe('456')
    })
  })
})

