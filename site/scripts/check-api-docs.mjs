import {readFile, writeFile} from 'node:fs/promises';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {packageRequire,packageRoot,publicTypePaths,repositoryRoot,siteRoot} from './runtime.mjs';

const ts=packageRequire('typescript');
export const apiMetadataPath = resolve(siteRoot, 'public-api.generated.json');
export const apiDocumentFiles = [
  'buttons/api-reference.tsx',
  'select/api-reference.tsx',
  'number-fields/api-reference.tsx',
  'date-picker/api-reference.tsx',
  'time-picker/page.tsx',
  'datetime-picker/api-reference.tsx',
  'data-grid/api-reference.tsx',
  'accordion/api-reference.tsx',
  'alert/api-reference.tsx',
  'avatar/api-reference.tsx',
  'badge/api-reference.tsx',
  'box/api-reference.tsx',
  'button-group/api-reference.tsx',
  'card/api-reference.tsx',
  'chips/api-reference.tsx',
  'code-block/api-reference.tsx',
  'dialog/api-reference.tsx',
  'divider/api-reference.tsx',
  'drawer/api-reference.tsx',
  'dropdown-menu/api-reference.tsx',
  'file-upload/api-reference.tsx',
  'grid/api-reference.tsx',
  'list/api-reference.tsx',
  'popover/api-reference.tsx',
  'progress/api-reference.tsx',
  'segmented/api-reference.tsx',
  'selection/api-reference.tsx',
  'skeleton/api-reference.tsx',
  'slider/api-reference.tsx',
  'spinner/api-reference.tsx',
  'stepper/api-reference.tsx',
  'table/api-reference.tsx',
  'tabs/api-reference.tsx',
  'text-fields/api-reference.tsx',
  'toast/api-reference.tsx',
  'tooltip/api-reference.tsx',
  'tree/api-reference.tsx',
  '../patterns/data-states/api-reference.tsx',
].map(file => resolve(siteRoot, 'pages/components', file));

