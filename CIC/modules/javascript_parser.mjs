import { parse } from '@babel/parser';

function span(node) {
  return {
    line: node?.loc?.start?.line ?? null,
    column: node?.loc?.start?.column ?? null,
    end_line: node?.loc?.end?.line ?? null,
    end_column: node?.loc?.end?.column ?? null,
  };
}

function sourceSlice(source, node) {
  if (!node || typeof node.start !== 'number' || typeof node.end !== 'number') return null;
  return source.slice(node.start, node.end);
}

function expressionName(node, source) {
  if (!node) return null;
  switch (node.type) {
    case 'Identifier': return node.name;
    case 'ThisExpression': return 'this';
    case 'Super': return 'super';
    case 'StringLiteral': return JSON.stringify(node.value);
    case 'NumericLiteral': return String(node.value);
    case 'BooleanLiteral': return node.value ? 'true' : 'false';
    case 'NullLiteral': return 'null';
    case 'MemberExpression':
    case 'OptionalMemberExpression': {
      const base = expressionName(node.object, source);
      const prop = node.computed ? sourceSlice(source, node.property) : expressionName(node.property, source);
      if (!base || !prop) return sourceSlice(source, node);
      return node.computed ? `${base}[${prop}]` : `${base}.${prop}`;
    }
    default:
      return sourceSlice(source, node);
  }
}

function patternName(node, source) {
  if (!node) return null;
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'RestElement') return `...${patternName(node.argument, source)}`;
  if (node.type === 'AssignmentPattern') return patternName(node.left, source);
  return sourceSlice(source, node);
}

function parameters(node, source) {
  return (node.params || []).map((param) => ({
    name: patternName(param, source),
    kind: param.type === 'RestElement' ? 'vararg' : 'positional',
    annotation: param.typeAnnotation ? sourceSlice(source, param.typeAnnotation.typeAnnotation || param.typeAnnotation) : null,
    has_default: param.type === 'AssignmentPattern',
    span: span(param),
  }));
}

function decoratorTexts(node, source) {
  return (node.decorators || []).map((item) => sourceSlice(source, item.expression)).filter(Boolean);
}

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression',
  'ObjectMethod', 'ClassMethod', 'ClassPrivateMethod',
]);

function walkChildren(node, visitor, { skipFunctions = false } = {}) {
  if (!node || typeof node !== 'object') return;
  if (skipFunctions && FUNCTION_TYPES.has(node.type)) return;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra' || key === 'tokens' || key === 'comments') continue;
    if (Array.isArray(value)) {
      for (const child of value) if (child && typeof child === 'object' && typeof child.type === 'string') visitor(child);
    } else if (value && typeof value === 'object' && typeof value.type === 'string') {
      visitor(value);
    }
  }
}

