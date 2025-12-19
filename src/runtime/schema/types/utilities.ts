/**
 * @fileoverview Public Type Utilities
 *
 * Public type-level utilities for type inference from Effect Schema.
 * These utilities provide convenient type aliases for common type inference patterns.
 *
 * @example Basic usage
 * ```typescript
 * import { InferType, InferInput } from '@runtime/schema/types'
 * import * as Schema from 'effect/Schema'
 *
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String
 * })
 *
 * type User = InferType<typeof UserSchema>
 * type CreateUserInput = InferInput<typeof UserSchema>
 * ```
 *
 * @category Schema Processing
 */

import type * as Schema from 'effect/Schema'
import type { TypeInference } from './inference.js'

/**
 * Infer TypeScript type from Effect Schema
 *
 * Convenience type alias for `TypeInference.InferType`.
 * Derives TypeScript types directly from Effect Schema AST.
 *
 * @template TSchema - Effect Schema to infer types from
 * @returns Inferred TypeScript type matching the schema structure
 *
 * @example
 * ```typescript
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   createdAt: Schema.Date
 * })
 *
 * type User = InferType<typeof UserSchema>
 * // User = { id: string; email: string; createdAt: Date }
 * ```
 *
 * @category Type Inference
 */
export type InferType<TSchema extends Schema.Schema.Any> = TypeInference.InferType<TSchema>

/**
 * Infer TypeScript input type from Effect Schema
 *
 * Convenience type alias for `TypeInference.InferInput`.
 * Derives TypeScript input types from Effect Schema AST.
 *
 * @template TSchema - Effect Schema to infer input types from
 * @returns Inferred TypeScript input type matching the schema structure
 *
 * @example
 * ```typescript
 * const CreateUserSchema = Schema.Struct({
 *   email: Schema.String,
 *   name: Schema.String
 * })
 *
 * type CreateUserInput = InferInput<typeof CreateUserSchema>
 * // CreateUserInput = { email: string; name: string }
 * ```
 *
 * @category Type Inference
 */
export type InferInput<TSchema extends Schema.Schema.Any> = TypeInference.InferInput<TSchema>

/**
 * Infer resolver argument types from GraphQL query/mutation definitions
 *
 * Convenience type alias for `TypeInference.InferResolverArgs`.
 * Extracts argument types from GraphQL query/mutation definitions.
 *
 * @template TSchema - Effect Schema representing GraphQL query/mutation arguments
 * @returns Inferred TypeScript type for resolver arguments
 *
 * @example
 * ```typescript
 * const GetUserArgsSchema = Schema.Struct({
 *   id: Schema.String
 * })
 *
 * type GetUserArgs = InferResolverArgs<typeof GetUserArgsSchema>
 * // GetUserArgs = { id: string }
 * ```
 *
 * @category Type Inference
 */
export type InferResolverArgs<TSchema extends Schema.Schema.Any> =
  TypeInference.InferResolverArgs<TSchema>

/**
 * Infer resolver return type from Effect Schema
 *
 * Convenience type alias for `TypeInference.InferResolverReturn`.
 * Extracts the expected return type for a resolver based on the schema field type.
 *
 * @template TSchema - Effect Schema representing the resolver return type
 * @returns Inferred TypeScript type that resolver must return
 *
 * @example
 * ```typescript
 * const UserEmailSchema = Schema.String
 *
 * type UserEmailReturn = InferResolverReturn<typeof UserEmailSchema>
 * // UserEmailReturn = string
 * ```
 *
 * @category Type Inference
 */
export type InferResolverReturn<TSchema extends Schema.Schema.Any> =
  TypeInference.InferResolverReturn<TSchema>

/**
 * Infer entity reference type from key fields
 *
 * Convenience type alias for `TypeInference.InferReference`.
 * Creates a reference type containing only the key fields needed for entity resolution.
 *
 * @template TSchema - Effect Schema for the entity
 * @template TKeys - Array of key field names
 * @returns Type containing only the specified key fields
 *
 * @example
 * ```typescript
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   name: Schema.String
 * })
 *
 * type UserReference = InferReference<typeof UserSchema, ['id']>
 * // UserReference = { id: string }
 * ```
 *
 * @category Type Inference
 */
export type InferReference<
  TSchema extends Schema.Schema.Any,
  TKeys extends ReadonlyArray<keyof Schema.Schema.Type<TSchema>>
> = TypeInference.InferReference<TSchema, TKeys>

