import { runtime_exports } from "./runtime-BDIe7XtI.js";
import { CompositionError, ErrorFactory, FederationError, ValidationError } from "./errors-WLehVBrF.js";
import { FederationEntityBuilder, createEntityBuilder, toFederationEntity } from "./logger-BYG8mDF9.js";
import { FederationComposer, SubgraphManagement } from "./subgraph-BM639f_-.js";
import { FederationErrorBoundaries, PerformanceOptimizations } from "./performance-7wtzVZCN.js";
import { federation_exports } from "./federation-DvQbKDeB.js";
import { infrastructure_exports } from "./infrastructure-BcfyBmrB.js";
import { api_exports } from "./api-z3mx8hFk.js";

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