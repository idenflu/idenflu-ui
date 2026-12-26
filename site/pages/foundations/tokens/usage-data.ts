import { designTokenCatalog } from "../../../design-tokens/catalog";
import { buildTokenGraph, componentSummaries } from "../../../design-tokens/relations";
import { componentDocuments, type TokenUsageIndex } from "../../../design-tokens/usage";
import routes from "../../../dist/routes.json";
import data from "../../../dist/token-usages.json";

/* The usage index with the token references of the catalog. Only details and component views load it. */
export const usageIndex = data as TokenUsageIndex;
export const tokenGraph = buildTokenGraph(designTokenCatalog.map(({ name, root, sized }) => ({
  name,
  light: root ? [root.light.css] : (sized?.variants ?? []).map((variant) => variant.light.css),
  dark: root ? [root.dark.css] : (sized?.variants ?? []).map((variant) => variant.dark.css),
})));
export const summaries = componentSummaries(usageIndex);

const documents = new Map(routes.map((item) => [item.route, item]));
/** The document of a component, whose title and search terms also find it in Korean. */
export const componentDocument = (component: string) => documents.get(componentDocuments[component] ?? "") ?? null;