function collectFunctionFacts(node, source) {
  const facts = {
    calls: [], reads: [], writes: [], assignments: [], operators: [], comparisons: [],
    branches: [], loops: [], returns: [], raises: [], awaits: [], yields: [], lambdas: [],
  };

  function visit(current, root = false) {
    if (!current || typeof current !== 'object') return;
    if (!root && FUNCTION_TYPES.has(current.type)) {
      facts.lambdas.push({ kind: current.type, span: span(current) });
      return;
    }

    switch (current.type) {
      case 'CallExpression':
      case 'OptionalCallExpression':
      case 'NewExpression':
        facts.calls.push({
          target: expressionName(current.callee, source),
          args: (current.arguments || []).length,
          kwargs: [],
          span: span(current),
          kind: current.type === 'NewExpression' ? 'construct' : 'call',
        });
        break;
      case 'Identifier':
        facts.reads.push({ name: current.name, span: span(current) });
        break;
      case 'AssignmentExpression':
        facts.assignments.push({ targets: [patternName(current.left, source)], operator: current.operator, span: span(current) });
        facts.writes.push({ name: patternName(current.left, source), span: span(current) });
        break;
      case 'VariableDeclarator':
        facts.assignments.push({ targets: [patternName(current.id, source)], declaration: true, span: span(current) });
        facts.writes.push({ name: patternName(current.id, source), span: span(current) });
        break;
      case 'UpdateExpression':
        facts.assignments.push({ targets: [patternName(current.argument, source)], augmented: current.operator, span: span(current) });
        facts.operators.push({ operator: current.operator, span: span(current) });
        break;
      case 'BinaryExpression':
      case 'LogicalExpression':
      case 'UnaryExpression':
        facts.operators.push({ operator: current.operator, span: span(current) });
        break;
      case 'ConditionalExpression':
        facts.branches.push({ kind: 'conditional_expression', span: span(current) });
        break;
      case 'IfStatement':
        facts.branches.push({ kind: 'if', span: span(current) });
        break;
      case 'SwitchStatement':
        facts.branches.push({ kind: 'switch', cases: (current.cases || []).length, span: span(current) });
        break;
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement':
        facts.loops.push({ kind: current.type, span: span(current) });
        break;
      case 'WhileStatement':
      case 'DoWhileStatement':
        facts.loops.push({ kind: current.type, span: span(current) });
        break;
      case 'ReturnStatement':
        facts.returns.push({ value: expressionName(current.argument, source), span: span(current) });
        break;
      case 'ThrowStatement':
        facts.raises.push({ exception: expressionName(current.argument, source), span: span(current) });
        break;
      case 'AwaitExpression':
        facts.awaits.push({ target: expressionName(current.argument, source), span: span(current) });
        break;
      case 'YieldExpression':
        facts.yields.push({ value: expressionName(current.argument, source), delegate: Boolean(current.delegate), span: span(current) });
        break;
      default:
        break;
    }

    if (current.type === 'BinaryExpression' && ['==', '===', '!=', '!==', '<', '<=', '>', '>=', 'in', 'instanceof'].includes(current.operator)) {
      facts.comparisons.push({ operators: [current.operator], span: span(current) });
    }

    walkChildren(current, (child) => visit(child, false), { skipFunctions: false });
  }

  const body = node.body?.type === 'BlockStatement' ? node.body.body : [node.body];
  for (const statement of body || []) visit(statement, false);
  return facts;
}

function nestedFunctions(node, source, scope) {
  const result = [];
  const body = node.body?.type === 'BlockStatement' ? node.body.body : [];
  for (const statement of body || []) {
    if (statement?.type === 'FunctionDeclaration') {
      result.push(functionRecord(statement, source, `${scope}.<locals>`));
    } else if (statement?.type === 'VariableDeclaration') {
      for (const declarator of statement.declarations || []) {
        if (declarator.init && ['FunctionExpression', 'ArrowFunctionExpression'].includes(declarator.init.type)) {
          result.push(functionRecord(declarator.init, source, `${scope}.<locals>`, patternName(declarator.id, source)));
        }
      }
    }
  }
  return result;
}

function functionRecord(node, source, owner = null, forcedName = null) {
  const name = forcedName || node.id?.name || (node.key ? expressionName(node.key, source) : null) || '<anonymous>';
  const qualifiedName = owner ? `${owner}.${name}` : name;
  return {
    kind: owner && !owner.includes('.<locals>') ? 'method' : 'function',
    name,
    owner,
    qualified_name: qualifiedName,
    async: Boolean(node.async),
    generator: Boolean(node.generator),
    parameters: parameters(node, source),
    returns_annotation: node.returnType ? sourceSlice(source, node.returnType.typeAnnotation || node.returnType) : null,
    decorators: decoratorTexts(node, source),
    span: span(node),
    source: sourceSlice(source, node),
    source_state: 'active',
    decomposition_state: 'not_decomposed',
    primitive_decomposition: {
      primitive_set_ref: 'CW_LOGIC_PRIMITIVES',
      decomposition_state: 'not_decomposed',
      body: [],
      unresolved: [{ reason: 'JS_TS_PRIMITIVE_COMPILER_NOT_CONNECTED' }],
      canonical_ready: false,
      authority: 'implementation_evidence',
    },
    nested_functions: nestedFunctions(node, source, qualifiedName),
    logic: collectFunctionFacts(node, source),
  };
}