// ComponentProps includes the public ref as well as the exported Props interface.
// Generic aliases keep T visible in the grid reference instead of replacing it with unknown.
const contracts = {
  Button: "Pick<ComponentProps<typeof UI.Button>, 'variant' | 'color' | 'size' | 'fullWidth' | 'iconOnly' | 'loading' | 'children' | 'type' | 'disabled' | 'aria-label' | 'onClick' | 'ref'>",
  Select: 'ComponentProps<typeof UI.Select>',
  SearchSelect: 'ComponentProps<typeof UI.SearchSelect>',
  MultiSelect: 'ComponentProps<typeof UI.MultiSelect>',
  SelectOption: 'UI.SelectOption',
  NumberField: 'ComponentProps<typeof UI.NumberField>',
  DatePicker: 'ComponentProps<typeof UI.DatePicker>',
  DateRangePicker: 'ComponentProps<typeof UI.DateRangePicker>',
  LocaleProvider: 'ComponentProps<typeof UI.LocaleProvider>',
  TimePicker: 'ComponentProps<typeof UI.TimePicker>',
  DateTimePicker: 'ComponentProps<typeof UI.DateTimePicker>',
  DateTimeRangePicker: 'ComponentProps<typeof UI.DateTimeRangePicker>',
  'DataGrid<T>': 'UI.DataGridProps<T>',
  'DataGridColumn<T>': 'UI.DataGridColumn<T>',
  DataGridVirtualizationOptions: 'UI.DataGridVirtualizationOptions',
  'DataGridFooterContext<T>': 'UI.DataGridFooterContext<T>',
  'DataState<T>': 'UI.DataStateProps<T>',
  AccordionItem: "Pick<ComponentProps<typeof UI.AccordionItem>, 'title' | 'children' | 'open' | 'ref'>",
  Alert: "Pick<ComponentProps<typeof UI.Alert>, 'action' | 'role' | 'severity' | 'variant' | 'icon' | 'ref'>",
  AlertTitle: "Pick<ComponentProps<typeof UI.AlertTitle>, 'as' | 'ref'>",
  Avatar: "Pick<ComponentProps<typeof UI.Avatar>, 'children' | 'role' | 'aria-label' | 'size' | 'shape' | 'color' | 'ref'>",
  Badge: "Pick<ComponentProps<typeof UI.Badge>, 'children' | 'size' | 'color' | 'variant' | 'shape' | 'dot' | 'max' | 'ref'>",
  BadgeAnchor: "Pick<ComponentProps<typeof UI.BadgeAnchor>, 'children' | 'badge' | 'offset' | 'ref'>",
  Box: "Pick<UI.BoxProps<keyof HTMLElementTagNameMap & keyof import('react').JSX.IntrinsicElements>, 'as'>",
  ButtonGroup: "Pick<ComponentProps<typeof UI.ButtonGroup>, 'children' | 'aria-label' | 'aria-labelledby' | 'ref' | 'size'>",
  Card: "Pick<ComponentProps<typeof UI.Card>, 'shape' | 'ref'>",
  CardTitle: "Pick<ComponentProps<typeof UI.CardTitle>, 'as' | 'ref'>",
  Chip: "Pick<ComponentProps<typeof UI.Chip>, 'children' | 'onClick' | 'aria-pressed' | 'closable' | 'closeLabel' | 'onClose' | 'disabled' | 'ref' | 'size' | 'color' | 'shape'>",
  CodeBlock: "Pick<ComponentProps<typeof UI.CodeBlock>, 'code' | 'language' | 'highlight' | 'format' | 'indentSize' | 'copy' | 'wrap' | 'maxHeight' | 'aria-label' | 'className' | 'ref'>",
  Dialog: "Pick<ComponentProps<typeof UI.Dialog>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal' | 'closeOnBackdrop' | 'initialFocusRef' | 'aria-labelledby' | 'aria-describedby' | 'size' | 'variant' | 'ref'>",
  DialogTitle: "Pick<ComponentProps<typeof UI.DialogTitle>, 'as' | 'id'>",
  Divider: "Pick<ComponentProps<typeof UI.Divider>, 'orientation' | 'label' | 'decorative' | 'variant' | 'align'>",
  Drawer: "Pick<ComponentProps<typeof UI.Drawer>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal' | 'closeOnBackdrop' | 'initialFocusRef' | 'aria-labelledby' | 'aria-describedby' | 'side' | 'size' | 'variant' | 'ref'>",
  DrawerTitle: "Pick<ComponentProps<typeof UI.DrawerTitle>, 'as' | 'id'>",
  DropdownMenu: "Pick<ComponentProps<typeof UI.DropdownMenu>, 'trigger' | 'children' | 'label' | 'onSelect' | 'placement' | 'size' | 'open' | 'defaultOpen' | 'onOpenChange' | 'ref'>",
  DropdownMenuItem: "Pick<ComponentProps<typeof UI.DropdownMenuItem>, 'value' | 'children' | 'disabled' | 'color' | 'icon' | 'ref'>",
  FileUpload: "Pick<ComponentProps<typeof UI.FileUpload>, 'label' | 'triggerLabel' | 'hideLabel' | 'accept' | 'maxSizeBytes' | 'multiple' | 'name' | 'form' | 'required' | 'disabled' | 'helperText' | 'error' | 'files' | 'invalidFileBehavior' | 'onFilesChange' | 'onInvalidFiles' | 'labelPosition' | 'className' | 'classNames' | 'ref'>",
  SelectableList: "Pick<ComponentProps<typeof UI.SelectableList>, 'aria-label' | 'aria-labelledby' | 'children' | 'maxHeight' | 'fillHeight' | 'ref'>",
  SelectableListItem: "Pick<ComponentProps<typeof UI.SelectableListItem>, 'aria-pressed' | 'onClick' | 'disabled' | 'type'>",
  Popover: "Pick<ComponentProps<typeof UI.Popover>, 'trigger' | 'children' | 'label' | 'open' | 'defaultOpen' | 'onOpenChange' | 'placement' | 'ref'>",
  Progress: "Pick<ComponentProps<typeof UI.Progress>, 'value' | 'max' | 'aria-label' | 'aria-labelledby' | 'color' | 'thickness'>",
  CircleProgress: "Pick<ComponentProps<typeof UI.CircleProgress>, 'value' | 'max' | 'label' | 'color' | 'ref'>",
  SegmentedProgress: "Pick<ComponentProps<typeof UI.SegmentedProgress>, 'value' | 'total' | 'label' | 'ref'>",
  Segmented: "Pick<ComponentProps<typeof UI.Segmented>, 'options' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'name' | 'disabled' | 'size' | 'className' | 'ref'>",
  SegmentedOption: "Pick<UI.SegmentedOption, 'value' | 'label' | 'disabled'>",
  Checkbox: "Pick<ComponentProps<typeof UI.Checkbox>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'required' | 'ref' | 'indeterminate' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  Radio: "Pick<ComponentProps<typeof UI.Radio>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'required' | 'ref' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  Switch: "Pick<ComponentProps<typeof UI.Switch>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'required' | 'ref' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  Slider: "Pick<ComponentProps<typeof UI.Slider>, 'label' | 'hideLabel' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onValueChange' | 'name' | 'disabled' | 'aria-label' | 'aria-labelledby' | 'size' | 'ref' | 'className' | 'classNames'>",
  Slides: "Pick<ComponentProps<typeof UI.Slides>, 'slides' | 'index' | 'defaultIndex' | 'onIndexChange' | 'label' | 'height' | 'className' | 'ref'>",
  SlideTitle: "Pick<ComponentProps<typeof UI.SlideTitle>, 'as' | 'size' | 'weight' | 'align' | 'ref'>",
  Skeleton: "Pick<ComponentProps<typeof UI.Skeleton>, 'shape' | 'width' | 'height' | 'animation' | 'ref'>",
  Spinner: "Pick<ComponentProps<typeof UI.Spinner>, 'label' | 'variant' | 'size' | 'color' | 'speed' | 'ref'>",
  Stepper: "Pick<ComponentProps<typeof UI.Stepper>, 'steps' | 'currentStep' | 'ref'>",
  Grid: "Pick<ComponentProps<typeof UI.Grid>, 'columns' | 'gap' | 'rowGap' | 'columnGap' | 'alignItems' | 'justifyItems' | 'ref'>",
  GridItem: "Pick<ComponentProps<typeof UI.GridItem>, 'colSpan' | 'rowSpan' | 'alignSelf' | 'justifySelf'>",
  Table: "Pick<ComponentProps<typeof UI.Table>, 'scrollLabel' | 'ref' | 'size' | 'interactive' | 'maxHeight' | 'fillHeight'>",
  TableContainer: "Pick<ComponentProps<typeof UI.TableContainer>, 'label'>",
  TableHeaderCell: "Pick<ComponentProps<typeof UI.TableHeaderCell>, 'scope'>",
  Pagination: "Pick<ComponentProps<typeof UI.Pagination>, 'page' | 'pageCount' | 'onPageChange' | 'previousLabel' | 'nextLabel' | 'pageLabel' | 'aria-label' | 'size' | 'ref'>",
  Tabs: "Pick<ComponentProps<typeof UI.Tabs>, 'items' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'onClose' | 'orientation' | 'size' | 'className' | 'ref'>",
  TabOption: "Pick<UI.TabOption, 'value' | 'label' | 'content' | 'disabled' | 'closable' | 'closeLabel'>",
  TextField: "Pick<ComponentProps<typeof UI.TextField>, 'label' | 'name' | 'value' | 'defaultValue' | 'onChange' | 'required' | 'readOnly' | 'disabled' | 'helperText' | 'error' | 'ref' | 'type' | 'hideLabel' | 'clearable' | 'action' | 'prefix' | 'suffix' | 'prefixDecorative' | 'suffixDecorative' | 'variant' | 'className' | 'classNames' | 'alignment' | 'labelPosition' | 'size'>",
  TextArea: "Pick<ComponentProps<typeof UI.TextArea>, 'label' | 'name' | 'value' | 'defaultValue' | 'onChange' | 'required' | 'readOnly' | 'disabled' | 'helperText' | 'error' | 'ref' | 'rows' | 'maxLength' | 'variant' | 'alignment' | 'hideLabel' | 'className' | 'classNames'>",
  Toast: "Pick<ComponentProps<typeof UI.Toast>, 'children' | 'severity' | 'action' | 'onClose' | 'closeLabel' | 'role' | 'variant' | 'icon' | 'ref'>",
  ToastProvider: 'ComponentProps<typeof UI.ToastProvider>',
  ToastController: 'UI.ToastController',
  ToastOptions: 'UI.ToastOptions',
  Tooltip: "Pick<ComponentProps<typeof UI.Tooltip>, 'content' | 'children' | 'enterDelay' | 'leaveDelay' | 'placement' | 'open' | 'defaultOpen' | 'onOpenChange' | 'ref'>",
  Tree: "Pick<ComponentProps<typeof UI.Tree>, 'items' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'expanded' | 'defaultExpanded' | 'onExpandedChange' | 'variant' | 'name' | 'showSelectedBackground' | 'size' | 'className' | 'ref'>",
  TreeNode: "Pick<UI.TreeNode, 'value' | 'label' | 'children' | 'href' | 'disabled'>",
};

