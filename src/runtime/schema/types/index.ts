/**
 * @fileoverview Type Inference Module Exports
 *
 * Barrel exports for type inference functionality.
 * Provides type-level utilities for deriving TypeScript types from Effect Schema.
 *
 * @example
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
 * ```
 *
 * @category Schema Processing
 */

export * from './inference.js'
export * from './utilities.js'

