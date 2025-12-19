import { runtime_exports } from "./runtime-xyMkMB0k.js";
import { CompositionError, ErrorFactory, FederationError, ValidationError } from "./errors-DJJVNrXb.js";
import { FederationEntityBuilder, createEntityBuilder, toFederationEntity } from "./logger-C9Sba8Bb.js";
import { FederationComposer, SubgraphManagement } from "./subgraph-BRdkGq9b.js";
import { FederationErrorBoundaries, PerformanceOptimizations } from "./performance-3qCx3-cS.js";
import { federation_exports } from "./federation-Czgzu3NY.js";
import { infrastructure_exports } from "./infrastructure-DUiM3tyP.js";
import { api_exports } from "./api-CJMKD5AG.js";

//#region src/index.ts
/**
* Framework version
*/
const VERSION = "2.0.0";
/**
* Framework metadata
*/
const FRAMEWORK_INFO = {
	name: "@cqrs/federation",
	version: VERSION,
	description: "Apollo Federation 2.x with Effect-TS",
	features: [
		"Effect-First Architecture",
		"Apollo Federation 2.x Support",
		"Ultra-Strict TypeScript",
		"Algebraic Error System",
		"Performance Optimizations",
		"Schema-First Development",
		"Circuit Breakers",
		"Hot Reload",
		"Layer-based Dependency Injection",
		"Effect.gen Patterns",
		"Structured Logging",
		"Type-safe Configuration",
		"Pattern Matching Error Handling",
		"Modern Test Infrastructure"
	]
};

//#endregion
export { api_exports as Api, CompositionError, ErrorFactory, FRAMEWORK_INFO, federation_exports as Federation, FederationComposer, FederationEntityBuilder, FederationError, FederationErrorBoundaries, infrastructure_exports as Infrastructure, PerformanceOptimizations, runtime_exports as Runtime, SubgraphManagement, VERSION, ValidationError, createEntityBuilder, toFederationEntity };
//# sourceMappingURL=index.js.map