// The declaration bundler can reorder equivalent unions. Normalize the type AST
// so that harmless ordering differences do not hide a real source/declaration drift.
export function canonicalType(text) {
  const file = ts.createSourceFile('api-type.ts', `type API = ${text};`, ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter({removeComments: true});
  const transformed = ts.transform(file.statements[0].type, [context => root => {
    function visit(node) {
      if (ts.isUnionTypeNode(node)) {
        const types = node.types.map(type => ts.visitNode(type, visit));
        types.sort((left, right) => printer.printNode(ts.EmitHint.Unspecified, left, file).localeCompare(printer.printNode(ts.EmitHint.Unspecified, right, file), 'en'));
        return ts.factory.updateUnionTypeNode(node, types);
      }
      return ts.visitEachChild(node, visit, context);
    }
    return ts.visitNode(root, visit);
  }]);
  const result = printer.printNode(ts.EmitHint.Unspecified, transformed.transformed[0], file).replace(/\s*\n\s*/g, ' ');
  transformed.dispose();
  return result;
}

/** Extract the exported API, never the component's implementation parameter types. */
export function collectPublicAPI({entryPath = resolve(packageRoot, 'dist/index.d.ts'), definitions = contracts} = {}) {
  const probePath = resolve(siteRoot, 'dist/__api_docs_probe__.tsx');
  const names = Object.keys(definitions);
  const source = `import type { ComponentProps } from 'react';
import * as UI from '@idenflu/idf-ui-react';
${names.map((name, index) => `type Contract${index}${name.includes('<T>') ? '<T>' : ''} = ${definitions[name]};`).join('\n')}`;
  const options = {
    strict: true, noEmit: true, skipLibCheck: true,
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    // Only types reached through the public imports belong to this probe.
    // Automatic @types discovery otherwise changes React aliases with the CWD.
    types: [], esModuleInterop: true, baseUrl: packageRoot,
    paths: {...publicTypePaths, '@idenflu/idf-ui-react': [entryPath]},
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...args) => file === probePath
    ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
    : original(file, languageVersion, ...args);
  const program = ts.createProgram([probePath], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => packageRoot, getNewLine: () => '\n',
  }));
  const checker = program.getTypeChecker();
  const probe = program.getSourceFile(probePath);
  const moduleImport = probe.statements.find(node => ts.isImportDeclaration(node) && node.moduleSpecifier.text === '@idenflu/idf-ui-react');
  const moduleSymbol = checker.getSymbolAtLocation(moduleImport.moduleSpecifier);
  const exportedNames = new Set(checker.getExportsOfModule(moduleSymbol).map(symbol => symbol.name));
  const format = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
  const privateAliases = new Map();
  for (const file of program.getSourceFiles()) {
    if (file.fileName.includes('/node_modules/') || file === probe) continue;
    for (const declaration of file.statements) {
      if (!ts.isTypeAliasDeclaration(declaration) || exportedNames.has(declaration.name.text)) continue;
      const type = checker.getTypeFromTypeNode(declaration.type);
      privateAliases.set(declaration.name.text, checker.typeToString(type, probe, format | ts.TypeFormatFlags.InTypeAlias));
    }
  }
  function render(type) {
    let text = checker.typeToString(type, probe, format).replace(/\bUI\./g, '');
    // Bundlers rename private aliases (for example Size$1). Expand these so that
    // documentation exposes usable types rather than internal declaration names.
    for (let pass = 0; pass < privateAliases.size; pass++) {
      const previous = text;
      for (const [name, value] of privateAliases) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(new RegExp(`(?<![\\w.$])${escaped}(?![\\w$])`, 'g'), `(${value.replace(/\bUI\./g, '')})`);
      }
      if (text === previous) break;
    }
    return canonicalType(text);
  }
  const aliases = probe.statements.filter(ts.isTypeAliasDeclaration);
  return {
    schemaVersion: 1,
    source: '@idenflu/idf-ui-react public declarations',
    contracts: Object.fromEntries(aliases.map((alias, index) => [names[index], Object.fromEntries(
      checker.getPropertiesOfType(checker.getTypeAtLocation(alias))
        .filter(symbol => symbol.name !== 'key')
        .sort((left, right) => left.name.localeCompare(right.name, 'en'))
        .map(symbol => [symbol.name, {
          type: render(checker.getTypeOfSymbolAtLocation(symbol, alias)),
          optional: Boolean(symbol.flags & ts.SymbolFlags.Optional),
        }]),
    )])),
  };
}

