/*
 * Implementations that provide the design tokens. Each one names its platform,
 * framework, package, the data its values are generated from and where an app reads
 * them. An implementation without generated values is listed as unsupported, and its
 * entries never show another implementation's defaults.
 */
import type { TokenImplementation } from "./model";

export const webReactImplementation: TokenImplementation = {
  id: "web-react",
  platform: "Web",
  framework: "React",
  label: "Web / React",
  packageName: "@idenflu/idf-ui-react",
  source: "@idenflu/idf-ui-react/styles.css",
  publicPath: "@idenflu/idf-ui-react/tokens.json",
  support: "supported",
};

export const tokenImplementations: readonly TokenImplementation[] = [webReactImplementation];