function importRecord(node) {
  if (node.type === 'ImportDeclaration') {
    return {
      kind: 'import',
      module: node.source?.value ?? null,
      names: (node.specifiers || []).map((item) => ({
        imported: item.imported?.name ?? (item.type === 'ImportDefaultSpecifier' ? 'default' : '*'),
        local: item.local?.name ?? null,
        kind: item.type,
      })),
      span: span(node),
    };
  }
  if (node.type === 'ExportNamedDeclaration' && node.source) {
    return { kind: 're_export', module: node.source.value, names: [], span: span(node) };
  }
  if (node.type === 'ExportAllDeclaration') {
    return { kind: 're_export_all', module: node.source?.value ?? null, names: [], span: span(node) };
  }
  return null;
}

function declarationExportRecords(declaration, source, mode = 'named') {
  if (!declaration) return [];
  const records = [];
  if (declaration.type === 'FunctionDeclaration') {
    const local = declaration.id?.name || (mode === 'default' ? 'default' : null);
    if (local) records.push({
      kind: 'local_export',
      exported_name: mode === 'default' ? 'default' : local,
      local_name: local,
      target_kind: 'function',
      target_qualified_name: local,
      span: span(declaration),
    });
  } else if (declaration.type === 'ClassDeclaration') {
    const local = declaration.id?.name || (mode === 'default' ? 'default' : null);
    if (local) records.push({
      kind: 'local_export',
      exported_name: mode === 'default' ? 'default' : local,
      local_name: local,
      target_kind: 'class',
      target_qualified_name: local,
      span: span(declaration),
    });
  } else if (declaration.type === 'VariableDeclaration') {
    for (const declarator of declaration.declarations || []) {
      const local = patternName(declarator.id, source);
      if (!local) continue;
      const isFunction = declarator.init && ['FunctionExpression', 'ArrowFunctionExpression'].includes(declarator.init.type);
      records.push({
        kind: 'local_export',
        exported_name: local,
        local_name: local,
        target_kind: isFunction ? 'function' : 'variable',
        target_qualified_name: isFunction ? local : null,
        span: span(declarator),
      });
    }
  } else if (declaration.type === 'Identifier' && mode === 'default') {
    records.push({
      kind: 'local_export',
      exported_name: 'default',
      local_name: declaration.name,
      target_kind: 'reference',
      target_qualified_name: declaration.name,
      span: span(declaration),
    });
  } else if (['FunctionExpression', 'ArrowFunctionExpression'].includes(declaration.type) && mode === 'default') {
    records.push({
      kind: 'local_export',
      exported_name: 'default',
      local_name: 'default',
      target_kind: 'function',
      target_qualified_name: 'default',
      span: span(declaration),
    });
  }
  return records;
}

function exportRecords(node, source) {
  if (node.type === 'ExportDefaultDeclaration') {
    return declarationExportRecords(node.declaration, source, 'default');
  }
  if (node.type === 'ExportNamedDeclaration') {
    if (node.source) {
      return (node.specifiers || []).map((specifier) => ({
        kind: 're_export',
        exported_name: expressionName(specifier.exported, source),
        local_name: expressionName(specifier.local, source),
        source_module: node.source.value,
        target_kind: 'unresolved_re_export',
        target_qualified_name: null,
        span: span(specifier),
      }));
    }
    const records = declarationExportRecords(node.declaration, source, 'named');
    for (const specifier of node.specifiers || []) {
      records.push({
        kind: 'local_export',
        exported_name: expressionName(specifier.exported, source),
        local_name: expressionName(specifier.local, source),
        target_kind: 'reference',
        target_qualified_name: expressionName(specifier.local, source),
        span: span(specifier),
      });
    }
    return records;
  }
  if (node.type === 'ExportAllDeclaration') {
    return [{
      kind: 're_export_all',
      exported_name: '*',
      local_name: null,
      source_module: node.source?.value ?? null,
      target_kind: 'unresolved_re_export',
      target_qualified_name: null,
      span: span(node),
    }];
  }
  return [];
}