// Props a component declares in the package, as opposed to the native HTML and React
// attributes it inherits. A Pick contract must list each of them; a prop that is deliberately
// left out of the reference tables needs an entry here with the reason.
export const contractExclusions = {};

/** Own props of every Pick contract's base type that the contract does not list. */
export function collectMissingOwnProperties({entryPath = resolve(packageRoot, 'dist/index.d.ts'), definitions = contracts, exclusions = contractExclusions} = {}) {
  const picks = Object.entries(definitions).flatMap(([name, text]) => {
    const file = ts.createSourceFile('contract.ts', `type C = ${text};`, ts.ScriptTarget.Latest, true);
    const type = file.statements[0].type;
    return ts.isTypeReferenceNode(type) && type.typeName.getText(file) === 'Pick' && type.typeArguments?.length === 2
      ? [[name, type.typeArguments[0].getText(file)]]
      : [];
  });
  const probePath = resolve(siteRoot, 'dist/__api_own_probe__.tsx');
  const source = `import type { ComponentProps } from 'react';
import * as UI from '@idenflu/idf-ui-react';
${picks.map(([name, base], index) => `type Base${index}${name.includes('<T>') ? '<T>' : ''} = ${base};`).join('\n')}`;
  const options = {
    strict: true, noEmit: true, skipLibCheck: true,
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    types: [], esModuleInterop: true, baseUrl: packageRoot,
    paths: {...publicTypePaths, '@idenflu/idf-ui-react': [entryPath]},
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...args) => file === probePath
    ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
    : original(file, languageVersion, ...args);
  const program = ts.createProgram([probePath], options, host);
  const checker = program.getTypeChecker();
  const probe = program.getSourceFile(probePath);
  const contractsMetadata = collectPublicAPI({entryPath, definitions}).contracts;
  const missing = [];
  probe.statements.filter(ts.isTypeAliasDeclaration).forEach((alias, index) => {
    const [name] = picks[index];
    for (const symbol of checker.getPropertiesOfType(checker.getTypeAtLocation(alias))) {
      const own = symbol.declarations?.some(declaration => !declaration.getSourceFile().fileName.includes('/node_modules/'));
      if (!own || Object.hasOwn(contractsMetadata[name], symbol.name) || exclusions[name]?.[symbol.name]) continue;
      missing.push(`${name}.${symbol.name}`);
    }
  });
  return missing.sort();
}

