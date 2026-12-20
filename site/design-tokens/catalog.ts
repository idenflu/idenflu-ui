/*
 * The documentation's design token catalog: the public tokens.json of each implementation
 * joined with the shared descriptions. The dev server reads packages/react/src/tokens.json
 * and the build reads the copy in dist through the same public import, so both list the
 * same tokens.
 */
import tokenJson from "@idenflu/idf-ui-react/tokens.json";
import { buildTokenCatalog, rootTokenMap, type TokenDocument } from "./model";
import { describeToken, tokenRoleLabel, tokenTopicLabel } from "./metadata";
import { webReactImplementation } from "./implementations";
import { measureRequests } from "./measure";

export const designTokenDocument = tokenJson as unknown as TokenDocument;
export const designTokenRoots = rootTokenMap(designTokenDocument);

export const designTokenCatalog = buildTokenCatalog({
  implementation: webReactImplementation,
  document: designTokenDocument,
  describe: describeToken,
  topicLabel: tokenTopicLabel,
  roleLabel: tokenRoleLabel,
});
export const designTokensById = new Map(designTokenCatalog.map(entry => [entry.id, entry]));
export const designTokensByName = new Map(designTokenCatalog.map(entry => [entry.name, entry]));
export const designTokenMeasureRequests = measureRequests(designTokenCatalog);
