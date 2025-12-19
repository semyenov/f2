/**
 * @fileoverview Unit Tests for Type Utilities
 *
 * Tests for public type utility exports that provide convenient type inference.
 */

import * as Schema from 'effect/Schema'
import { describe, expect, it } from 'vitest'
import type { InferType, InferInput, InferReference } from '../../../../../src/runtime/schema/types/index.js'

describe('Type Utilities', () => {
  describe('Public API', () => {
    it('should export InferType utility', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
      })

      type User = InferType<typeof UserSchema>
      
      const user: User = {
        id: '123',
        email: 'test@example.com',
      }

      expect(user).toBeDefined()
    })

    it('should export InferInput utility', () => {
      const CreateUserSchema = Schema.Struct({
        email: Schema.String,
        name: Schema.String,
      })

      type CreateUserInput = InferInput<typeof CreateUserSchema>
      
      const input: CreateUserInput = {
        email: 'test@example.com',
        name: 'Test User',
      }

      expect(input).toBeDefined()
    })

    it('should export InferReference utility', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
        name: Schema.String,
      })

      type UserReference = InferReference<typeof UserSchema, ['id']>
      
      const ref: UserReference = {
        id: '123',
      }

      expect(ref).toBeDefined()
    })
  })

  describe('Type Consistency', () => {
    it('should maintain type consistency across utilities', () => {
      const UserSchema = Schema.Struct({
        id: Schema.String,
        email: Schema.String,
        name: Schema.String,
      })

      type User = InferType<typeof UserSchema>
      type UserInput = InferInput<typeof UserSchema>
      type UserReference = InferReference<typeof UserSchema, ['id']>

      // All types should be compatible with their schemas
      const user: User = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
      }

      const input: UserInput = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
      }

      const ref: UserReference = {
        id: '123',
      }

      expect(user.id).toBe(ref.id)
      expect(input.id).toBe(ref.id)
    })
  })
})

