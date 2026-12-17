/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as classify from "../classify.js";
import type * as crons from "../crons.js";
import type * as email from "../email.js";
import type * as events from "../events.js";
import type * as http from "../http.js";
import type * as memes from "../memes.js";
import type * as reminders from "../reminders.js";
import type * as search from "../search.js";
import type * as toolSeedData from "../toolSeedData.js";
import type * as toolTags from "../toolTags.js";
import type * as tools from "../tools.js";
import type * as validators from "../validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  classify: typeof classify;
  crons: typeof crons;
  email: typeof email;
  events: typeof events;
  http: typeof http;
  memes: typeof memes;
  reminders: typeof reminders;
  search: typeof search;
  toolSeedData: typeof toolSeedData;
  toolTags: typeof toolTags;
  tools: typeof tools;
  validators: typeof validators;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
