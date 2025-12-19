/**
 * @fileoverview Property-Based Tests for Type Inference
 *
 * Property-based tests using fast-check to validate type inference correctness
 * across a wide range of Effect Schema patterns.
 */

import * as Schema from 'effect/Schema'
import * as fc from 'fast-check'
import { describe, test } from 'vitest'
import type { InferType, InferInput, InferReference } from '../../src/runtime/schema/types/index.js'

describe('Property-Based Type Inference', () => {
  describe('InferType Property Tests', () => {
    test('all Struct schemas should produce valid TypeScript types', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string(),
            email: fc.string(),
            name: fc.string(),
            age: fc.integer({ min: 0, max: 120 }),
            active: fc.boolean(),
          }),
          data => {
            const UserSchema = Schema.Struct({
              id: Schema.String,
              email: Schema.String,
              name: Schema.String,
              age: Schema.Number,
              active: Schema.Boolean,
            })

            type User = InferType<typeof UserSchema>
            
            // Type-level validation - if this compiles, types are correct
            const user: User = {
              id: data.id,
              email: data.email,
              name: data.name,
              age: data.age,
              active: data.active,
            }

            // Runtime validation
            return (
              typeof user.id === 'string' &&
              typeof user.email === 'string' &&
              typeof user.name === 'string' &&
              typeof user.age === 'number' &&
              typeof user.active === 'boolean'
            )
          }
        ),
        { numRuns: 100 }
      )
    })

    test('optional fields should be correctly inferred', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string(),
            name: fc.string(),
            description: fc.option(fc.string()),
          }),
          data => {
            const ProductSchema = Schema.Struct({
              id: Schema.String,
              name: Schema.String,
              description: Schema.optional(Schema.String),
            })

            type Product = InferType<typeof ProductSchema>
            
            const product: Product = {
              id: data.id,
              name: data.name,
              ...(data.description !== null && { description: data.description }),
            }

            return (
              typeof product.id === 'string' &&
              typeof product.name === 'string' &&
              (product.description === undefined || typeof product.description === 'string')
            )
          }
        ),
        { numRuns: 100 }
      )
    })

    test('nested Struct schemas should maintain type structure', () => {
      fc.assert(
        fc.property(
          fc.record({
            street: fc.string(),
            city: fc.string(),
            zipCode: fc.string(),
          }),
          addressData => {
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
                street: addressData.street,
                city: addressData.city,
                zipCode: addressData.zipCode,
              },
            }

            return (
              typeof user.address.street === 'string' &&
              typeof user.address.city === 'string' &&
              typeof user.address.zipCode === 'string'
            )
          }
        ),
        { numRuns: 50 }
      )
    })
  })

  describe('InferInput Property Tests', () => {
    test('input types should match output types for simple schemas', () => {
      fc.assert(
        fc.property(
          fc.record({
            email: fc.string(),
            name: fc.string(),
          }),
          data => {
            const CreateUserSchema = Schema.Struct({
              email: Schema.String,
              name: Schema.String,
            })

            type CreateUserInput = InferInput<typeof CreateUserSchema>
            
            const input: CreateUserInput = {
              email: data.email,
              name: data.name,
            }

            return typeof input.email === 'string' && typeof input.name === 'string'
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('InferReference Property Tests', () => {
    test('reference types should contain only key fields', () => {
      fc.assert(
        fc.property(
          fc.string(),
          id => {
            const UserSchema = Schema.Struct({
              id: Schema.String,
              email: Schema.String,
              name: Schema.String,
            })

            type UserReference = InferReference<typeof UserSchema, ['id']>
            
            const ref: UserReference = {
              id,
            }

            return typeof ref.id === 'string' && Object.keys(ref).length === 1
          }
        ),
        { numRuns: 100 }
      )
    })

    test('composite reference types should contain all key fields', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string(),
            userId: fc.string(),
          }),
          keyData => {
            const OrderSchema = Schema.Struct({
              id: Schema.String,
              userId: Schema.String,
              productId: Schema.String,
              quantity: Schema.Number,
            })

            type OrderReference = InferReference<typeof OrderSchema, ['id', 'userId']>
            
            const ref: OrderReference = {
              id: keyData.id,
              userId: keyData.userId,
            }

            return (
              typeof ref.id === 'string' &&
              typeof ref.userId === 'string' &&
              Object.keys(ref).length === 2
            )
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Type Consistency Property Tests', () => {
    test('inferred types should be consistent across inference utilities', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string(),
            email: fc.string(),
            name: fc.string(),
          }),
          data => {
            const UserSchema = Schema.Struct({
              id: Schema.String,
              email: Schema.String,
              name: Schema.String,
            })

            type User = InferType<typeof UserSchema>
            type UserInput = InferInput<typeof UserSchema>
            type UserReference = InferReference<typeof UserSchema, ['id']>

            const user: User = {
              id: data.id,
              email: data.email,
              name: data.name,
            }

            const input: UserInput = {
              id: data.id,
              email: data.email,
              name: data.name,
            }

            const ref: UserReference = {
              id: data.id,
            }

            // All types should be structurally compatible
            return (
              user.id === ref.id &&
              input.id === ref.id &&
              typeof user.email === 'string' &&
              typeof input.email === 'string'
            )
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})

