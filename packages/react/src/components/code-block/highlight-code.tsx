import * as React from "react";
import { refractor } from "refractor/core";
import bash from "refractor/bash";
import c from "refractor/c";
import cpp from "refractor/cpp";
import csharp from "refractor/csharp";
import css from "refractor/css";
import dart from "refractor/dart";
import docker from "refractor/docker";
import go from "refractor/go";
import graphql from "refractor/graphql";
import java from "refractor/java";
import javascript from "refractor/javascript";
import json from "refractor/json";
import jsx from "refractor/jsx";
import kotlin from "refractor/kotlin";
import markdown from "refractor/markdown";
import markup from "refractor/markup";
import php from "refractor/php";
import python from "refractor/python";
import ruby from "refractor/ruby";
import rust from "refractor/rust";
import scss from "refractor/scss";
import sql from "refractor/sql";
import swift from "refractor/swift";
import tsx from "refractor/tsx";
import typescript from "refractor/typescript";
import yaml from "refractor/yaml";

// Register the same grammars in the same order for SSR and hydration.
// Only aliases of supported languages are public, even if a host adds other grammars.
const grammars = [
  markup, css, javascript, jsx, typescript, tsx, scss, json, yaml, markdown,
  sql, graphql, bash, docker, python, java, c, cpp, csharp, go, rust, php,
  ruby, swift, kotlin, dart,
];
function registerLanguages() {
  const names = new Map<string, string>([
    ["c#", "csharp"], ["c++", "cpp"], ["shell (bash)", "bash"], ["gql", "graphql"],
  ]);
  for (const grammar of grammars) {
    refractor.register(grammar);
    names.set(grammar.displayName, grammar.displayName);
    for (const alias of grammar.aliases ?? []) names.set(alias, alias);
  }
  return names;
}
let languages: ReturnType<typeof registerLanguages> | undefined;

const tokenGroups = {
  keyword: ["keyword", "atrule", "rule", "important", "prolog", "doctype", "directive", "builtin", "annotation", "title"],
  function: ["function", "class-name", "selector", "tag", "function-name", "method", "decorator", "namespace", "inserted", "bold"],
  property: ["attr-name", "property", "key", "attribute", "variable", "attr", "url"],
  string: ["string", "attr-value", "regex", "char", "cdata", "template-string", "scalar"],
  number: ["number", "boolean", "constant", "hexcode", "deleted", "color", "datetime"],
  comment: ["comment", "block-comment"],
  punctuation: ["punctuation", "operator", "entity", "symbol"],
};
const tokenClasses = new Map(Object.entries(tokenGroups).flatMap(([group, tokens]) =>
  tokens.map(token => [token, `idsCodeBlock-${group}`] as const)
));

type SyntaxNode = ReturnType<typeof refractor.highlight>["children"][number];

// Render text and our own spans only. Never forward source markup or engine attributes.
function renderToken(node: SyntaxNode, key: number): React.ReactNode {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return null;
  const children = node.children.map(renderToken);
  const classes = node.properties.className;
  if (!Array.isArray(classes)) return children;
  // JSX and markup wrap the tag name and all attributes in a second "tag".
  // Style only the inner name so expressions and attributes keep their own weight.
  const first = node.children[0];
  if (classes.includes("tag") && first?.type === "element" &&
      Array.isArray(first.properties.className) && first.properties.className.includes("tag")) {
    return children;
  }
  const className = classes.map(name => tokenClasses.get(String(name))).find(Boolean);
  return className ? <span key={key} className={className}>{children}</span> : children;
}

export function highlightCode(text: string, language: string): React.ReactNode {
  if (!text) return text;
  try {
    languages ??= registerLanguages();
    const syntax = languages.get(language);
    if (syntax) return refractor.highlight(text, syntax).children.map(renderToken);
  } catch {
    // An unsupported or deeply nested input must still be readable and copyable.
  }
  return text;
}