export function validateContractCompleteness(missing) {
  if (missing.length) throw new Error(`Public API contracts omit props the components declare. Add them to the contract and the reference tables, or to contractExclusions with a reason: ${missing.join(', ')}`);
}

const serialize = metadata => `${JSON.stringify(metadata, null, 2)}\n`;

function firstMetadataDifference(expected, actual, path = 'metadata') {
  if (Object.is(expected, actual)) return null;
  if (expected && actual && typeof expected === 'object' && typeof actual === 'object') {
    const expectedKeys = Object.keys(expected), actualKeys = Object.keys(actual);
    for (const key of new Set([...expectedKeys, ...actualKeys])) {
      const difference = firstMetadataDifference(expected[key], actual[key], `${path}.${key}`);
      if (difference) return difference;
    }
    if (expectedKeys.join('\0') !== actualKeys.join('\0')) return `${path}: property order differs`;
    return null;
  }
  return `${path}: expected ${JSON.stringify(expected) ?? 'undefined'}; actual ${JSON.stringify(actual) ?? 'undefined'}`;
}

export function assertMetadataCurrent(expected, actual) {
  if (serialize(expected) !== serialize(actual)) {
    throw new Error(`Public API table metadata is stale. Build the React declarations, then run npm run docs:api and review the diff.\nFirst difference at ${firstMetadataDifference(expected, actual)}.`);
  }
}