function unwrapExport(node) {
  if (node?.type === 'ExportNamedDeclaration' || node?.type === 'ExportDefaultDeclaration') return node.declaration || node;
  return node;
}

function extract(payload) {
  const { path, source, language_id: languageId } = payload;
  const lower = String(path).toLowerCase();
  const plugins = [];
  if (lower.endsWith('.jsx') || lower.endsWith('.tsx')) plugins.push('jsx');
  if (languageId === 'typescript') plugins.push('typescript');

  let tree;
  try {
    tree = parse(source, {
      sourceType: 'unambiguous',
      sourceFilename: path,
      errorRecovery: false,
      ranges: false,
      tokens: false,
      plugins,
    });
  } catch (error) {
    return {
      language_id: languageId,
      parser_id: 'babel-parser-7.28.4',
      parser_available: true,
      diagnostics: [{
        code: 'SYNTAX_ERROR',
        message: error?.message || String(error),
        line: error?.loc?.line ?? null,
        column: error?.loc?.column ?? null,
      }],
      symbols: [], imports: [], exports: [], evidence: [],
    };
  }

  const imports = [];
  const exports = [];
  const symbols = [];
  const evidence = [];

  for (const original of tree.program.body || []) {
    const importFact = importRecord(original);
    if (importFact) imports.push(importFact);
    exports.push(...exportRecords(original, source));

    const node = unwrapExport(original);
    if (!node) continue;
    if (node.type === 'FunctionDeclaration') {
      const forcedName = original.type === 'ExportDefaultDeclaration' && !node.id ? 'default' : null;
      symbols.push(functionRecord(node, source, null, forcedName));
    } else if (['FunctionExpression', 'ArrowFunctionExpression'].includes(node.type) && original.type === 'ExportDefaultDeclaration') {
      symbols.push(functionRecord(node, source, null, 'default'));
    } else if (node.type === 'ClassDeclaration') {
      const methods = [];
      for (const child of node.body?.body || []) {
        if (['ClassMethod', 'ClassPrivateMethod'].includes(child.type)) methods.push(functionRecord(child, source, node.id?.name || '<anonymous_class>'));
      }
      symbols.push({
        kind: 'class',
        name: node.id?.name || (original.type === 'ExportDefaultDeclaration' ? 'default' : '<anonymous_class>'),
        bases: node.superClass ? [expressionName(node.superClass, source)] : [],
        decorators: decoratorTexts(node, source),
        methods,
        span: span(node),
      });
    } else if (node.type === 'VariableDeclaration') {
      for (const declarator of node.declarations || []) {
        if (declarator.init && ['FunctionExpression', 'ArrowFunctionExpression'].includes(declarator.init.type)) {
          symbols.push(functionRecord(declarator.init, source, null, patternName(declarator.id, source)));
        } else {
          symbols.push({
            kind: 'variable',
            names: [patternName(declarator.id, source)],
            declaration_kind: node.kind,
            annotation: declarator.id?.typeAnnotation ? sourceSlice(source, declarator.id.typeAnnotation.typeAnnotation || declarator.id.typeAnnotation) : null,
            span: span(declarator),
          });
        }
      }
    } else if (!['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(original.type)) {
      evidence.push({ kind: node.type, span: span(node) });
    }
  }

  return {
    language_id: languageId,
    parser_id: 'babel-parser-7.28.4',
    parser_available: true,
    diagnostics: [],
    symbols,
    imports,
    exports,
    evidence,
  };
}

let input = '';
for await (const chunk of process.stdin) input += chunk;
try {
  const payload = JSON.parse(input);
  process.stdout.write(JSON.stringify(extract(payload)));
} catch (error) {
  process.stdout.write(JSON.stringify({
    language_id: 'unclassified', parser_id: 'babel-parser-7.28.4', parser_available: true,
    diagnostics: [{ code: 'PARSER_BRIDGE_ERROR', message: error?.message || String(error) }],
    symbols: [], imports: [], exports: [], evidence: [],
  }));
  process.exitCode = 1;
}
