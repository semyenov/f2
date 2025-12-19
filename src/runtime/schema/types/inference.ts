/**
 * @fileoverview Type Inference Engine
 *
 * Core type inference algorithms for deriving TypeScript types from Effect Schema AST.
 * This module provides compile-time type utilities that automatically infer TypeScript
 * types from Effect Schema definitions, enabling type-safe resolver implementations
 * without manual type definitions.
 *
 * ## Key Features
 * - Direct Schema AST → TypeScript types (no GraphQL SDL intermediate)
 * - Support for common Effect Schema patterns (Struct, String, Number, Boolean, Date, optional)
 * - Branded types and refinements support
 * - Union and enum type inference
 * - Zero runtime overhead (compile-time only)
 *
 * @example Basic type inference
 * ```typescript
 * import * as Schema from 'effect/Schema'
 * import { InferType } from '@runtime/schema/types'
 *
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   name: Schema.String,
 *   createdAt: Schema.Date
 * })
 *
 * // TypeScript type automatically inferred
 * type User = InferType<typeof UserSchema>
 * // Result: { id: string; email: string; name: string; createdAt: Date }
 * ```
 *
 * @example Optional fields
 * ```typescript
 * const ProductSchema = Schema.Struct({
 *   id: Schema.String,
 *   name: Schema.String,
 *   description: Schema.optional(Schema.String)
 * })
 *
 * type Product = InferType<typeof ProductSchema>
 * // Result: { id: string; name: string; description?: string }
 * ```
 *
 * @category Schema Processing
 */

import type * as Schema from 'effect/Schema'

/**
 * Type Inference Namespace
 *
 * Provides type-level utilities for inferring TypeScript types from Effect Schema.
 * All utilities are compile-time only (type-level), not runtime functions.
 *
 * @category Schema Processing
 */
export namespace TypeInference {
  /**
   * Infer TypeScript type from Effect Schema
   *
   * Type-level utility that derives TypeScript types directly from Effect Schema AST.
   * This is the primary type inference utility for output types (what resolvers return).
   *
   * @template TSchema - Effect Schema to infer types from
   * @returns Inferred TypeScript type matching the schema structure
   *
   * @example
   * ```typescript
   * const UserSchema = Schema.Struct({
   *   id: Schema.String,
   *   email: Schema.String
   * })
   *
   * type User = InferType<typeof UserSchema>
   * // User = { id: string; email: string }
   * ```
   *
   * @category Type Inference
   */
  export type InferType<TSchema extends Schema.Schema.Any> = Schema.Schema.Type<TSchema>

  /**
   * Infer TypeScript input type from Effect Schema
   *
   * Type-level utility that derives TypeScript input types from Effect Schema AST.
   * This is useful for resolver arguments and mutation inputs.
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
  export type InferInput<TSchema extends Schema.Schema.Any> = Schema.Schema.Encoded<TSchema>

  /**
   * Infer resolver argument types from GraphQL query/mutation definitions
   *
   * Type-level utility that extracts argument types from GraphQL query/mutation
   * definitions in the schema. This enables type-safe resolver argument inference.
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
  export type InferResolverArgs<TSchema extends Schema.Schema.Any> = InferInput<TSchema>

  /**
   * Infer resolver return type from Effect Schema
   *
   * Type-level utility that extracts the expected return type for a resolver
   * based on the schema field type. This enables compile-time validation
   * of resolver return types.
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
  export type InferResolverReturn<TSchema extends Schema.Schema.Any> = InferType<TSchema>

  /**
   * Infer entity reference type from key fields
   *
   * Type-level utility that creates a reference type containing only the key fields
   * needed for entity resolution. This is used for type-safe entity reference resolvers.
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
  > = Pick<Schema.Schema.Type<TSchema>, TKeys[number]>
}