export function assertDeclarationsCurrent(source, declarations) {
  if (serialize(source) !== serialize(declarations)) {
    throw new Error('Public declarations do not match the source exports. Build the React package before checking or generating API documentation.');
  }
}

export function validateAPICoverage(metadata, documented) {
  const missing = [];
  for (const [contract, properties] of Object.entries(metadata.contracts)) {
    for (const property of Object.keys(properties)) {
      if (!documented.get(contract)?.has(property)) missing.push(`${contract}.${property}`);
    }
  }
  if (missing.length) throw new Error(`Public API properties missing from the reference tables: ${missing.join(', ')}`);
}

function unwrap(node) {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

/** Validate the actual table rows consumed by the docs site, including shared/spread rows. */
export function validateAPIDocument(source, metadata, fileName = 'api-reference.tsx', sharedSources = new Map()) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = new Map();
  function variablesIn(sourceFile) {
    if (declarations.has(sourceFile.fileName)) return declarations.get(sourceFile.fileName);
    const variables = new Map();
    declarations.set(sourceFile.fileName, variables);
    function visitVariables(node) {
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) variables.set(node.name.text, node.initializer);
      ts.forEachChild(node, visitVariables);
    }
    visitVariables(sourceFile);
    for (const statement of sourceFile.statements.filter(ts.isImportDeclaration)) {
      const bindings = statement.importClause?.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings)) continue;
      const importedPath = resolve(dirname(sourceFile.fileName), `${statement.moduleSpecifier.text}.tsx`);
      const imported = sharedSources.get(importedPath);
      if (imported === undefined) continue;
      const exports = variablesIn(ts.createSourceFile(importedPath, imported, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
      for (const element of bindings.elements) {
        const value = exports.get((element.propertyName ?? element.name).text);
        if (value) variables.set(element.name.text, value);
      }
    }
    return variables;
  }
  const fail = (node, message) => {
    const owner = node.getSourceFile();
    const {line} = owner.getLineAndCharacterOfPosition(node.getStart(owner));
    throw new Error(`${owner.fileName}:${line + 1}: ${message}`);
  };
  function array(node, resolving = new Set()) {
    node = unwrap(node);
    if (ts.isIdentifier(node)) {
      const value = variablesIn(node.getSourceFile()).get(node.text);
      if (!value || resolving.has(value)) fail(node, `Cannot resolve API table rows: ${node.text}`);
      return array(value, new Set([...resolving, value]));
    }
    if (!ts.isArrayLiteralExpression(node)) fail(node, 'API table rows must be a literal array or a const array.');
    return node.elements.flatMap(element => ts.isSpreadElement(element) ? array(element.expression, resolving) : [element]);
  }
  let tables = 0;
  let properties = 0;
  const documented = new Map();
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
      const contract = attrs.find(attr => attr.name.getText(file) === 'contracts');
      if (contract) {
        const initializer = contract.initializer;
        const expression = ts.isJsxExpression(initializer) ? initializer.expression : initializer;
        const contractNames = ts.isStringLiteral(expression) ? [expression.text] : array(expression).map(item => {
          if (!ts.isStringLiteral(item)) fail(item, 'API contracts must use literal names.');
          return item.text;
        });
        for (const name of contractNames) if (!metadata.contracts[name]) fail(contract, `Unknown public API contract: ${name}`);
        const rows = attrs.find(attr => attr.name.getText(file) === 'rows');
        if (!rows?.initializer || !ts.isJsxExpression(rows.initializer)) fail(node, 'API tables must pass explicit rows.');
        for (const row of array(rows.initializer.expression)) {
          const cells = array(row);
          if (cells.length !== 3 || !ts.isStringLiteral(cells[0])) fail(row, 'API property rows must contain [name, default, description]; types come from public declarations.');
          for (const property of cells[0].text.split('/').map(name => name.trim())) {
            const matching = contractNames.filter(name => Object.hasOwn(metadata.contracts[name], property));
            if (!matching.length) fail(cells[0], `Unknown property ${property} in ${contractNames.join(' / ')}.`);
            for (const name of matching) {
              if (!documented.has(name)) documented.set(name, new Set());
              documented.get(name).add(property);
            }
            properties++;
          }
        }
        tables++;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return {tables, properties, documented};
}

export async function checkAPIDocuments({write = false} = {}) {
  const metadata = collectPublicAPI();
  assertDeclarationsCurrent(collectPublicAPI({entryPath: resolve(packageRoot, 'src/index.ts')}), metadata);
  if (!write) assertMetadataCurrent(metadata, JSON.parse(await readFile(apiMetadataPath, 'utf8')));
  let tables = 0;
  let properties = 0;
  const documented = new Map();
  const sharedPath = resolve(siteRoot, 'pages/components/field-api-table.tsx');
  const sharedSources = new Map([[sharedPath, await readFile(sharedPath, 'utf8')]]);
  for (const file of apiDocumentFiles) {
    const result = validateAPIDocument(await readFile(file, 'utf8'), metadata, file, sharedSources);
    if (!result.tables) throw new Error(`${file} has no public API tables.`);
    tables += result.tables;
    properties += result.properties;
    for (const [name, properties] of result.documented) {
      if (!documented.has(name)) documented.set(name, new Set());
      for (const property of properties) documented.get(name).add(property);
    }
  }
  validateAPICoverage(metadata, documented);
  validateContractCompleteness(collectMissingOwnProperties());
  if (write) await writeFile(apiMetadataPath, serialize(metadata));
  return {tables, properties};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await checkAPIDocuments({write: process.argv.includes('--write')});
    console.log(`Public API documentation: ${result.tables} tables, ${result.properties} property references checked. Defaults and descriptions remain editorial content.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
